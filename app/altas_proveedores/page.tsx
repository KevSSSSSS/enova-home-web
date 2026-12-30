"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { usePermisos } from "../hooks/usePermisos";
import SidebarAdministrador from "../components/SidebarAdministrador";
import {
    AvisoAcceso,
    BotonPrimario,
    BotonSecundario,
    Etiqueta,
    MensajeError,
    MensajeExito,
    ModalBase,
    claseCampo,
    claseEtiqueta,
} from "../components/proveedores/UiProveedores";
import {
    ETIQUETA_TIPO,
    PeticionAlta,
    formatearFecha,
    peticionApi,
} from "../lib/proveedores";

/*
 * ============================================================
 * ALTAS DE PROVEEDORES
 * ============================================================
 */

type Vista = "PENDIENTES" | "REALIZADAS";

const claseTh = "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#6B705C]";
const claseTd = "px-4 py-3 text-sm text-[#3E4234] align-middle";

export default function AltasProveedoresPage() {
    const { usuario, autenticado, cargando: cargandoSesion } = useAuth();
    const { tienePermiso, cargando: cargandoPermisos } = usePermisos();

    const [vista, setVista] = useState<Vista>("PENDIENTES");
    const [altas, setAltas] = useState<PeticionAlta[]>([]);
    const [totalPendientes, setTotalPendientes] = useState<number | null>(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");
    const [aviso, setAviso] = useState("");

    const [darDeAlta, setDarDeAlta] = useState<PeticionAlta | null>(null);
    const [regresar, setRegresar] = useState<PeticionAlta | null>(null);

    const puedeVer = tienePermiso("ALTAS_PROVEEDORES", "SELECT");
    const puedeAtender = tienePermiso("ALTAS_PROVEEDORES", "UPDATE");

    const obtenerAltas = useCallback(async () => {
        try {
            const datos = await peticionApi<{ altas: PeticionAlta[] }>(`/altas-proveedor?vista=${vista}`);
            setError("");
            setAltas(datos.altas);
            if (vista === "PENDIENTES") setTotalPendientes(datos.altas.length);
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setCargando(false);
        }
    }, [vista]);

    useEffect(() => {
        if (puedeVer) obtenerAltas();
    }, [puedeVer, obtenerAltas]);

    if (cargandoSesion || (autenticado && cargandoPermisos)) {
        return <AvisoAcceso titulo="Cargando..." mensaje="Verificando tu sesión." />;
    }

    if (!autenticado || !usuario) {
        return <AvisoAcceso titulo="No hay una sesión activa" mensaje="Inicia sesión para consultar esta página." />;
    }

    if (!puedeVer) {
        return <AvisoAcceso titulo="Sin acceso" mensaje="No tienes permiso para consultar esta página." />;
    }

    const cambiarVista = (nueva: Vista) => {
        if (nueva === vista) return;
        setCargando(true);
        setVista(nueva);
    };

    const claseTab = (activa: boolean) =>
        `px-5 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
            activa ? "border-[#6B705C] text-[#3E4234]" : "border-transparent text-[#888888] hover:text-[#3E4234]"
        }`;

    const terminar = async (mensaje: string) => {
        setDarDeAlta(null);
        setRegresar(null);
        setAviso(mensaje);
        await obtenerAltas();
    };

    return (
        <main className="min-h-screen px-4 sm:px-6 pt-32 pb-8 sm:pb-12">
            <div className="flex flex-col md:flex-row gap-8 md:gap-0">
                <SidebarAdministrador />

                <div className="flex-1 min-w-0 w-full">
                    <div className="w-full max-w-7xl mx-auto md:pl-8">
                        <div className="mb-8">
                            <h1 className="text-3xl font-semibold text-[#3E4234]">Altas de proveedores</h1>
                            <p className="mt-2 text-gray-600">Peticiones de alta pendientes de atender.</p>
                        </div>

                        {aviso && <div className="mb-4"><MensajeExito mensaje={aviso} /></div>}

                        <div className="bg-white rounded-lg shadow-md border border-[#D6D6CF] overflow-hidden">
                            <div className="flex border-b border-[#D6D6CF] bg-[#E7E7E5] px-2" role="tablist">
                                <button type="button" role="tab" aria-selected={vista === "PENDIENTES"} onClick={() => cambiarVista("PENDIENTES")} className={claseTab(vista === "PENDIENTES")}>
                                    Pendientes{totalPendientes !== null ? ` (${totalPendientes})` : ""}
                                </button>
                                <button type="button" role="tab" aria-selected={vista === "REALIZADAS"} onClick={() => cambiarVista("REALIZADAS")} className={claseTab(vista === "REALIZADAS")}>
                                    Realizadas
                                </button>
                            </div>

                            <div className="p-6">
                                {error && <MensajeError mensaje={error} />}
                                {cargando && !error && <p className="text-gray-600">Cargando...</p>}

                                {!cargando && !error && altas.length === 0 && (
                                    <p className="text-gray-600">
                                        {vista === "PENDIENTES" ? "No hay peticiones de alta pendientes." : "Aún no hay altas realizadas."}
                                    </p>
                                )}

                                {!cargando && !error && altas.length > 0 && (
                                    <div className="overflow-x-auto">
                                        <table className="w-full min-w-[760px]">
                                            <thead className="border-b border-[#D6D6CF]">
                                                <tr>
                                                    <th className={claseTh}>Folio</th>
                                                    <th className={claseTh}>Proveedor</th>
                                                    <th className={claseTh}>Tipo</th>
                                                    <th className={claseTh}>Solicitó</th>
                                                    <th className={claseTh}>Fecha</th>
                                                    {vista === "REALIZADAS" && <th className={claseTh}>Vendor ID</th>}
                                                    {vista === "PENDIENTES" && <th className={claseTh}><span className="sr-only">Acciones</span></th>}
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-[#ECECE8]">
                                                {altas.map((a) => (
                                                    <tr key={a.idSolicitud} className="hover:bg-[#FAFAF8]">
                                                        <td className={`${claseTd} font-semibold`}>{a.folio}</td>
                                                        <td className={claseTd}>
                                                            {a.nombreProveedor}
                                                            {a.comentarioAlta && vista === "PENDIENTES" && (
                                                                <span className="block text-xs text-[#6B705C]">&quot;{a.comentarioAlta}&quot;</span>
                                                            )}
                                                        </td>
                                                        <td className={claseTd}><Etiqueta>{ETIQUETA_TIPO[a.tipo]}</Etiqueta></td>
                                                        <td className={claseTd}>{a.solicito || "—"}</td>
                                                        <td className={claseTd}>{formatearFecha(vista === "REALIZADAS" ? a.fechaAlta : a.fechaPeticion)}</td>
                                                        {vista === "REALIZADAS" && <td className={`${claseTd} font-mono font-semibold`}>{a.vendorId}</td>}
                                                        {vista === "PENDIENTES" && (
                                                            <td className={`${claseTd} text-right whitespace-nowrap`}>
                                                                {puedeAtender && (
                                                                    <div className="inline-flex gap-2">
                                                                        <BotonPrimario onClick={() => { setAviso(""); setDarDeAlta(a); }}>Dar de alta</BotonPrimario>
                                                                        <BotonSecundario onClick={() => { setAviso(""); setRegresar(a); }}>Regresar</BotonSecundario>
                                                                    </div>
                                                                )}
                                                            </td>
                                                        )}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {darDeAlta && <ModalDarDeAlta alta={darDeAlta} onCerrar={() => setDarDeAlta(null)} onHecho={terminar} />}
            {regresar && <ModalRegresar alta={regresar} onCerrar={() => setRegresar(null)} onHecho={terminar} />}
        </main>
    );
}

/*
 * ============================================================
 * MODALES
 * ============================================================
 */

function ModalDarDeAlta({
    alta,
    onCerrar,
    onHecho,
}: {
    alta: PeticionAlta;
    onCerrar: () => void;
    onHecho: (mensaje: string) => void;
}) {
    const esExterno = alta.tipo === "EXTERNO";
    const [emailAcceso, setEmailAcceso] = useState(alta.email);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");

    const confirmar = async () => {
        if (esExterno && !emailAcceso.trim()) {
            setError("El correo de acceso es obligatorio.");
            return;
        }

        try {
            setGuardando(true);
            setError("");
            const datos = await peticionApi(`/altas-proveedor/${alta.folio}`, {
                method: "POST",
                json: esExterno ? { emailAcceso: emailAcceso.trim() } : {},
            });
            onHecho(datos.response || "Proveedor dado de alta.");
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setGuardando(false);
        }
    };

    return (
        <ModalBase
            titulo="Dar de alta"
            ancho="max-w-md"
            onCerrar={onCerrar}
            cerrando={guardando}
            pie={
                <>
                    <BotonSecundario onClick={onCerrar} disabled={guardando}>Cancelar</BotonSecundario>
                    <BotonPrimario onClick={confirmar} disabled={guardando}>
                        {guardando ? "Guardando..." : esExterno ? "✓ Dar de alta y crear acceso" : "✓ Dar de alta"}
                    </BotonPrimario>
                </>
            }
        >
            <p className="text-lg font-semibold text-[#3E4234] flex items-center gap-2">
                {alta.nombreProveedor} <Etiqueta>{ETIQUETA_TIPO[alta.tipo]}</Etiqueta>
            </p>
            <p className="text-sm text-[#6B705C]">Contacto: {alta.nombreContacto}</p>
            <p className="mt-4 text-sm text-[#3E4234]">Se le asignará un <b>Vendor ID</b> al confirmar.</p>

            {esExterno ? (
                <div className="mt-4">
                    <label htmlFor="emailAcceso" className={claseEtiqueta}>Correo de acceso del proveedor *</label>
                    <input
                        id="emailAcceso"
                        type="email"
                        maxLength={150}
                        value={emailAcceso}
                        onChange={(e) => setEmailAcceso(e.target.value)}
                        className={claseCampo}
                    />
                    <p className="mt-1 text-xs text-[#888888]">Recibirá un correo para crear su contraseña.</p>
                </div>
            ) : (
                <p className="mt-4 text-xs text-[#888888]">El proveedor interno no tiene acceso a la plataforma.</p>
            )}

            <div className="mt-3"><MensajeError mensaje={error} /></div>
        </ModalBase>
    );
}

function ModalRegresar({
    alta,
    onCerrar,
    onHecho,
}: {
    alta: PeticionAlta;
    onCerrar: () => void;
    onHecho: (mensaje: string) => void;
}) {
    const [comentario, setComentario] = useState("");
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");

    const confirmar = async () => {
        if (!comentario.trim()) {
            setError("Agrega un comentario con lo que falta.");
            return;
        }

        try {
            setGuardando(true);
            setError("");
            const datos = await peticionApi(`/altas-proveedor/${alta.folio}/regresar`, {
                method: "PUT",
                json: { comentario: comentario.trim() },
            });
            onHecho(datos.response || "La petición fue regresada.");
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setGuardando(false);
        }
    };

    return (
        <ModalBase
            titulo="Regresar petición"
            subtitulo={`${alta.folio} · ${alta.nombreProveedor}`}
            onCerrar={onCerrar}
            cerrando={guardando}
            pie={
                <>
                    <BotonSecundario onClick={onCerrar} disabled={guardando}>Cancelar</BotonSecundario>
                    <BotonPrimario onClick={confirmar} disabled={guardando}>{guardando ? "Guardando..." : "Regresar"}</BotonPrimario>
                </>
            }
        >
            <label htmlFor="comentarioRegresar" className={claseEtiqueta}>¿Qué falta para dar de alta? *</label>
            <textarea
                id="comentarioRegresar"
                rows={4}
                maxLength={2000}
                value={comentario}
                onChange={(e) => setComentario(e.target.value)}
                className={claseCampo}
            />
            <div className="mt-3"><MensajeError mensaje={error} /></div>
        </ModalBase>
    );
}
