"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/AuthContext";
import { usePermisos } from "../hooks/usePermisos";
import SidebarAdministrador from "../components/SidebarAdministrador";
import {
    AvisoAcceso,
    BotonPrimario,
    BotonSecundario,
    Etiqueta,
    EtiquetaEstado,
    MensajeError,
    ModalBase,
    claseCampo,
    claseEtiqueta,
} from "../components/proveedores/UiProveedores";
import {
    ESTADOS_SOLICITUD,
    ETIQUETA_TIPO,
    EstadoSolicitud,
    Proveedor,
    Solicitud,
    TipoProveedor,
    formatearFecha,
    peticionApi,
} from "../lib/proveedores";

/*
 * ============================================================
 * PROVEEDORES · SOLICITUDES Y PROVEEDORES ACTIVOS
 * ============================================================
 */

type Pestana = "solicitudes" | "activos";

export default function ProveedoresPage() {
    const router = useRouter();
    const { usuario, autenticado, cargando: cargandoSesion } = useAuth();
    const { tienePermiso, cargando: cargandoPermisos } = usePermisos();

    const [pestana, setPestana] = useState<Pestana>("solicitudes");

    const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
    const [proveedores, setProveedores] = useState<Proveedor[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    const [busqueda, setBusqueda] = useState("");
    const [filtroTipo, setFiltroTipo] = useState("");
    const [filtroEstado, setFiltroEstado] = useState("");

    const [modalRegistro, setModalRegistro] = useState(false);

    const puedeVer = tienePermiso("PROVEEDORES", "SELECT");
    const puedeAdministrar = tienePermiso("PROVEEDORES", "UPDATE");

    const obtenerDatos = useCallback(async () => {
        try {
            setCargando(true);
            setError("");

            const parametros = new URLSearchParams();
            if (filtroTipo) parametros.set("tipo", filtroTipo);
            if (filtroEstado) parametros.set("estado", filtroEstado);
            if (busqueda.trim()) parametros.set("busqueda", busqueda.trim());

            const [datosSolicitudes, datosProveedores] = await Promise.all([
                peticionApi<{ solicitudes: Solicitud[] }>(`/solicitudes-proveedor?${parametros}`),
                peticionApi<{ proveedores: Proveedor[] }>(
                    `/proveedores${filtroTipo ? `?tipo=${filtroTipo}` : ""}`
                ),
            ]);

            setSolicitudes(datosSolicitudes.solicitudes);
            setProveedores(datosProveedores.proveedores);
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setCargando(false);
        }
    }, [busqueda, filtroTipo, filtroEstado]);

    useEffect(() => {
        if (!puedeVer) return;

        const temporizador = setTimeout(obtenerDatos, 250);
        return () => clearTimeout(temporizador);
    }, [puedeVer, obtenerDatos]);

    if (cargandoSesion || (autenticado && cargandoPermisos)) {
        return <AvisoAcceso titulo="Cargando..." mensaje="Verificando tu sesión." />;
    }

    if (!autenticado || !usuario) {
        return <AvisoAcceso titulo="No hay una sesión activa" mensaje="Inicia sesión para consultar esta página." />;
    }

    if (!puedeVer) {
        return <AvisoAcceso titulo="Sin acceso" mensaje="No tienes permiso para consultar esta página." />;
    }

    const busquedaMinuscula = busqueda.trim().toLowerCase();
    const proveedoresFiltrados = proveedores.filter(
        (p) =>
            !busquedaMinuscula ||
            p.nombre.toLowerCase().includes(busquedaMinuscula) ||
            p.vendorId.toLowerCase().includes(busquedaMinuscula)
    );

    const claseTab = (activa: boolean) =>
        `px-5 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
            activa ? "border-[#6B705C] text-[#3E4234]" : "border-transparent text-[#888888] hover:text-[#3E4234]"
        }`;

    return (
        <main className="min-h-screen px-4 sm:px-6 pt-32 pb-8 sm:pb-12">
            <div className="flex flex-col md:flex-row gap-8 md:gap-0">
                <SidebarAdministrador />

                <div className="flex-1 min-w-0 w-full">
                    <div className="w-full max-w-7xl mx-auto md:pl-8">
                        {/* Encabezado */}
                        <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                            <div>
                                <h1 className="text-3xl font-semibold text-[#3E4234]">Proveedores</h1>
                                <p className="mt-2 text-gray-600">Seguimiento de solicitudes de alta.</p>
                            </div>

                            {puedeAdministrar && (
                                <BotonPrimario onClick={() => setModalRegistro(true)}>
                                    + Registrar solicitud
                                </BotonPrimario>
                            )}
                        </div>

                        <div className="bg-white rounded-lg shadow-md border border-[#D6D6CF] overflow-hidden">
                            {/* Pestañas */}
                            <div className="flex border-b border-[#D6D6CF] bg-[#E7E7E5] px-2" role="tablist">
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={pestana === "solicitudes"}
                                    onClick={() => setPestana("solicitudes")}
                                    className={claseTab(pestana === "solicitudes")}
                                >
                                    Solicitudes ({solicitudes.length})
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={pestana === "activos"}
                                    onClick={() => setPestana("activos")}
                                    className={claseTab(pestana === "activos")}
                                >
                                    Proveedores activos ({proveedoresFiltrados.length})
                                </button>
                            </div>

                            {/* Filtros */}
                            <div className="px-6 py-4 border-b border-[#D6D6CF] flex flex-col sm:flex-row gap-3">
                                <input
                                    type="search"
                                    value={busqueda}
                                    onChange={(e) => setBusqueda(e.target.value)}
                                    placeholder={pestana === "solicitudes" ? "Buscar por proveedor o folio" : "Buscar por proveedor o Vendor ID"}
                                    aria-label="Buscar"
                                    className={`${claseCampo} sm:max-w-xs`}
                                />

                                <select
                                    value={filtroTipo}
                                    onChange={(e) => setFiltroTipo(e.target.value)}
                                    aria-label="Filtrar por tipo"
                                    className={`${claseCampo} sm:max-w-[180px]`}
                                >
                                    <option value="">Tipo: Todos</option>
                                    <option value="INTERNO">Interno</option>
                                    <option value="EXTERNO">Externo</option>
                                </select>

                                {pestana === "solicitudes" && (
                                    <select
                                        value={filtroEstado}
                                        onChange={(e) => setFiltroEstado(e.target.value)}
                                        aria-label="Filtrar por estado"
                                        className={`${claseCampo} sm:max-w-[200px]`}
                                    >
                                        <option value="">Estado: Todos</option>
                                        {(Object.keys(ESTADOS_SOLICITUD) as EstadoSolicitud[]).map((estado) => (
                                            <option key={estado} value={estado}>
                                                {ESTADOS_SOLICITUD[estado].texto}
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </div>

                            <div className="p-6">
                                {error && <MensajeError mensaje={error} />}

                                {cargando && !error && <p className="text-gray-600">Cargando...</p>}

                                {!cargando && !error && pestana === "solicitudes" && (
                                    <TablaSolicitudes
                                        solicitudes={solicitudes}
                                        onVer={(folio) => router.push(`/crud_proveedores/${folio}`)}
                                    />
                                )}

                                {!cargando && !error && pestana === "activos" && (
                                    <TablaProveedores proveedores={proveedoresFiltrados} />
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {modalRegistro && (
                <ModalRegistrarSolicitud
                    onCerrar={() => setModalRegistro(false)}
                    onRegistrada={(folio) => {
                        setModalRegistro(false);
                        router.push(`/crud_proveedores/${folio}`);
                    }}
                />
            )}
        </main>
    );
}

/*
 * ============================================================
 * TABLAS
 * ============================================================
 */

const claseTh = "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#6B705C]";
const claseTd = "px-4 py-3 text-sm text-[#3E4234] align-middle";

function TablaSolicitudes({ solicitudes, onVer }: { solicitudes: Solicitud[]; onVer: (folio: string) => void }) {
    if (solicitudes.length === 0) {
        return <p className="text-gray-600">No hay solicitudes con esos filtros.</p>;
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
                <thead className="border-b border-[#D6D6CF]">
                    <tr>
                        <th className={claseTh}>Folio</th>
                        <th className={claseTh}>Proveedor</th>
                        <th className={claseTh}>Tipo</th>
                        <th className={claseTh}>Etapa actual</th>
                        <th className={claseTh}>Estado</th>
                        <th className={claseTh}>Registro</th>
                        <th className={claseTh}><span className="sr-only">Acciones</span></th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECE8]">
                    {solicitudes.map((s) => (
                        <tr key={s.idSolicitud} className="hover:bg-[#FAFAF8]">
                            <td className={`${claseTd} font-semibold`}>{s.folio}</td>
                            <td className={claseTd}>
                                {s.nombreProveedor}
                                {s.origen === "WEB" && <span className="ml-2 text-xs text-[#888888]">(web)</span>}
                            </td>
                            <td className={claseTd}><Etiqueta>{ETIQUETA_TIPO[s.tipo]}</Etiqueta></td>
                            <td className={claseTd}>{s.etapaActual}</td>
                            <td className={claseTd}><EtiquetaEstado estado={s.estado} /></td>
                            <td className={claseTd}>{formatearFecha(s.fechaRegistro)}</td>
                            <td className={`${claseTd} text-right`}>
                                <BotonSecundario onClick={() => onVer(s.folio)}>Ver</BotonSecundario>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function TablaProveedores({ proveedores }: { proveedores: Proveedor[] }) {
    if (proveedores.length === 0) {
        return <p className="text-gray-600">Aún no hay proveedores activos.</p>;
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
                <thead className="border-b border-[#D6D6CF]">
                    <tr>
                        <th className={claseTh}>Vendor ID</th>
                        <th className={claseTh}>Proveedor</th>
                        <th className={claseTh}>Tipo</th>
                        <th className={claseTh}>Contacto</th>
                        <th className={claseTh}>Correo</th>
                        <th className={claseTh}>Alta</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECE8]">
                    {proveedores.map((p) => (
                        <tr key={p.idProveedor} className="hover:bg-[#FAFAF8]">
                            <td className={`${claseTd} font-mono font-semibold`}>{p.vendorId}</td>
                            <td className={claseTd}>{p.nombre}</td>
                            <td className={claseTd}><Etiqueta>{ETIQUETA_TIPO[p.tipo]}</Etiqueta></td>
                            <td className={claseTd}>{p.nombreContacto}</td>
                            <td className={claseTd}>{p.email}</td>
                            <td className={claseTd}>{formatearFecha(p.fechaAlta)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

/*
 * ============================================================
 * MODAL · REGISTRAR SOLICITUD
 * ============================================================
 */

function ModalRegistrarSolicitud({
    onCerrar,
    onRegistrada,
}: {
    onCerrar: () => void;
    onRegistrada: (folio: string) => void;
}) {
    const [tipo, setTipo] = useState<TipoProveedor>("INTERNO");
    const [formulario, setFormulario] = useState({
        nombreProveedor: "",
        nombreContacto: "",
        telefono: "",
        email: "",
        comentarios: "",
    });
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");

    const cambiar = (campo: keyof typeof formulario) => (e: { target: { value: string } }) =>
        setFormulario((actual) => ({ ...actual, [campo]: e.target.value }));

    const guardar = async () => {
        if (!formulario.nombreProveedor.trim() || !formulario.nombreContacto.trim() || !formulario.telefono.trim() || !formulario.email.trim()) {
            setError("Completa los campos obligatorios.");
            return;
        }

        try {
            setGuardando(true);
            setError("");

            const datos = await peticionApi<{ folio: string }>("/solicitudes-proveedor", {
                method: "POST",
                json: { tipo, ...formulario },
            });

            onRegistrada(datos.folio);
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setGuardando(false);
        }
    };

    const opcionTipo = (valor: TipoProveedor, titulo: string, descripcion: string) => (
        <label
            className={`flex-1 cursor-pointer rounded-md border p-3 transition-colors ${
                tipo === valor ? "border-[#6B705C] bg-[#F1F1EF]" : "border-[#D6D6CF] hover:bg-[#FAFAF8]"
            }`}
        >
            <span className="flex items-center gap-2">
                <input
                    type="radio"
                    name="tipoProveedor"
                    value={valor}
                    checked={tipo === valor}
                    onChange={() => setTipo(valor)}
                    className="accent-[#6B705C]"
                />
                <span className="text-sm font-semibold text-[#3E4234]">{titulo}</span>
            </span>
            <span className="mt-1 block text-xs text-[#6B705C]">{descripcion}</span>
        </label>
    );

    return (
        <ModalBase
            titulo="Registrar solicitud"
            onCerrar={onCerrar}
            cerrando={guardando}
            pie={
                <>
                    <BotonSecundario onClick={onCerrar} disabled={guardando}>Cancelar</BotonSecundario>
                    <BotonPrimario onClick={guardar} disabled={guardando}>
                        {guardando ? "Guardando..." : "Guardar"}
                    </BotonPrimario>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <fieldset>
                    <legend className={claseEtiqueta}>Tipo de proveedor *</legend>
                    <div className="flex flex-col sm:flex-row gap-3">
                        {opcionTipo("INTERNO", "Interno", "Le vende a la tienda")}
                        {opcionTipo("EXTERNO", "Externo", "Vende en la tienda y envía al cliente")}
                    </div>
                </fieldset>

                <div>
                    <label htmlFor="nombreProveedor" className={claseEtiqueta}>Nombre del proveedor *</label>
                    <input id="nombreProveedor" maxLength={150} value={formulario.nombreProveedor} onChange={cambiar("nombreProveedor")} className={claseCampo} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="nombreContacto" className={claseEtiqueta}>Nombre del contacto *</label>
                        <input id="nombreContacto" maxLength={150} value={formulario.nombreContacto} onChange={cambiar("nombreContacto")} className={claseCampo} />
                    </div>
                    <div>
                        <label htmlFor="telefono" className={claseEtiqueta}>Teléfono *</label>
                        <input id="telefono" type="tel" maxLength={30} value={formulario.telefono} onChange={cambiar("telefono")} className={claseCampo} />
                    </div>
                </div>

                <div>
                    <label htmlFor="email" className={claseEtiqueta}>Correo *</label>
                    <input id="email" type="email" maxLength={150} value={formulario.email} onChange={cambiar("email")} className={claseCampo} />
                </div>

                <div>
                    <label htmlFor="comentarios" className={claseEtiqueta}>Comentarios</label>
                    <textarea id="comentarios" rows={3} maxLength={5000} placeholder="Opcional" value={formulario.comentarios} onChange={cambiar("comentarios")} className={claseCampo} />
                </div>

                <MensajeError mensaje={error} />
            </div>
        </ModalBase>
    );
}
