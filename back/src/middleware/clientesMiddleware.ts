import { Request, Response, NextFunction } from "express";
import bcrypt from "bcrypt";
import axios from "axios";
import { AppDataSource } from "../database";
import { Cliente } from "../entidades/cliente";

const clienteRepo = AppDataSource.getRepository(Cliente);

export const validarRegistro = (req: Request, res: Response, next: NextFunction) => {
  const { nombreCli, email, password, direccion, captcha } = req.body;

  if (!nombreCli || !email || !password || !direccion) {
    return res.status(400).json({ message: "Faltan completar campos obligatorios" });
  }

  if (!captcha) {
    return res.status(400).json({ message: "Captcha requerido" });
  }

  next();
};

export const validarLogin = (req: Request, res: Response, next: NextFunction) => {
  const { captcha } = req.body;

  if (!captcha) {
    return res.status(400).json({ message: "Captcha requerido" });
  }

  next();
};

export const validarCambioPassword = (req: Request, res: Response, next: NextFunction) => {
  const { passwordAnterior, passwordNueva } = req.body;

  if (!passwordAnterior || !passwordNueva) {
    return res.status(400).json({ message: "Faltan datos requeridos" });
  }

  next();
};

export const validarCambioTipo = (req: Request, res: Response, next: NextFunction) => {
  const { ids, idTipoCli } = req.body;

  const idTipoClienteNumerico = Number(idTipoCli);
  if (!ids || !Array.isArray(ids) || ids.length === 0 || Number.isNaN(idTipoClienteNumerico)) {
    return res.status(400).json({ message: "Debe enviar ids e idTipoCli validos" });
  }

  // El controlador recibe idTipoCli ya convertido a número.
  req.body.idTipoCli = idTipoClienteNumerico;

  next();
};

export const verificarCaptcha = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const captchaVerify = await axios.post("https://www.google.com/recaptcha/api/siteverify", null, {
      params: {
        secret: "6LcId4wsAAAAAG7kuR7k-YkRvypmdG9t8VapFDV8",
        response: req.body.captcha,
      },
    });

    if (!captchaVerify.data.success) {
      return res.status(400).json({ message: "Captcha inválido" });
    }

    next();
  } catch (error: any) {
    console.error("Error al verificar el captcha:", error.message || error);
    return res.status(500).json({ message: "Lo sentimos, hubo un error al verificar el captcha. Reintente más tarde" });
  }
};

export const verificarEmailDisponible = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existe = await clienteRepo.findOne({ where: { email: req.body.email } });
    if (existe) {
      return res.status(400).json({ message: "El cliente ya existe" });
    }

    next();
  } catch (error: any) {
    console.error("Error al verificar el email:", error.message || error);
    return res.status(500).json({ message: "Error al registrar el cliente" });
  }
};

// Busca al cliente del token y lo deja en res.locals.cliente para el controlador.
export const verificarClienteExiste = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const idCli = Number((req as any).usuario.id);
    const cliente = await clienteRepo.findOne({ where: { idCli } });
    if (!cliente) {
      return res.status(404).json({ message: "Cliente no encontrado" });
    }

    res.locals.cliente = cliente;
    next();
  } catch (error: any) {
    console.error("Error al buscar el cliente:", error.message || error);
    return res.status(500).json({ message: "Error al buscar el cliente" });
  }
};

// Va después de verificarClienteExiste: usa el cliente de res.locals.
export const verificarPasswordActual = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const coincide = await bcrypt.compare(req.body.passwordAnterior, res.locals.cliente.password);
    if (!coincide) {
      return res.status(400).json({ message: "Contraseña actual incorrecta" });
    }

    next();
  } catch (error: any) {
    console.error("Error al verificar la contraseña:", error.message || error);
    return res.status(500).json({ message: "Error al cambiar la contraseña" });
  }
};
