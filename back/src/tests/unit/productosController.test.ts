import { Request, Response } from 'express';

const mockProductoRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  createQueryBuilder: jest.fn(),
};

jest.mock('../../database', () => ({
  AppDataSource: {
    getRepository: jest.fn(() => mockProductoRepo),
  },
}));

jest.mock('../../services/productoPrecioService', () => ({
  calcularPrecioProductoParaCliente: jest.fn().mockResolvedValue({
    precioBaseProd: 10000,
    precioFinalProd: 8500,
    porcentajeDescuentoProducto: 15,
    porcentajeDescuentoTipoCliente: 0,
  }),
}));

import {
  getAll,
  getAllenAlta,
  create,
  update,
  deleteProd,
} from '../../controllers/productosController';
import { verificarProductoExiste } from '../../middleware/productosMiddleware';

describe('productosController - Unit Tests', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;

  beforeEach(() => {
    req = { params: {}, body: {}, query: {}, headers: {} };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      locals: {},
    };
    jest.clearAllMocks();
  });

  it('getAllenAlta debe filtrar productos eliminados logicamente y mapear precios finales', async () => {
    mockProductoRepo.find.mockResolvedValue([
      { idProd: 1, nombreProd: 'Bombe', precioProd: 10000, deleted: false },
      { idProd: 2, nombreProd: 'Lolo', precioProd: 9000, deleted: true },
    ]);

    await getAllenAlta(req as Request, res as Response);

    expect(res.json).toHaveBeenCalledWith([
      expect.objectContaining({
        idProd: 1,
        nombreProd: 'Bombe',
        precioFinalProd: 8500,
        porcentajeDescuentoProducto: 15,
      }),
    ]);
  });

  it('verificarProductoExiste debe devolver 404 si el producto no existe', async () => {
    req.params = { idProd: '99' };
    mockProductoRepo.findOne.mockResolvedValue(null);
    const next = jest.fn();

    await verificarProductoExiste(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: 'Producto no encontrado' });
    expect(next).not.toHaveBeenCalled();
  });

  it('create debe validar campos obligatorios y crear producto con status 201', async () => {
    req.body = { nombreProd: 'Moon', medida: '200g', precioProd: '12500', stock: '10' };
    const productoCreado = { idProd: 5, nombreProd: 'Moon', precioProd: 12500, stock: 10, deleted: false };
    mockProductoRepo.create.mockReturnValue(productoCreado);
    mockProductoRepo.save.mockResolvedValue(productoCreado);

    await create(req as Request, res as Response);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(productoCreado);
  });

  it('update debe saldar encargos pendientes cuando ingresa nuevo stock', async () => {
    req.params = { idProd: '1' };
    req.body = { nombreProd: 'Bombe', medida: '250g', precioProd: '11000', stock: '10' };
    const productoExistente = { idProd: 1, nombreProd: 'Bombe', stock: 0, encargo: 4 };
    res.locals = { producto: productoExistente };

    await update(req as Request, res as Response);

    expect(productoExistente.stock).toBe(6);
    expect(productoExistente.encargo).toBe(0);
    expect(mockProductoRepo.save).toHaveBeenCalledWith(productoExistente);
    expect(res.json).toHaveBeenCalledWith({ message: 'Producto actualizado correctamente' });
  });

  it('deleteProd debe marcar deleted = true sin borrar fisicamente el registro', async () => {
    req.params = { idProd: '1' };
    const productoExistente = { idProd: 1, nombreProd: 'Bombe', deleted: false };
    res.locals = { producto: productoExistente };

    await deleteProd(req as Request, res as Response);

    expect(productoExistente.deleted).toBe(true);
    expect(mockProductoRepo.save).toHaveBeenCalledWith(productoExistente);
    expect(res.json).toHaveBeenCalledWith({ message: 'Producto eliminado correctamente' });
  });
});