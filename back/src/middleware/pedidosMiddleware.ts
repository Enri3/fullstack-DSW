import { Request, Response, NextFunction } from "express";
import { AppDataSource } from "../database";
import { Pedido } from "../entidades/pedido";

const pedidoRepo = AppDataSource.getRepository(Pedido);

const ESTADOS_PERMITIDOS_CLIENTE = ["enCarrito", "envio", "retiro"];

export const verificarDuenioPedido = async (req: Request, res: Response, next: NextFunction) => {
  const usuario = (req as any).usuario;
  const idPedido = Number(req.params.idPedido);

  if (!Number.isInteger(idPedido) || idPedido <= 0) {
    return res.status(400).json({ message: "ID de pedido inválido" });
  }

  try {
    const pedido = await pedidoRepo.findOne({ where: { idPedido } });

    if (!pedido) {
      return res.status(404).json({ message: "Pedido no encontrado" });
    }

    if (usuario.tipo !== 1 && Number(pedido.idCli) !== Number(usuario.id)) {
      return res.status(403).json({ message: "Acceso denegado: el pedido no pertenece al usuario" });
    }

    next();
  } catch (error: any) {
    console.error("Error al verificar dueño del pedido:", error.message || error);
    return res.status(500).json({ message: "Error al verificar el pedido" });
  }
};

export const verificarDuenioCliente = (req: Request, res: Response, next: NextFunction) => {
  const usuario = (req as any).usuario;

  if (usuario.tipo !== 1 && Number(req.params.idCli) !== Number(usuario.id)) {
    return res.status(403).json({ message: "Acceso denegado: no puede ver pedidos de otro cliente" });
  }

  next();
};

export const verificarEstadoPermitido = (req: Request, res: Response, next: NextFunction) => {
  const usuario = (req as any).usuario;
  const { estadoPedido } = req.body;

  if (usuario.tipo !== 1 && estadoPedido !== undefined && !ESTADOS_PERMITIDOS_CLIENTE.includes(estadoPedido)) {
    return res.status(403).json({ message: "Acceso denegado: estado de pedido no permitido" });
  }

  next();
};
