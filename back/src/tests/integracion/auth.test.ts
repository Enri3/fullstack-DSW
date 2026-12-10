import request from "supertest";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import axios from "axios";

const mockQueryBuilder = {
  select: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  getMany: jest.fn(),
  update: jest.fn().mockReturnThis(),
  set: jest.fn().mockReturnThis(),
  whereInIds: jest.fn().mockReturnThis(),
  execute: jest.fn(),
};

const mockClienteRepo = {
  findOne: jest.fn(),
  find: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  delete: jest.fn(),
  createQueryBuilder: jest.fn(() => mockQueryBuilder),
};

jest.mock("../../database", () => ({
  AppDataSource: {
    getRepository: jest.fn(() => mockClienteRepo),
  },
}));

jest.mock("axios");

import app from "../../index";

const SECRET = process.env.JWT_SECRET || "clave_vivelas";

describe("Integración HTTP - /auth", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("POST /auth/register", () => {
    it("debe devolver 400 desde validarRegistro si faltan campos obligatorios sin llamar a Google ni a la BD", async () => {
      const res = await request(app)
        .post("/auth/register")
        .send({ nombreCli: "Cliente Prueba", email: "prueba@vivelas.com" });

      expect(res.status).toBe(400);
      expect(axios.post).not.toHaveBeenCalled();
      expect(mockClienteRepo.findOne).not.toHaveBeenCalled();
    });

    it("debe atravesar validarRegistro -> verificarCaptcha -> verificarEmailDisponible -> registrarCliente y devolver 201", async () => {
      (axios.post as jest.Mock).mockResolvedValue({ data: { success: true } });
      mockClienteRepo.findOne.mockResolvedValue(null);
      mockClienteRepo.create.mockImplementation((data) => ({ idCli: 15, idTipoCli: 2, ...data }));
      mockClienteRepo.save.mockImplementation(async (data) => data);

      const res = await request(app)
        .post("/auth/register")
        .send({
          nombreCli: "Cliente",
          apellido: "Prueba",
          direccion: "Francia 123",
          email: "prueba@vivelas.com",
          password: "Password123",
          captcha: "token-captcha-ok",
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty("token");
      expect(mockClienteRepo.save).toHaveBeenCalled();
    });
  });

  describe("POST /auth/login", () => {
    it("debe devolver 200 y un JWT real cuando credenciales y captcha son válidos", async () => {
      const passwordHash = await bcrypt.hash("ClaveSecreta1", 10);
      (axios.post as jest.Mock).mockResolvedValue({ data: { success: true } });
      mockClienteRepo.findOne.mockResolvedValue({
        idCli: 10,
        nombreCli: "Cliente Prueba",
        email: "cliente@vivelas.com",
        password: passwordHash,
        idTipoCli: 2,
        estado: 1,
      });

      const res = await request(app)
        .post("/auth/login")
        .send({
          email: "cliente@vivelas.com",
          password: "ClaveSecreta1",
          captcha: "token-captcha-ok",
        });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("token");
    });
  });

  describe("GET /auth/getAllClientes (verificarToken + verificarAdmin)", () => {
    it("debe devolver 401 si no se envía token Bearer", async () => {
      const res = await request(app).get("/auth/getAllClientes");
      expect(res.status).toBe(401);
    });

    it("debe devolver 403 si el token pertenece a un cliente común (tipo 2)", async () => {
      const tokenCliente = jwt.sign({ id: 10, tipo: 2 }, SECRET);

      const res = await request(app)
        .get("/auth/getAllClientes")
        .set("Authorization", `Bearer ${tokenCliente}`);

      expect(res.status).toBe(403);
    });

    it("debe devolver 200 y el listado si el token pertenece a un administrador (tipo 1)", async () => {
      const tokenAdmin = jwt.sign({ id: 1, tipo: 1 }, SECRET);
      mockQueryBuilder.getMany.mockResolvedValue([
        { idCli: 10, nombreCli: "Cliente Prueba", email: "cliente@vivelas.com", idTipoCli: 2 },
      ]);

      const res = await request(app)
        .get("/auth/getAllClientes")
        .set("Authorization", `Bearer ${tokenAdmin}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
  });
});