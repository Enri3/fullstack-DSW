import { Request, Response, NextFunction } from "express";
import { AppDataSource } from "../database";
import { Descuento } from "../entidades/descuento";
import { ProductoDescuento } from "../entidades/productos_descuentos";

const descuentoRepo = AppDataSource.getRepository(Descuento);
const productoDescuentoRepo = AppDataSource.getRepository(ProductoDescuento);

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

export const verificarDescuentoSolapado = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { fechaDesde, fechaHasta, idsProductos } = req.body;

    const cantidadSolapados = await productoDescuentoRepo
      .createQueryBuilder("pd")
      .innerJoin("pd.descuento", "d")
      .where("pd.idProd IN (:...idsProductos)", { idsProductos })
      .andWhere("NOT (d.fechaHasta < :fd OR d.fechaDesde > :fh)", { fd: fechaDesde, fh: fechaHasta })
      .getCount();

    if (cantidadSolapados > 0) {
      return res.status(400).json({ message: "Ya existe un descuento activo/solapado para al menos un producto" });
    }

    next();
  } catch (error: any) {
    console.error("Error al verificar solapamiento de descuentos:", error.message || error);
    return res.status(500).json({ message: "Lo sentimos, hubo un error al registrar el descuento. Intentá nuevamente más tarde." });
  }
};

export const verificarDescuentosExisten = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existentes = await descuentoRepo.findByIds(req.body.idsDescuentos);

    if (existentes.length === 0) {
      return res.status(404).json({ message: "No se encontraron descuentos con los IDs proporcionados" });
    }

    // El controlador recibe los descuentos ya buscados, sin volver a consultar la base.
    res.locals.descuentos = existentes;
    next();
  } catch (error: any) {
    console.error("Error al verificar descuentos:", error.message || error);
    return res.status(500).json({ message: "Lo sentimos, hubo un error al eliminar los descuentos. Intentá nuevamente más tarde." });
  }
};
