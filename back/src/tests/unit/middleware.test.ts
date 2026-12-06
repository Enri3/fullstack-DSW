import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const mockPedidoRepo = {
  findOne: jest.fn(),
};

jest.mock('../../database', () => ({
  AppDataSource: {
    getRepository: jest.fn(() => mockPedidoRepo),
  },
}));

import { verificarToken } from '../../middleware/authMiddleware';
import {
  verificarDuenioPedido,
  verificarEstadoPermitido,
  validarCreacionPedido,
  validarActualizacionPedido,
  validarCantidadProducto,
} from '../../middleware/pedidosMiddleware';

describe('Middlewares - Unit Tests', () => {
  let req: any;
  let res: Partial<Response>;
  let next: NextFunction;

  beforeEach(() => {
    req = { headers: {}, body: {}, params: {} };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      locals: {},
    };
    next = jest.fn();
    jest.clearAllMocks();
  });

  describe('verificarToken', () => {
    it('debe devolver 401 si no se envía autorizacion en el header', () => {
      verificarToken(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });

    it('debe decodificar un token válido, inyectar req.usuario y llamar a next()', () => {
      const token = jwt.sign({ id: 10, tipo: 2 }, 'clave_vivelas');
      req.headers.authorization = `Bearer ${token}`;

      verificarToken(req as Request, res as Response, next);

      expect(req.usuario).toMatchObject({ id: 10, tipo: 2 });
      expect(next).toHaveBeenCalled();
    });
  });

  describe('validarCreacionPedido', () => {
    it('debe devolver 400 si el array de productos está vacío', () => {
      req.body = { estadoPedido: 'enCarrito', productos: [] };

      validarCreacionPedido(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(next).not.toHaveBeenCalled();
    });

    it('debe convertir idProd y cantidadProdPed a números y llamar a next()', () => {
      req.body = {
        estadoPedido: 'enCarrito',
        productos: [{ idProd: '10', cantidadProdPed: '3' }],
      };

      validarCreacionPedido(req as Request, res as Response, next);

      expect(req.body.productos).toEqual([{ idProd: 10, cantidadProdPed: 3 }]);
      expect(next).toHaveBeenCalled();
    });
  });

  describe('verificarDuenioPedido', () => {
    it('debe devolver 403 si un cliente intenta acceder a un pedido que no es suyo', async () => {
      req.usuario = { id: 10, tipo: 2 };
      req.params = { idPedido: '50' };
      mockPedidoRepo.findOne.mockResolvedValue({ idPedido: 50, idCli: 99 });

      await verificarDuenioPedido(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(next).not.toHaveBeenCalled();
    });

    it('debe permitir el acceso si el usuario es administrador (tipo 1)', async () => {
      req.usuario = { id: 1, tipo: 1 };
      req.params = { idPedido: '50' };
      mockPedidoRepo.findOne.mockResolvedValue({ idPedido: 50, idCli: 99 });

      await verificarDuenioPedido(req as Request, res as Response, next);

      expect(next).toHaveBeenCalled();
    });
  });

  describe('verificarEstadoPermitido', () => {
    it('debe devolver 403 si un cliente común intenta cambiar el estado a "finalizado"', () => {
      req.usuario = { id: 10, tipo: 2 };
      req.body = { estadoPedido: 'finalizado' };

      verificarEstadoPermitido(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('validarActualizacionPedido y validarCantidadProducto', () => {
    it('debe devolver 400 en validarActualizacionPedido si falta estadoPedido', () => {
      req.body = { formaEntrega: 'envio' };

      validarActualizacionPedido(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('debe devolver 400 en validarCantidadProducto si la cantidad es negativa', () => {
      req.body = { cantidadProdPed: -1 };

      validarCantidadProducto(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(400);
    });
  });
});