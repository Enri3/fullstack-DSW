import { Request, Response, NextFunction } from "express";
import { AppDataSource } from "../database";
import { Pedido } from "../entidades/pedido";
import { Producto } from "../entidades/producto";

const pedidoRepo = AppDataSource.getRepository(Pedido);
const productoRepo = AppDataSource.getRepository(Producto);

const ESTADOS_PERMITIDOS_CLIENTE = ["enCarrito", "envio", "retiro"];

export const verificarDuenioPedido = async (req: Request, res: Response, next: NextFunction) => {
  const usuario = (req as any).usuario;
  const idPedido = Number(req.params.idPedido);

  if (!Number.isInteger(idPedido) || idPedido <= 0) {
    return res.status(400).json({ message: "ID de pedido inválido" });
  }

  try {
    const pedido = await pedidoRepo.findOne({
      where: { idPedido },
      relations: ["cliente", "pedidoProductos", "pedidoProductos.producto"]
    });

    if (!pedido) {
      return res.status(404).json({ message: "Pedido no encontrado" });
    }

    if (usuario.tipo !== 1 && Number(pedido.idCli) !== Number(usuario.id)) {
      return res.status(403).json({ message: "Acceso denegado: el pedido no pertenece al usuario" });
    }

    // El controlador recibe el pedido ya buscado, sin volver a consultar la base.
    res.locals.pedido = pedido;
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

export const validarCreacionPedido = (req: Request, res: Response, next: NextFunction) => {
  const { estadoPedido, productos } = req.body;

  if (!estadoPedido || !productos || !Array.isArray(productos) || productos.length === 0) {
    return res.status(400).json({ error: "Faltan campos obligatorios o el formato de productos es incorrecto" });
  }

  for (const producto of productos) {
    if (!producto?.idProd || !producto?.cantidadProdPed) {
      return res.status(400).json({ error: "Cada producto debe tener idProd y cantidadProdPed" });
    }

    const cantidad = Number(producto.cantidadProdPed);
    if (Number.isNaN(cantidad) || cantidad <= 0) {
      return res.status(400).json({ error: "cantidadProdPed debe ser mayor a 0" });
    }
  }

  // El controlador recibe idProd y cantidadProdPed de cada producto ya convertidos a número.
  req.body.productos = productos.map((producto: any) => ({
    ...producto,
    idProd: Number(producto.idProd),
    cantidadProdPed: Number(producto.cantidadProdPed),
  }));

  next();
};

// Convierte un valor opcional a número. Si no viene o no es un número válido, devuelve undefined.
function numeroOpcional(valor: unknown): number | undefined {
  if (valor === undefined || valor === null) return undefined;
  const numero = Number(valor);
  return Number.isNaN(numero) ? undefined : numero;
}

export const validarActualizacionPedido = (req: Request, res: Response, next: NextFunction) => {
  const { estadoPedido, formaEntrega, medioPago, montoTotal, montoPagado, vuelto } = req.body;

  if (!estadoPedido) {
    return res.status(400).json({ error: "El estado del pedido es requerido" });
  }

  // Los datos opcionales que no son válidos se ignoran (quedan en undefined), igual que antes.
  req.body.formaEntrega = typeof formaEntrega === "string" ? formaEntrega : undefined;
  req.body.medioPago = typeof medioPago === "string" ? medioPago : undefined;
  req.body.montoTotal = numeroOpcional(montoTotal);
  req.body.montoPagado = numeroOpcional(montoPagado);
  req.body.vuelto = numeroOpcional(vuelto);

  next();
};

export const validarCantidadProducto = (req: Request, res: Response, next: NextFunction) => {
  const cantidad = Number(req.body?.cantidadProdPed);

  if (Number.isNaN(cantidad) || cantidad < 0) {
    return res.status(400).json({ error: "cantidadProdPed debe ser un numero mayor o igual a 0" });
  }

  // El controlador recibe la cantidad ya convertida a número.
  req.body.cantidadProdPed = cantidad;

  next();
};

export const verificarPedidoEnCarrito = (req: Request, res: Response, next: NextFunction) => {
  const pedido = res.locals.pedido;

  if (pedido.estadoPedido !== "enCarrito") {
    return res.status(400).json({ error: "Solo se pueden modificar productos de pedidos en carrito" });
  }

  next();
};

export const verificarProductosExisten = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Se buscan todos los productos antes de guardar nada: si uno no existe, no se crea el pedido.
    const productosDB: Record<number, Producto> = {};

    for (const producto of req.body.productos) {
      if (productosDB[producto.idProd]) continue;

      const productoDB = await productoRepo.findOne({ where: { idProd: producto.idProd } });
      if (!productoDB) {
        return res.status(404).json({ error: "Producto no encontrado" });
      }
      productosDB[producto.idProd] = productoDB;
    }

    // El controlador recibe los productos ya buscados, indexados por idProd.
    res.locals.productosDB = productosDB;
    next();
  } catch (error: any) {
    console.error("Error al verificar productos:", error.message || error);
    return res.status(500).json({ error: "Error al buscar los productos" });
  }
};
