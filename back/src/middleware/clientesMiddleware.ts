import { Request, Response, NextFunction } from "express";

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
