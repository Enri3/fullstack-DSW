import { Request, Response, NextFunction } from "express";

// Devuelve un middleware que verifica que req.body[campo] sea un array con al menos un elemento.
// Uso: validarArrayNoVacio("ids", "Debe enviar un array de IDs válido")
export const validarArrayNoVacio = (campo: string, mensaje: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const valor = req.body?.[campo];

    if (!valor || !Array.isArray(valor) || valor.length === 0) {
      return res.status(400).json({ message: mensaje });
    }

    next();
  };
};
