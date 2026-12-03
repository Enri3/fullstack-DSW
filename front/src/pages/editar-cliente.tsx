import { useState, useEffect } from "react";
import "../assets/styles/login.css";
import HeaderConPanel from "../components/header_conBotonPanel";
import { obtenerCantidadCarrito } from "../services/cartService";
import { useNavigate } from "react-router-dom";
import type { Cliente } from "../types/Cliente";
import { clienteVacio } from "../types/Cliente";
import MensajeAlerta from "../components/mensajesAlerta";
import { URL_BACK } from "../services/apiConfig";

export default function EditarCliente() {
  const [cantidad, setCantidad] = useState(obtenerCantidadCarrito());
  const navigator = useNavigate();

  const [cliente, setCliente] = useState<Cliente>(clienteVacio);
  const [nombreCli, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [email, setEmail] = useState("");
  const [direccion, setDireccion] = useState("");

  const [mensaje, setMensaje] = useState("");
  const [tipoMensaje, setTipoMensaje] = useState<"success" | "error" | "info">("info");
  // Cambia en cada intento para que el cartel se vuelva a crear y su animación arranque de nuevo.
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const storedCliente = localStorage.getItem("cliente");
    if (storedCliente) {
      const parsedCliente = JSON.parse(storedCliente);
      setCliente(parsedCliente);
      setNombre(parsedCliente.nombreCli || "");
      setApellido(parsedCliente.apellido || "");
      setEmail(parsedCliente.email || "");
      setDireccion(parsedCliente.direccion || "");
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje("");
    setIntento((i) => i + 1);

    if (!nombreCli.trim() || !apellido.trim() || !email.trim() || !direccion.trim()) {
      setTipoMensaje("error");
      setMensaje("Por favor completa todos los campos.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setTipoMensaje("error");
      setMensaje("Por favor ingresa un email válido.");
      return;
    }

    try {
      const res = await fetch(`${URL_BACK}/auth/edit`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          idCli: cliente.idCli,
          nombreCli,
          apellido,
          direccion,
          email,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setTipoMensaje("success");
        setMensaje("¡Tus datos fueron actualizados correctamente!");

        const updatedCliente = { ...cliente, nombreCli, apellido, direccion, email };
        localStorage.setItem("cliente", JSON.stringify(updatedCliente));

        setTimeout(() => navigator("/editar-cliente"), 1000);
      } else {
        setTipoMensaje("error");
        setMensaje(data.message || "Error al editar el perfil");
      }
    } catch (error) {
      console.error("Error al conectar con el servidor:", error);
      setTipoMensaje("error");
      setMensaje("Lo sentimos, no pudimos guardar tus cambios por un problema de conexión. Reintenta más tarde.");
    }
  };

  const handleVolver = () => {
    navigator("/clienteIngresado");
  };

  return (
    <>
      <HeaderConPanel cantidad={cantidad} />

      <div className="login-page">
        <div className="login-container">
          <h2>Editar Perfil</h2>

          {mensaje && <MensajeAlerta key={intento} tipo={tipoMensaje} texto={mensaje} />}

          <form onSubmit={handleSubmit} noValidate>
            <input
              type="text"
              placeholder="Nombre"
              value={nombreCli}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Apellido"
              value={apellido}
              onChange={(e) => setApellido(e.target.value)}
              required
            />
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Dirección"
              value={direccion}
              onChange={(e) => setDireccion(e.target.value)}
              required
            />

            <button type="submit">Guardar cambios</button>
            <button type="button" onClick={handleVolver} style={{ marginTop: "12px" }}>Volver</button>

          </form>
        </div>
      </div>
    </>
  );
}