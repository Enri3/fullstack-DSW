import { Request, Response } from 'express';

const mockPedidoRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  merge: jest.fn(),
  remove: jest.fn(),
};

const mockPedidoProductoRepo = {
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  remove: jest.fn(),
  count: jest.fn(),
};

const mockProductoRepo = {
  findOne: jest.fn(),
  save: jest.fn(),
};

jest.mock('../../database', () => ({
  AppDataSource: {
    getRepository: jest.fn((entity: any) => {
      const name = typeof entity === 'function' ? entity.name : String(entity);
      if (name === 'Pedido') return mockPedidoRepo;
      if (name === 'PedidoProducto') return mockPedidoProductoRepo;
      if (name === 'Producto') return mockProductoRepo;
      return mockProductoRepo;
    }),
  },
}));

const mockPreferenceCreate = jest.fn();
jest.mock('mercadopago', () => ({
  Preference: jest.fn().mockImplementation(() => ({
    create: mockPreferenceCreate,
  })),
  Payment: jest.fn(),
}));

jest.mock('../../config/mercadopago', () => ({
  __esModule: true,
  default: {},
}));

jest.mock('../../services/productoPrecioService', () => ({
  calcularPrecioProductoParaCliente: jest.fn().mockResolvedValue({
    precioBaseProd: 10000,
    precioFinalProd: 9000,
    porcentajeDescuentoProducto: 10,
    porcentajeDescuentoTipoCliente: 0,
  }),
}));

import {
  create,
  updateProductoCantidad,
  deletePedido,
  crearPreferencia,
} from '../../controllers/pedidosController';
import { verificarProductosExisten } from '../../middleware/pedidosMiddleware';

describe('pedidosController - Unit Tests', () => {
  let req: any;
  let res: Partial<Response>;

  beforeEach(() => {
    req = {
      body: {},
      params: {},
      usuario: { id: 1, tipo: 2 },
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      sendStatus: jest.fn().mockReturnThis(),
      locals: {},
    };
    process.env.URL_FRONT = 'https://vivelas.duckdns.org';
    process.env.URL_BACK = 'https://api-vivelas.duckdns.org';
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('verificarProductosExisten debe devolver 404 si alguno de los productos no existe, sin crear el pedido', async () => {
      req.body = {
        estadoPedido: 'enCarrito',
        productos: [{ idProd: 999, cantidadProdPed: 2 }],
      };
      mockProductoRepo.findOne.mockResolvedValue(null);
      const next = jest.fn();

      await verificarProductosExisten(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({ error: 'Producto no encontrado' });
      expect(next).not.toHaveBeenCalled();
      expect(mockPedidoRepo.save).not.toHaveBeenCalled();
    });

    it('debe crear pedido, reservar stock y registrar encargo si la cantidad supera el stock actual', async () => {
      req.body = {
        estadoPedido: 'enCarrito',
        productos: [{ idProd: 10, cantidadProdPed: 5 }],
      };

      mockPedidoRepo.findOne.mockResolvedValue(null);
      mockPedidoRepo.create.mockReturnValue({ idPedido: 50, idCli: 1, estadoPedido: 'enCarrito' });
      mockPedidoRepo.save.mockResolvedValue({ idPedido: 50, idCli: 1, estadoPedido: 'enCarrito' });
      mockPedidoProductoRepo.findOne.mockResolvedValue(null);

      const productoDB = { idProd: 10, nombreProd: 'Lata', stock: 3, encargo: 0 };
      res.locals = { productosDB: { 10: productoDB } };

      await create(req as Request, res as Response);

      expect(productoDB.stock).toBe(0);
      expect(productoDB.encargo).toBe(2);
      expect(mockProductoRepo.save).toHaveBeenCalledWith(productoDB);
      expect(res.status).toHaveBeenCalledWith(201);
    });
  });

  describe('updateProductoCantidad', () => {
    it('debe eliminar el pedido completo si al poner cantidad 0 el carrito queda vacio', async () => {
      req.params = { idPedido: '50', idProd: '10' };
      req.body = { cantidadProdPed: 0 };

      const pedidoMock = { idPedido: 50, estadoPedido: 'enCarrito' };
      const ppMock = { idPedido: 50, idProd: 10, cantidadProdPed: 2 };
      const productoMock = { idProd: 10, stock: 5, encargo: 0 };

      res.locals = { pedido: pedidoMock, producto: productoMock };
      mockPedidoProductoRepo.findOne.mockResolvedValue(ppMock);
      mockPedidoProductoRepo.count.mockResolvedValue(0);

      await updateProductoCantidad(req as Request, res as Response);

      expect(productoMock.stock).toBe(7);
      expect(productoMock.encargo).toBe(0);
      expect(mockPedidoRepo.remove).toHaveBeenCalledWith(pedidoMock);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ pedidoEliminado: true })
      );
    });
  });

  describe('deletePedido', () => {
    it('debe liberar el stock de los productos si el pedido no estaba finalizado', async () => {
      req.params = { idPedido: '50' };
      const productoMock = { idProd: 10, stock: 2, encargo: 0 };
      const pedidoMock = {
        idPedido: 50,
        estadoPedido: 'pendiente',
        pedidoProductos: [{ cantidadProdPed: 3, producto: productoMock }],
      };

      res.locals = { pedido: pedidoMock };

      await deletePedido(req as Request, res as Response);

      expect(productoMock.stock).toBe(5);
      expect(mockPedidoRepo.remove).toHaveBeenCalledWith(pedidoMock);
      expect(res.json).toHaveBeenCalledWith({ message: 'Pedido eliminado correctamente' });
    });
  });

  describe('crearPreferencia', () => {
    it('debe crear la preferencia en Mercado Pago con precios con descuento y devolver su ID', async () => {
      req.params = { idPedido: '50' };
      res.locals = {
        pedido: {
          idPedido: 50,
          idCli: 1,
          pedidoProductos: [
            {
              cantidadProdPed: 2,
              producto: { idProd: 10, nombreProd: 'Bombe', precioProd: 10000 },
            },
          ],
        },
      };
      mockPreferenceCreate.mockResolvedValue({ id: 'pref-mp-999' });

      await crearPreferencia(req as Request, res as Response);

      expect(mockPreferenceCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          body: expect.objectContaining({
            external_reference: '50',
            items: [
              {
                id: '10',
                title: 'Bombe',
                quantity: 2,
                unit_price: 9000,
              },
            ],
          }),
        })
      );
      expect(res.json).toHaveBeenCalledWith({ id: 'pref-mp-999' });
    });
  });
});