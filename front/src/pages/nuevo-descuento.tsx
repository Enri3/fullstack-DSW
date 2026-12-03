import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../assets/styles/nuevo-descuento.css";
import MensajeAlerta from "../components/mensajesAlerta";
import { usarNotificacion } from "../mensajes/usarNotificacion";
import { obtenerCantidadCarrito } from "../services/cartService";
import type { Producto } from "../types/Producto";
import { addDescuento } from "../services/descunetosService";
import { buscarProducto } from "../services/productosService";
import HeaderAdmin from "../components/header_admin";

export default function NuevoDescuento() {
  const { notificacion, mostrarError, mostrarExito } = usarNotificacion();
  const hoy = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const [cantidad, setCantidad] = useState(obtenerCantidadCarrito());
  const [productos, setProductos] = useState<Producto[]>([]);
  const [productosSeleccionados, setProductosSeleccionados] = useState<number[]>([]);
  const [porcentaje, setPorcentaje] = useState<string>("");
  const [fechaDesde, setFechaDesde] = useState<string>("");
  const [fechaHasta, setFechaHasta] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProductos = async () => {
      try {
        const data = await buscarProducto("", false);
        setProductos(data);
      } catch (error) {
        console.error("Error al cargar productos:", error);
      }
    };
    fetchProductos();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (productosSeleccionados.length === 0 || !porcentaje || !fechaDesde || !fechaHasta
    ) {
      mostrarError("Por favor completa todos los campos y selecciona al menos un producto");
      return;
    }

    const porcentajeNum = Number(porcentaje);
    if (Number.isNaN(porcentajeNum) || porcentajeNum < 1 || porcentajeNum > 100) {
      mostrarError("El porcentaje debe ser un número entre 1 y 100");
      return;
    }

    if (fechaDesde < hoy) {
      mostrarError("La fecha desde no puede ser menor al dia de hoy");
      return;
    }

    if (fechaHasta < fechaDesde) {
      mostrarError("La fecha hasta no puede ser menor a la fecha desde");
      return;
    }

    const nuevoDescuento = {
      idDesc: Number(),
      porcentaje: Number(porcentaje),
      fechaDesde,
      fechaHasta,
    };

    try {
      setLoading(true);
      const data = await addDescuento(nuevoDescuento, productosSeleccionados);

      mostrarExito(data.message);

      setProductosSeleccionados([]);
      setPorcentaje("");
      setFechaDesde("");
      setFechaHasta("");

      setTimeout(() => navigate("/gestion-descuentos"), 2000);

    } catch (error: any) {
      console.error("Error al registrar descuento:", error);
      mostrarError(error.message || "Lo sentimos, no pudimos registrar el descuento. Intentá nuevamente más tarde.");
    } finally {
      setLoading(false);
    }}

  return (
    <>
    <HeaderAdmin/>
    {notificacion && (
      <MensajeAlerta tipo={notificacion.tipo} texto={notificacion.texto} />
    )}
    <div className="contenedor-descuentos">
      <h1>Gestión de Descuentos</h1>
        
      <form onSubmit={handleSubmit} className="form-descuento" noValidate>
        <h3>Registrar un nuevo descuento</h3>
        <label htmlFor="productoID">Productos:</label>
        <select
          id="productoID"
          name="productoID"
          multiple
          value={productosSeleccionados.map(String)}
          onChange={(e) => {
            const valores = Array.from(e.target.selectedOptions, (opt) => Number(opt.value));
            setProductosSeleccionados(valores);
          }}
          required
        >
          {productos.map((producto) => (
            <option key={producto.idProd} value={producto.idProd}>
              {producto.nombreProd}
            </option>
          ))}

  
        </select>
        <p className="nota">
          Usa <b>Ctrl</b> (Windows) o <b>Cmd</b> (Mac) para seleccionar varios productos
        </p>

        <label htmlFor="porcentaje">Porcentaje de descuento (%):</label>
        <input
          type="number"
          id="porcentaje"
          name="porcentaje"
          value={porcentaje}
          min="1"
          max="100"
          onChange={(e) => setPorcentaje(e.target.value)}
          required
        />

        <label htmlFor="fechaDesde">Fecha Desde:</label>
        <input
          type="date"
          id="fechaDesde"
          name="fechaDesde"
          value={fechaDesde}
          min={hoy}
          onChange={(e) => setFechaDesde(e.target.value)}
          required
        />

        <label htmlFor="fechaHasta">Fecha Hasta:</label>
        <input
          type="date"
          id="fechaHasta"
          name="fechaHasta"
          value={fechaHasta}
          min={fechaDesde || hoy}
          onChange={(e) => setFechaHasta(e.target.value)}
          required
        />


        <div className="acciones-descuento">
          <button type="button" className="btn-registrar" onClick={() => navigate("/gestion-descuentos")}>
            Volver atrás
          </button>
          <button type="submit" className="btn-registrar" disabled={loading}>
            {loading ? "Creando..." : "Crear descuento"}
          </button>
        </div>
        
      </form>
    </div>
  </>
  );
}