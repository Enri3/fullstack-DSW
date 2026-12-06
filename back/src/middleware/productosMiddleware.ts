import { Request, Response, NextFunction } from "express";
import { AppDataSource } from "../database";
import { Producto } from "../entidades/producto";

const productoRepo = AppDataSource.getRepository(Producto);

export const validarProducto = (req: Request, res: Response, next: NextFunction) => {
  const { nombreProd, precioProd, stock } = req.body;

  if (!nombreProd || !precioProd || !stock) {
    return res.status(400).json({ error: "Faltan campos obligatorios" });
  }

  const precioNum = parseFloat(precioProd);
  if (isNaN(precioNum)) {
    return res.status(400).json({ error: "El precio debe ser un número válido" });
  }

  const stockNum = parseInt(stock, 10);
  if (isNaN(stockNum) || stockNum < 0) {
    return res.status(400).json({ error: "El stock debe ser un número entero no negativo" });
  }

  // El controlador recibe precio y stock ya convertidos a número.
  req.body.precioProd = precioNum;
  req.body.stock = stockNum;

  next();
};

export const verificarProductoExiste = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const producto = await productoRepo.findOne({ where: { idProd: Number(req.params.idProd) } });

    if (!producto) {
      return res.status(404).json({ error: "Producto no encontrado" });
    }

    // El controlador recibe el producto ya buscado, sin volver a consultar la base.
    res.locals.producto = producto;
    next();
  } catch (error: any) {
    console.error("Error al verificar producto:", error.message || error);
    return res.status(500).json({ error: "Error al buscar el producto" });
  }
};
