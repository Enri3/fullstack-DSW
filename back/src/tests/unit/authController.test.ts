import { Request, Response } from 'express';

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
  create: jest.fn(),
  save: jest.fn(),
  delete: jest.fn(),
  createQueryBuilder: jest.fn(() => mockQueryBuilder),
};

jest.mock('../../database', () => ({
  AppDataSource: {
    getRepository: jest.fn(() => mockClienteRepo),
  },
}));

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

jest.mock('jsonwebtoken', () => ({
  sign: jest.fn(),
}));

jest.mock('axios', () => ({
  post: jest.fn(),
}));

import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import {
  registrarCliente,
  loginCliente,
  cambiarPassword,
} from '../../controllers/authController';
import { verificarCaptcha, verificarEmailDisponible } from '../../middleware/clientesMiddleware';

describe('authController - Unit Tests', () => {
  let req: any;
  let res: Partial<Response>;

  beforeEach(() => {
    req = {
      body: {},
      usuario: { id: 1, tipo: 2 },
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      locals: {},
    };
    jest.clearAllMocks();
  });

  describe('registrarCliente', () => {
    it('debe devolver 400 si el correo ya está registrado', async () => {
      req.body = {
        nombreCli: 'Cliente',
        apellido: 'Cliente',
        direccion: 'Jujuy 2115',
        email: 'cliente@vivelas.com',
        password: '1234',
        captcha: 'token-valido',
      };
      mockClienteRepo.findOne.mockResolvedValue({ idCli: 5, email: 'cliente@vivelas.com' });
      const next = jest.fn();

      await verificarEmailDisponible(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'El cliente ya existe' });
      expect(next).not.toHaveBeenCalled();
    });

    it('debe devolver 400 si el captcha falla en Google reCAPTCHA', async () => {
      req.body = {
        nombreCli: 'Cliente',
        apellido: 'Cliente',
        direccion: 'Jujuy 2115',
        email: 'cliente@vivelas.com',
        password: '1234',
        captcha: 'token-invalido',
      };
      (axios.post as jest.Mock).mockResolvedValue({ data: { success: false } });
      const next = jest.fn();

      await verificarCaptcha(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'Captcha inválido' });
      expect(next).not.toHaveBeenCalled();
    });

    it('debe registrar al cliente, hashear password y devolver token cuando todo es válido', async () => {
      req.body = {
        nombreCli: 'Cliente',
        apellido: 'Cliente',
        direccion: 'Jujuy 2115',
        email: 'cliente@vivelas.com',
        password: '1234',
        captcha: 'token-valido',
      };
      (axios.post as jest.Mock).mockResolvedValue({ data: { success: true } });
      mockClienteRepo.findOne.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hash_seguro');
      mockClienteRepo.create.mockReturnValue({ idCli: 10, ...req.body, password: 'hash_seguro', idTipoCli: 2 });
      mockClienteRepo.save.mockResolvedValue({ idCli: 10, ...req.body, password: 'hash_seguro', idTipoCli: 2 });
      (jwt.sign as jest.Mock).mockReturnValue('jwt.token.generado');

      await registrarCliente(req as Request, res as Response);

      expect(bcrypt.hash).toHaveBeenCalledWith('1234', 10);
      expect(mockClienteRepo.save).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Cliente registrado con éxito',
          token: 'jwt.token.generado',
        })
      );
    });
  });

  describe('loginCliente', () => {
    it('debe devolver 400 si la contraseña no coincide', async () => {
      req.body = { email: 'cliente@vivelas.com', password: 'mal', captcha: 'ok' };
      (axios.post as jest.Mock).mockResolvedValue({ data: { success: true } });
      mockClienteRepo.findOne.mockResolvedValue({ idCli: 10, email: 'cliente@vivelas.com', password: 'mal' });
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await loginCliente(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'La contraseña ingresada es incorrecta' });
    });

    it('debe devolver token y datos del cliente cuando el login es exitoso', async () => {
      req.body = { email: 'cliente@vivelas.com', password: 'bien', captcha: 'ok' };
      (axios.post as jest.Mock).mockResolvedValue({ data: { success: true } });
      mockClienteRepo.findOne.mockResolvedValue({
        idCli: 10,
        nombreCli: 'Cliente',
        idTipoCli: 2,
        password: 'hash',
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      (jwt.sign as jest.Mock).mockReturnValue('token.login.ok');

      await loginCliente(req as Request, res as Response);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Login exitoso', token: 'token.login.ok' })
      );
    });
  });

  describe('cambiarPassword', () => {
    it('debe actualizar el password si la contraseña anterior es correcta', async () => {
      req.body = { idCli: 1, passwordAnterior: 'vieja', passwordNueva: 'nueva' };
      const clienteMock = { idCli: 1, password: 'hash_vieja' };
      // El cliente llega ya buscado por verificarClienteExiste.
      res.locals = { cliente: clienteMock };
      (bcrypt.hash as jest.Mock).mockResolvedValue('hash_nueva');

      await cambiarPassword(req as Request, res as Response);

      expect(clienteMock.password).toBe('hash_nueva');
      expect(mockClienteRepo.save).toHaveBeenCalledWith(clienteMock);
    });
  });
});