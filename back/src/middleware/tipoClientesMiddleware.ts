import { Request, Response, NextFunction } from "express";
import { AppDataSource } from "../database";
import { TipoCliente } from "../entidades/tipo-cliente";

const tipoClienteRepo = AppDataSource.getRepository(TipoCliente);

// Busca el tipo de cliente del :idTipoCli y lo deja en res.locals.tipoCliente para el controlador.
export const verificarTipoClienteExiste = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tipo = await tipoClienteRepo.findOne({ where: { idTipoCli: Number(req.params.idTipoCli) } });
    if (!tipo) {
      return res.status(404).json({ message: "Tipo de cliente no encontrado" });
    }

    res.locals.tipoCliente = tipo;
    next();
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : String(error);
    console.error("Error en verificarTipoClienteExiste:", mensaje);
    return res.status(500).json({ message: "Error al obtener el tipo de cliente", detalle: mensaje });
  }
};
