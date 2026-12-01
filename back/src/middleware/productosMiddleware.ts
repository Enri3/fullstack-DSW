import { Request, Response, NextFunction } from "express";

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
