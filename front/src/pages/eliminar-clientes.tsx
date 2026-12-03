import { useEffect, useMemo, useState } from "react";
import HeaderAdmin from "../components/header_admin";
import MensajeAlerta from "../components/mensajesAlerta";
import { usarNotificacion } from "../mensajes/usarNotificacion";
import type { Cliente } from "../types/Cliente";
import { cambiarTipoMultipleClientes, darDeAltaMultipleClientes, deleteMultipleClientes, buscarClienteFiltro } from "../services/authService";
import { getTiposClientes, type TipoClienteOption } from "../services/tipo_usuarioService";
import "../assets/styles/eliminarClientes.css";
import BuscadorCliente from "../components/buscadorCliente";

export default function EliminarClientes() {

    const { notificacion, mostrarError, mostrarExito } = usarNotificacion();
    const [clientes, setClientes] = useState<Cliente[]>([]);
    const [clientesSeleccionados, setClientesSeleccionados] = useState<number[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string>("");
    const [filtroEstado, setFiltroEstado] = useState<"activos" | "inactivos">("activos");
    const [accionConfirmacion, setAccionConfirmacion] = useState<"eliminar" | "alta" | null>(null);
    const [eliminando, setEliminando] = useState(false);
    const [tiposCliente, setTiposCliente] = useState<TipoClienteOption[]>([]);
    const [mostrarModalTipo, setMostrarModalTipo] = useState(false);
    const [idTipoSeleccionado, setIdTipoSeleccionado] = useState<string>("");
    const [actualizandoTipo, setActualizandoTipo] = useState(false);
    const [dandoDeAlta, setDandoDeAlta] = useState(false);

    const clientesFiltrados = useMemo(
        () => clientes.filter((cliente) => cliente.activo === (filtroEstado === "activos")),
        [clientes, filtroEstado]
    );

    const todosSeleccionados = useMemo(
        () => clientesFiltrados.length > 0 && clientesSeleccionados.length === clientesFiltrados.length,
        [clientesFiltrados.length, clientesSeleccionados.length]
    );

    const tipoNombrePorId = useMemo(() => {
        const mapa = new Map<number, string>();
        tiposCliente.forEach((tipo) => {
            mapa.set(tipo.idTipoCli, tipo.nombreTipo);
        });
        return mapa;
    }, [tiposCliente]);

    const operacionEnCurso = eliminando || dandoDeAlta || actualizandoTipo;
    const puedeEliminar = filtroEstado === "activos" && clientesSeleccionados.length > 0 && !loading && !operacionEnCurso;
    const puedeDarDeAlta = filtroEstado === "inactivos" && clientesSeleccionados.length > 0 && !loading && !operacionEnCurso;
    const puedeCambiarTipo = filtroEstado === "activos" && clientesSeleccionados.length > 0 && !loading && !operacionEnCurso && tiposCliente.length > 0;
    
    const toggleSeleccion = (id: number) => {
        setClientesSeleccionados((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );
    };

    const toggleSeleccionTodos = () => {
        if (todosSeleccionados) {
        setClientesSeleccionados([]);
        } else {
        setClientesSeleccionados(clientesFiltrados.map((c) => c.idCli));
        }
    };

    const cambiarFiltroEstado = (estado: "activos" | "inactivos") => {
        setFiltroEstado(estado);
        setClientesSeleccionados([]);
    };

    const handleDarDeAltaSeleccionados = () => {
        if (clientesSeleccionados.length === 0) {
            mostrarError("Seleccioná al menos un cliente para dar de alta");
            return;
        }

        setAccionConfirmacion("alta");
    }
    const confirmarDarDeAltaSeleccionados = async () => {
        if (clientesSeleccionados.length === 0) {
            setAccionConfirmacion(null);
            return;
        }
        try {
            setDandoDeAlta(true);
            await darDeAltaMultipleClientes(clientesSeleccionados);

            if (clientesSeleccionados.length === 1) {
                mostrarExito("Se ha dado de alta 1 cliente correctamente.");
            } else {
                mostrarExito("Se han dado de alta " + clientesSeleccionados.length + " clientes correctamente.");
            }
            
            setClientes((prev) =>
                prev.map((cliente) =>
                    clientesSeleccionados.includes(cliente.idCli)
                        ? { ...cliente, activo: true }
                        : cliente
                )
            );
            setClientesSeleccionados([]);
            setAccionConfirmacion(null);
        } catch (error) {
            const mensaje = error instanceof Error ? error.message : "Lo sentimos, no pudimos dar de alta a los clientes seleccionados. Intentá nuevamente más tarde.";
            mostrarError(mensaje);
        } finally {
            setDandoDeAlta(false);
        }
    };
    const handleEliminarSeleccionados = () => {
    if (clientesSeleccionados.length === 0) {
        mostrarError("Seleccioná al menos un cliente para eliminar");
        return;
    }

    setAccionConfirmacion("eliminar");
    };

    const confirmarEliminarSeleccionados = async () => {
    if (clientesSeleccionados.length === 0) {
        setAccionConfirmacion(null);
        return;
    }

        try {
            setEliminando(true);
            await deleteMultipleClientes(clientesSeleccionados);

            if (clientesSeleccionados.length === 1) {
                mostrarExito("Se ha eliminado 1 cliente correctamente.");
            } else {
                mostrarExito("Se han eliminado " + clientesSeleccionados.length + " clientes correctamente.");
            }
            
            setClientes((prev) =>
                prev.map((cliente) =>
                    clientesSeleccionados.includes(cliente.idCli)
                        ? { ...cliente, activo: false }
                        : cliente
                )
            );
            setClientesSeleccionados([]);
            setAccionConfirmacion(null);
        } catch (error) {
            const mensaje = error instanceof Error ? error.message : "No pudimos eliminar a los clientes seleccionados. Intentá nuevamente más tarde.";
            mostrarError(mensaje);
        } finally {
            setEliminando(false);
        }
    };

    const cancelarConfirmacion = () => {
        if (operacionEnCurso) return;
        setAccionConfirmacion(null);
    };

    const abrirModalCambiarTipo = () => {
        if (clientesSeleccionados.length === 0) {
            mostrarError("Seleccioná al menos un cliente para cambiar el tipo");
            return;
        }

        if (tiposCliente.length === 0) {
            mostrarError("No hay tipos de cliente disponibles para seleccionar");
            return;
        }

        const primerTipo = tiposCliente[0];
        if (!primerTipo) {
            mostrarError("No hay tipos de cliente disponibles para seleccionar");
            return;
        }

        setIdTipoSeleccionado((prev) => prev || String(primerTipo.idTipoCli));
        setMostrarModalTipo(true);
    };

    const cancelarCambiarTipo = () => {
        if (actualizandoTipo) return;
        setMostrarModalTipo(false);
    };

    const confirmarCambiarTipo = async () => {
        if (clientesSeleccionados.length === 0) {
            setMostrarModalTipo(false);
            return;
        }

        const nuevoTipoId = Number(idTipoSeleccionado);
        if (Number.isNaN(nuevoTipoId)) {
            mostrarError("Seleccioná un tipo de cliente válido");
            return;
        }

        try {
            setActualizandoTipo(true);
            await cambiarTipoMultipleClientes(clientesSeleccionados, nuevoTipoId);

            setClientes((prev) =>
                prev.map((cliente) =>
                    clientesSeleccionados.includes(cliente.idCli)
                        ? { ...cliente, idTipoCli: nuevoTipoId }
                        : cliente
                )
            );

            const nombreTipo = tipoNombrePorId.get(nuevoTipoId) || `ID ${nuevoTipoId}`;
            mostrarExito(
                clientesSeleccionados.length === 1
                    ? `Se cambió el tipo del cliente a ${nombreTipo}.`
                    : `Se cambió el tipo de ${clientesSeleccionados.length} clientes a ${nombreTipo}.`
            );

            setMostrarModalTipo(false);
            setClientesSeleccionados([]);
        } catch (error) {
            const mensaje = error instanceof Error ? error.message : "No se pudo cambiar el tipo de cliente";
            mostrarError(mensaje);
        } finally {
            setActualizandoTipo(false);
        }
    };

        useEffect(() => {
                setClientesSeleccionados((prev) => prev.filter((id) => clientesFiltrados.some((c) => c.idCli === id)));
        }, [clientesFiltrados]);

        useEffect(() => {
                                if (!accionConfirmacion && !mostrarModalTipo) return;

                const manejarTeclaEscape = (event: KeyboardEvent) => {
                                                if (event.key === "Escape" && !operacionEnCurso) {
                                                                setAccionConfirmacion(null);
                                                                setMostrarModalTipo(false);
                        }
                };

                window.addEventListener("keydown", manejarTeclaEscape);
                return () => window.removeEventListener("keydown", manejarTeclaEscape);
                }, [accionConfirmacion, mostrarModalTipo, operacionEnCurso]);

      useEffect(() => {
        const fetchClientes = async () => {
                    setError("");
          try {
                        const [data, tipos] = await Promise.all([buscarClienteFiltro(""), getTiposClientes()]);
                        const clientesNormalizados = Array.isArray(data) ? data : data ? [data] : [];
                        setClientes(clientesNormalizados);
                                                setTiposCliente(Array.isArray(tipos) ? tipos : []);
                        if (Array.isArray(tipos) && tipos.length > 0) {
                            const primerTipo = tipos[0];
                            if (primerTipo) {
                                setIdTipoSeleccionado(String(primerTipo.idTipoCli));
                            }
                                                }
          } catch (err) {
            setError("Lo sentimos, no pudimos cargar los clientes seleccionados. Intentá nuevamente más tarde.");
            setClientes([]);
                        setTiposCliente([]);
          } finally {
            setLoading(false);
          }
        };
        fetchClientes();
      }, []);

     return (
    <>
        <HeaderAdmin/>
        {notificacion && (
          <MensajeAlerta tipo={notificacion.tipo} texto={notificacion.texto} />
        )} 

        <div className="admin-page-container">
            <h2 className="admin-page-title">Panel de Administración - Clientes</h2>
            
            <div className="filtros-estado-clientes" role="group" aria-label="Filtrar clientes por estado">
                <button
                    type="button"
                    className={filtroEstado === "activos" ? "btn-filtro-estado seleccionado" : "btn-filtro-estado"}
                    onClick={() => cambiarFiltroEstado("activos")}
                    aria-pressed={filtroEstado === "activos"}
                >
                    Activos
                </button>
                <button
                    type="button"
                    className={filtroEstado === "inactivos" ? "btn-filtro-estado seleccionado" : "btn-filtro-estado"}
                    onClick={() => cambiarFiltroEstado("inactivos")}
                    aria-pressed={filtroEstado === "inactivos"}
                >
                    Inactivos
                </button>
            </div>

                <BuscadorCliente onResultados={setClientes} setLoading={setLoading} />
            <p className="ayuda-filtro-estado">La búsqueda muestra solo clientes {filtroEstado}.</p>

            {loading && <p className="text-gray-500 mt-3 text-center">Buscando...</p>}

            {!loading && error && (
                <p className="no-data-message" role="alert">{error}</p>
            )}
            
            <div className="admin-actions-bar">
                {filtroEstado === "activos" ? (
                    <>
                        <button
                            onClick={abrirModalCambiarTipo}
                            className="btn-change-type"
                            disabled={!puedeCambiarTipo}
                            aria-disabled={!puedeCambiarTipo}
                        >
                            {actualizandoTipo ? "Cambiando tipo..." : `Cambiar tipo (${clientesSeleccionados.length})`}
                        </button>
                        <button
                            onClick={handleEliminarSeleccionados}
                            className="btn-delete-selected"
                            disabled={!puedeEliminar}
                            aria-disabled={!puedeEliminar}
                        >
                            {eliminando ? "Dando de baja..." : `Dar de baja seleccionados (${clientesSeleccionados.length})`}
                        </button>
                    </>
                ) : (
                    <button
                        onClick={handleDarDeAltaSeleccionados}
                        className="btn-dar-de-alta-selected"
                        disabled={!puedeDarDeAlta}
                        aria-disabled={!puedeDarDeAlta}
                    >
                        {dandoDeAlta ? "Dando de alta..." : `Dar de alta seleccionados (${clientesSeleccionados.length})`}
                    </button>
                )}
            </div>


            {(!loading && clientesFiltrados.length === 0) && (
                <p className="no-data-message">
                    No se encontraron clientes {filtroEstado} que coincidan con la búsqueda.
                </p>
            )}

            {!loading && clientesFiltrados.length > 0 && (
                <table className="admin-table" aria-label="Listado de clientes">
                    <thead>
                        <tr>
                            <th className="th-checkbox">
                                <input
                                    type="checkbox"
                                    checked={todosSeleccionados}
                                    onChange={toggleSeleccionTodos}
                                    title={todosSeleccionados ? "Deseleccionar todos" : "Seleccionar todos"}
                                    aria-label={todosSeleccionados ? "Deseleccionar todos los clientes" : "Seleccionar todos los clientes"}
                                    disabled={eliminando}
                                />
                            </th>
                            <th>Nombre</th>
                            <th>Apellido</th>
                            <th>Email</th>
                            <th>Tipo Cliente</th>
                            <th>ID</th>
                            <th>Estado</th>
                        </tr>
                    </thead>
                    <tbody>
                        {clientesFiltrados.map((cliente) => (
                            <tr key={(cliente.idCli)}>
                                <td className="td-checkbox">
                                    <input
                                        type="checkbox"
                                        checked={clientesSeleccionados.includes(cliente.idCli)}
                                        onChange={() => toggleSeleccion(cliente.idCli)}
                                        aria-label={`Seleccionar cliente ${cliente.nombreCli} ${cliente.apellido || ""}`.trim()}
                                        disabled={eliminando}
                                    />
                                </td>
                                <td>{cliente.nombreCli}</td>
                                <td>{cliente.apellido || 'N/A'}</td>
                                <td>{cliente.email}</td>
                                <td>{tipoNombrePorId.get(cliente.idTipoCli) || `ID ${cliente.idTipoCli}`}</td>
                                <td>{cliente.idCli}</td>
                                <td>{cliente.activo ? "Activo" : "Inactivo"}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>

        {accionConfirmacion && (
            <div className="modal-overlay" onClick={cancelarConfirmacion}>
                <div
                    className="modal-confirmacion"
                    onClick={(e) => e.stopPropagation()}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-eliminar-clientes-titulo"
                    aria-describedby="modal-eliminar-clientes-descripcion"
                >
                    <h2 id="modal-eliminar-clientes-titulo">
                        {accionConfirmacion === "alta"
                            ? "¿Estás seguro de que quieres dar de alta estos clientes?"
                            : "¿Estás seguro de que quieres dar de baja estos clientes?"}
                    </h2>
                    <p id="modal-eliminar-clientes-descripcion">
                        {accionConfirmacion === "alta"
                            ? "Se dará de alta "
                            : clientesSeleccionados.length === 1 ? "Se dará de baja " : "Se darán de baja "}
                        <strong>{clientesSeleccionados.length}</strong>
                        {clientesSeleccionados.length === 1 ? " cliente." : " clientes."}
                    </p>
                    <div className="modal-botones">
                        <button
                            type="button"
                            className="modal-btn-confirmar"
                            onClick={() => void (
                                accionConfirmacion === "alta"
                                    ? confirmarDarDeAltaSeleccionados()
                                    : confirmarEliminarSeleccionados()
                            )}
                            disabled={operacionEnCurso}
                        >
                            {dandoDeAlta
                                ? "Dando de alta..."
                                : eliminando
                                    ? "Dando de baja..."
                                    : accionConfirmacion === "alta" ? "Sí, dar de alta" : "Sí, dar de baja"}
                        </button>
                        <button
                            type="button"
                            className="modal-btn-cancelar"
                            onClick={cancelarConfirmacion}
                            disabled={operacionEnCurso}
                        >
                            Cancelar
                        </button>
                    </div>
                </div>
            </div>
        )}

        {mostrarModalTipo && (
            <div className="modal-overlay" onClick={cancelarCambiarTipo}>
                <div
                    className="modal-confirmacion"
                    onClick={(e) => e.stopPropagation()}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-cambiar-tipo-titulo"
                    aria-describedby="modal-cambiar-tipo-descripcion"
                >
                    <h2 id="modal-cambiar-tipo-titulo">Cambiar tipo de cliente</h2>
                    <p id="modal-cambiar-tipo-descripcion">
                        Seleccioná el nuevo tipo para <strong>{clientesSeleccionados.length}</strong>
                        {clientesSeleccionados.length === 1 ? " cliente." : " clientes."}
                    </p>

                    <label className="modal-select-label" htmlFor="tipo-cliente-select">Tipo de cliente</label>
                    <select
                        id="tipo-cliente-select"
                        className="modal-select"
                        value={idTipoSeleccionado}
                        onChange={(e) => setIdTipoSeleccionado(e.target.value)}
                        disabled={actualizandoTipo}
                    >
                        {tiposCliente.map((tipo) => (
                            <option key={tipo.idTipoCli} value={tipo.idTipoCli}>
                                {tipo.nombreTipo}
                            </option>
                        ))}
                    </select>

                    <div className="modal-botones">
                        <button
                            type="button"
                            className="modal-btn-confirmar"
                            onClick={() => void confirmarCambiarTipo()}
                            disabled={actualizandoTipo}
                        >
                            {actualizandoTipo ? "Guardando..." : "Guardar tipo"}
                        </button>
                        <button
                            type="button"
                            className="modal-btn-cancelar"
                            onClick={cancelarCambiarTipo}
                            disabled={actualizandoTipo}
                        >
                            Cancelar
                        </button>
                    </div>
                </div>
            </div>
        )}
    </>
  );
}