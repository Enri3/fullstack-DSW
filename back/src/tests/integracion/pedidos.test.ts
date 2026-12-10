import request from "supertest";
import jwt from "jsonwebtoken";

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

jest.mock("../../database", () => ({
  AppDataSource: {
    getRepository: jest.fn((entity: any) => {
      const name = typeof entity === "function" ? entity.name : String(entity);
      if (name === "Pedido") return mockPedidoRepo;
      if (name === "PedidoProducto") return mockPedidoProductoRepo;
      if (name === "Producto") return mockProductoRepo;
      return mockProductoRepo;
    }),
  },
}));

jest.mock("../../services/productoPrecioService", () => ({
  calcularPrecioProductoParaCliente: jest.fn().mockResolvedValue({
    precioBaseProd: 10000,
    precioFinalProd: 10000,
    porcentajeDescuentoProducto: 0,
    porcentajeDescuentoTipoCliente: 0,
  }),
}));

import app from "../../index";

const SECRET = process.env.JWT_SECRET || "clave_vivelas";

describe("Integración HTTP - /pedidos", () => {
  const tokenCliente10 = jwt.sign({ id: 10, tipo: 2 }, SECRET);
  const tokenCliente99 = jwt.sign({ id: 99, tipo: 2 }, SECRET);
  const tokenAdmin = jwt.sign({ id: 1, tipo: 1 }, SECRET);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("POST /pedidos", () => {
    it("debe devolver 403 en verificarEstadoPermitido si un cliente intenta crear un pedido ya 'finalizado'", async () => {
      const res = await request(app)
        .post("/pedidos")
        .set("Authorization", `Bearer ${tokenCliente10}`)
        .send({
          estadoPedido: "finalizado",
          productos: [{ idProd: 1, cantidadProdPed: 1 }],
        });

      expect(res.status).toBe(403);
      expect(mockPedidoRepo.save).not.toHaveBeenCalled();
    });

    it("debe devolver 400 en validarCreacionPedido si se envía array de productos vacío", async () => {
      const res = await request(app)
        .post("/pedidos")
        .set("Authorization", `Bearer ${tokenCliente10}`)
        .send({
          estadoPedido: "enCarrito",
          productos: [],
        });

      expect(res.status).toBe(400);
    });

    it("debe atravesar todos los middlewares, crear el pedido en carrito y devolver 201", async () => {
      const productoBombe = { idProd: 1, nombreProd: "Bombe", stock: 10, encargo: 0, estado: 1 };
      mockProductoRepo.findOne.mockResolvedValue(productoBombe);
      mockPedidoRepo.findOne.mockResolvedValue(null);
      mockPedidoRepo.create.mockReturnValue({ idPedido: 70, idCli: 10, estadoPedido: "enCarrito" });
      mockPedidoRepo.save.mockResolvedValue({ idPedido: 70, idCli: 10, estadoPedido: "enCarrito" });
      mockPedidoProductoRepo.findOne.mockResolvedValue(null);
      mockPedidoProductoRepo.create.mockImplementation((d) => d);
      mockPedidoProductoRepo.save.mockImplementation(async (d) => d);

      const res = await request(app)
        .post("/pedidos")
        .set("Authorization", `Bearer ${tokenCliente10}`)
        .send({
          estadoPedido: "enCarrito",
          productos: [{ idProd: 1, cantidadProdPed: 2 }],
        });

      expect(res.status).toBe(201);
      expect(productoBombe.stock).toBe(8);
    });
  });

  describe("GET /pedidos/:idPedido (verificarDuenioPedido)", () => {
    it("debe devolver 403 si el cliente 99 intenta consultar un pedido del cliente 10", async () => {
      mockPedidoRepo.findOne.mockResolvedValue({ idPedido: 70, idCli: 10, estadoPedido: "enCarrito" });

      const res = await request(app)
        .get("/pedidos/70")
        .set("Authorization", `Bearer ${tokenCliente99}`);

      expect(res.status).toBe(403);
    });

    it("debe devolver 200 si lo consulta el cliente dueño (10) o un administrador", async () => {
      mockPedidoRepo.findOne.mockResolvedValue({
        idPedido: 70,
        idCli: 10,
        estadoPedido: "enCarrito",
        pedidoProductos: [],
      });

      const resCliente = await request(app)
        .get("/pedidos/70")
        .set("Authorization", `Bearer ${tokenCliente10}`);

      const resAdmin = await request(app)
        .get("/pedidos/70")
        .set("Authorization", `Bearer ${tokenAdmin}`);

      expect(resCliente.status).toBe(200);
      expect(resAdmin.status).toBe(200);
    });
  });
});