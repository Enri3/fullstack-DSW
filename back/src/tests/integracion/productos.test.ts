import request from "supertest";
import jwt from "jsonwebtoken";

const mockProductoRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
};

jest.mock("../../database", () => ({
  AppDataSource: {
    getRepository: jest.fn(() => mockProductoRepo),
  },
}));

jest.mock("../../services/productoPrecioService", () => ({
  calcularPreciosProductosParaCliente: jest.fn(async (prods) => prods),
  calcularPrecioProductoParaCliente: jest.fn(async (prod) => prod),
}));

import app from "../../index";

const SECRET = process.env.JWT_SECRET || "clave_vivelas";

describe("Integración HTTP - /productos", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("GET /productos/enAlta debe devolver 200 con los productos activos sin requerir token", async () => {
    mockProductoRepo.find.mockResolvedValue([
      { idProd: 1, nombreProd: "Bombe", precioProd: 10000, stock: 5, deleted: false },
      { idProd: 2, nombreProd: "Moon", precioProd: 9500, stock: 3, deleted: false },
      { idProd: 3, nombreProd: "Inactivo", precioProd: 8000, stock: 0, deleted: true },
    ]);

    const res = await request(app).get("/productos/enAlta");

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0].nombreProd).toBe("Bombe");
  });

  it("GET /productos/:idProd debe devolver 404 desde verificarProductoExiste si el producto no existe", async () => {
    mockProductoRepo.findOne.mockResolvedValue(null);

    const res = await request(app).get("/productos/999");

    expect(res.status).toBe(404);
  });

  it("DELETE /productos/:idProd debe exigir token de administrador y dar de baja el producto", async () => {
    const tokenCliente = jwt.sign({ id: 10, tipo: 2 }, SECRET);
    const tokenAdmin = jwt.sign({ id: 1, tipo: 1 }, SECRET);
    const productoMock = { idProd: 1, nombreProd: "Bombe", deleted: false };

    mockProductoRepo.findOne.mockResolvedValue(productoMock);
    mockProductoRepo.save.mockImplementation(async (p) => p);

    const resProhibido = await request(app)
      .delete("/productos/1")
      .set("Authorization", `Bearer ${tokenCliente}`);
    expect(resProhibido.status).toBe(403);

    const resOk = await request(app)
      .delete("/productos/1")
      .set("Authorization", `Bearer ${tokenAdmin}`);
    expect(resOk.status).toBe(200);
    expect(productoMock.deleted).toBe(true);
  });
});