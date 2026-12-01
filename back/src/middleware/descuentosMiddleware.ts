import { Request, Response, NextFunction } from "express";

function normalizeDateOnly(input: unknown): string {
  if (!input) return "";
  const raw = String(input);
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    return raw.slice(0, 10);
  }

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

export const validarDescuento = (req: Request, res: Response, next: NextFunction) => {
  const { porcentaje, fechaDesde, fechaHasta, idsProductos } = req.body;

  if (
    porcentaje === undefined ||
    !fechaDesde ||
    !fechaHasta ||
    !Array.isArray(idsProductos) ||
    idsProductos.length === 0
  ) {
    return res.status(400).json({ message: "Datos inválidos para crear descuento" });
  }

  const fdStr = normalizeDateOnly(fechaDesde);
  const fhStr = normalizeDateOnly(fechaHasta);

  if (!fdStr || !fhStr) {
    return res.status(400).json({ message: "Formato de fecha inválido" });
  }

  // El controlador recibe el porcentaje como número y las fechas normalizadas (AAAA-MM-DD).
  req.body.porcentaje = Number(porcentaje);
  req.body.fechaDesde = fdStr;
  req.body.fechaHasta = fhStr;

  next();
};
