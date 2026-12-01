const mockClienteRepo = { findOne: jest.fn() };
const mockTipoClienteRepo = { findOne: jest.fn() };
const mockQueryBuilder = {
  innerJoin: jest.fn().mockReturnThis(),
  select: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  getRawOne: jest.fn(),
};
const mockProductoDescuentoRepo = {
  createQueryBuilder: jest.fn(() => mockQueryBuilder),
};

jest.mock('../../src/database', () => ({
  AppDataSource: {
    getRepository: jest.fn((entity: any) => {
    let name: String;
    if (typeof entity === 'function') {
      name = entity.name;
    } else {
      name = String(entity);
    }
      if (name === 'Cliente') return mockClienteRepo;
      if (name === 'TipoCliente') return mockTipoClienteRepo;
      if (name === 'ProductoDescuento') return mockProductoDescuentoRepo;
      return {};
    }),
  },
}));

import { calcularPrecioProductoParaCliente } from '../../src/services/productoPrecioService';

describe('productoPrecioService - calcularPrecioProductoParaCliente', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('debe devolver el precio base sin descuentos cuando no hay promos ni cliente', async () => {
    mockQueryBuilder.getRawOne.mockResolvedValue({ porcentaje: null });

    const res = await calcularPrecioProductoParaCliente(10000, 1);

    expect(res).toEqual({
      precioBaseProd: 10000,
      precioFinalProd: 10000,
      porcentajeDescuentoProducto: 0,
      porcentajeDescuentoTipoCliente: 0,
    });
  });

  it('debe aplicar el descuento del producto y luego el descuento por tipo de cliente de forma acumulativa', async () => {
    // 20% descuento producto -> 10000 * 0.8 = 8000
    // 10% descuento tipo cliente -> 8000 * 0.9 = 7200
    mockQueryBuilder.getRawOne.mockResolvedValue({ porcentaje: '20' });
    mockClienteRepo.findOne.mockResolvedValue({ idCli: 5, idTipoCli: 3 });
    mockTipoClienteRepo.findOne.mockResolvedValue({ idTipoCli: 3, descuento: 10 });

    const res = await calcularPrecioProductoParaCliente(10000, 1, 5);

    expect(res).toEqual({
      precioBaseProd: 10000,
      precioFinalProd: 7200,
      porcentajeDescuentoProducto: 20,
      porcentajeDescuentoTipoCliente: 10,
    });
  });
});