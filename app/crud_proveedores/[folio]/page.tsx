"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useAuth } from "../../context/AuthContext";
import { usePermisos } from "../../hooks/usePermisos";
import SidebarAdministrador from "../../components/SidebarAdministrador";
import {
    AvisoAcceso,
    BotonPrimario,
    BotonSecundario,
    Etiqueta,
    EtiquetaEstado,
    MensajeError,
    MensajeExito,
    ModalBase,
    claseCampo,
    claseEtiqueta,
} from "../../components/proveedores/UiProveedores";
import {
    API_URL,
    ETIQUETA_TIPO,
    MovimientoHistorial,
    SolicitudDetalle,
    formatearFechaHora,
    peticionApi,
} from "../../lib/proveedores";

/*
 * ============================================================
 * SEGUIMIENTO DE UNA SOLICITUD DE PROVEEDOR
 * ============================================================
 */

type Cambio = "espera" | "reanudar" | "rechazar";

const TEXTO_CAMBIO: Record<Cambio, { titulo: string; boton: string; pide: string; obligatorio: boolean }> = {
    espera: { titulo: "Poner en espera", boton: "Poner en espera", pide: "¿Qué falta o qué duda tiene el proveedor?", obligatorio: true },
    reanudar: { titulo: "Reanudar", boton: "Reanudar", pide: "Comentario (opcional)", obligatorio: false },
    rechazar: { titulo: "Rechazar solicitud", boton: "Rechazar", pide: "Motivo del rechazo", obligatorio: true },
};

export default function SeguimientoProveedorPage() {
    const { folio } = useParams<{ folio: string }>();
    const { usuario, autenticado, cargando: cargandoSesion } = useAuth();
    const { tienePermiso, cargando: cargandoPermisos } = usePermisos();

    const [solicitud, setSolicitud] = useState<SolicitudDetalle | null>(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");
    const [aviso, setAviso] = useState("");

    const [comentarioEtapa, setComentarioEtapa] = useState("");
    const [archivoEtapa, setArchivoEtapa] = useState<File | null>(null);
    const [guardandoEtapa, setGuardandoEtapa] = useState(false);
    const [errorEtapa, setErrorEtapa] = useState("");
    const entradaArchivo = useRef<HTMLInputElement>(null);

    const [cambio, setCambio] = useState<Cambio | null>(null);
    const [modalAlta, setModalAlta] = useState(false);

    const puedeVer = tienePermiso("PROVEEDORES", "SELECT");
    const puedeAdministrar = tienePermiso("PROVEEDORES", "UPDATE");

    const obtenerSolicitud = useCallback(async () => {
        try {
            const datos = await peticionApi<{ solicitud: SolicitudDetalle }>(
                `/solicitudes-proveedor/${encodeURIComponent(folio)}`
            );
            setError("");
            setSolicitud(datos.solicitud);
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setCargando(false);
        }
    }, [folio]);

    useEffect(() => {
        if (puedeVer) obtenerSolicitud();
    }, [puedeVer, obtenerSolicitud]);

    if (cargandoSesion || (autenticado && cargandoPermisos)) {
        return <AvisoAcceso titulo="Cargando..." mensaje="Verificando tu sesión." />;
    }

    if (!autenticado || !usuario) {
        return <AvisoAcceso titulo="No hay una sesión activa" mensaje="Inicia sesión para consultar esta página." />;
    }

    if (!puedeVer) {
        return <AvisoAcceso titulo="Sin acceso" mensaje="No tienes permiso para consultar esta página." />;
    }

    const quitarArchivo = () => {
        setArchivoEtapa(null);
        if (entradaArchivo.current) entradaArchivo.current.value = "";
    };

    const despuesDeCambio = async (mensaje: string) => {
        setAviso(mensaje);
        setComentarioEtapa("");
        quitarArchivo();
        await obtenerSolicitud();
    };

    const completarEtapa = async () => {
        if (!solicitud) return;

        try {
            setGuardandoEtapa(true);
            setErrorEtapa("");
            setAviso("");

            const formData = new FormData();
            if (comentarioEtapa.trim()) formData.append("comentario", comentarioEtapa.trim());
            if (archivoEtapa) formData.append("archivo", archivoEtapa);

            const datos = await peticionApi(`/solicitudes-proveedor/${solicitud.folio}/etapa`, {
                method: "PUT",
                formData,
            });

            await despuesDeCambio(datos.response || "Etapa completada.");
        } catch (e) {
            setErrorEtapa((e as Error).message);
        } finally {
            setGuardandoEtapa(false);
        }
    };

    return (
        <main className="min-h-screen px-4 sm:px-6 pt-32 pb-8 sm:pb-12">
            <div className="flex flex-col md:flex-row gap-8 md:gap-0">
                <SidebarAdministrador />

                <div className="flex-1 min-w-0 w-full">
                    <div className="w-full max-w-7xl mx-auto md:pl-8">
                        <nav aria-label="Ruta" className="text-sm text-[#888888] mb-2">
                            <Link href="/crud_proveedores" className="hover:text-[#3E4234] hover:underline">
                                Proveedores
                            </Link>
                            {" › "}
                            <span>{folio}</span>
                        </nav>

                        {cargando && <p className="text-gray-600">Cargando solicitud...</p>}
                        {!cargando && error && <MensajeError mensaje={error} />}

                        {solicitud && (
                            <Detalle
                                solicitud={solicitud}
                                puedeAdministrar={puedeAdministrar}
                                aviso={aviso}
                                onCambio={setCambio}
                                onSolicitarAlta={() => setModalAlta(true)}
                                formularioEtapa={{
                                    comentario: comentarioEtapa,
                                    setComentario: setComentarioEtapa,
                                    archivo: archivoEtapa,
                                    setArchivo: setArchivoEtapa,
                                    quitarArchivo,
                                    entradaArchivo,
                                    guardando: guardandoEtapa,
                                    error: errorEtapa,
                                    onCompletar: completarEtapa,
                                }}
                            />
                        )}
                    </div>
                </div>
            </div>

            {solicitud && cambio && (
                <ModalCambioEstado
                    folio={solicitud.folio}
                    cambio={cambio}
                    onCerrar={() => setCambio(null)}
                    onHecho={async (mensaje) => {
                        setCambio(null);
                        await despuesDeCambio(mensaje);
                    }}
                />
            )}

            {solicitud && modalAlta && (
                <ModalSolicitarAlta
                    solicitud={solicitud}
                    onCerrar={() => setModalAlta(false)}
                    onHecho={async (mensaje) => {
                        setModalAlta(false);
                        await despuesDeCambio(mensaje);
                    }}
                />
            )}
        </main>
    );
}

/*
 * ============================================================
 * DETALLE
 * ============================================================
 */

interface FormularioEtapa {
    comentario: string;
    setComentario: (valor: string) => void;
    archivo: File | null;
    setArchivo: (archivo: File | null) => void;
    quitarArchivo: () => void;
    entradaArchivo: React.RefObject<HTMLInputElement | null>;
    guardando: boolean;
    error: string;
    onCompletar: () => void;
}

function Detalle({
    solicitud,
    puedeAdministrar,
    aviso,
    onCambio,
    onSolicitarAlta,
    formularioEtapa,
}: {
    solicitud: SolicitudDetalle;
    puedeAdministrar: boolean;
    aviso: string;
    onCambio: (cambio: Cambio) => void;
    onSolicitarAlta: () => void;
    formularioEtapa: FormularioEtapa;
}) {
    const enProceso = solicitud.estado === "EN_PROCESO";
    const enEspera = solicitud.estado === "EN_ESPERA";
    const posicionAlta = solicitud.etapas.length - 2; // índice de "Alta solicitada"
    const indiceActual = solicitud.etapasCompletadas; // siguiente etapa por completar

    // Fecha, usuario y comentario de cada etapa completada.
    // El historial viene del más reciente al más antiguo.
    const registroEtapa = (nombre: string, indice: number) =>
        solicitud.historial.find((h) => {
            if (indice === 0) return h.accion === "SOLICITUD_REGISTRADA";
            if (indice === posicionAlta) return h.accion === "ALTA_SOLICITADA";
            if (indice === solicitud.etapas.length - 1) return h.accion === "ALTA_REALIZADA";
            return h.accion === "ETAPA_COMPLETADA" && h.descripcion === nombre;
        });

    const ultimoMovimiento = solicitud.historial[0];
    const regresada = ultimoMovimiento?.accion === "ALTA_REGRESADA";
    const archivos = solicitud.historial.filter((h) => h.tieneArchivo);

    return (
        <>
            {/* Encabezado */}
            <div className="mb-6 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-semibold text-[#3E4234] flex flex-wrap items-center gap-3">
                        {solicitud.nombreProveedor}
                        <Etiqueta>{ETIQUETA_TIPO[solicitud.tipo]}</Etiqueta>
                        <EtiquetaEstado estado={solicitud.estado} />
                    </h1>
                    <p className="mt-2 text-gray-600">
                        Contacto: {solicitud.nombreContacto} · {solicitud.email}
                        {solicitud.telefono && ` · ${solicitud.telefono}`}
                    </p>
                    {solicitud.vendorId && (
                        <p className="mt-1 text-sm text-[#3E4234]">
                            Vendor ID: <span className="font-mono font-semibold">{solicitud.vendorId}</span>
                        </p>
                    )}
                </div>

                {puedeAdministrar && (enProceso || enEspera) && (
                    <div className="flex flex-wrap gap-3">
                        {enProceso && <BotonSecundario onClick={() => onCambio("espera")}>Poner en espera</BotonSecundario>}
                        {enEspera && <BotonPrimario onClick={() => onCambio("reanudar")}>Reanudar</BotonPrimario>}
                        <BotonSecundario peligro onClick={() => onCambio("rechazar")}>Rechazar</BotonSecundario>
                    </div>
                )}
            </div>

            <div className="flex flex-col gap-3 mb-6">
                <MensajeExito mensaje={aviso} />
                {enEspera && ultimoMovimiento?.comentario && (
                    <p className="text-sm text-[#8A6100] bg-[#FBF0D4] border border-[#EED9A4] rounded-md px-4 py-3">
                        En espera: {ultimoMovimiento.comentario}
                    </p>
                )}
                {regresada && enProceso && (
                    <p className="text-sm text-[#8A6100] bg-[#FBF0D4] border border-[#EED9A4] rounded-md px-4 py-3">
                        La petición de alta fue regresada{ultimoMovimiento.comentario ? `: ${ultimoMovimiento.comentario}` : "."}
                    </p>
                )}
                {(solicitud.productosOfrece || solicitud.comentarios) && (
                    <div className="text-sm text-[#3E4234] bg-[#FAFAF8] border border-[#ECECE8] rounded-md px-4 py-3">
                        {solicitud.productosOfrece && <p><b>Productos:</b> {solicitud.productosOfrece}</p>}
                        {solicitud.comentarios && <p className="mt-1 whitespace-pre-line"><b>Comentarios:</b> {solicitud.comentarios}</p>}
                    </div>
                )}
            </div>

            <div className="flex flex-col lg:flex-row gap-6 items-start">
                {/* Etapas */}
                <section className="flex-1 w-full bg-white rounded-lg shadow-md border border-[#D6D6CF] overflow-hidden" aria-label="Etapas del proceso">
                    <div className="bg-[#E7E7E5] px-6 py-4 border-b border-[#D6D6CF] flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-[#3E4234]">Etapas del proceso</h2>
                        <span className="text-sm text-[#6B705C]">
                            {solicitud.etapasCompletadas} de {solicitud.totalEtapas}
                        </span>
                    </div>

                    <ol className="px-6 py-2">
                        {solicitud.etapas.map((nombre, indice) => {
                            const completada = indice < indiceActual;
                            const actual = indice === indiceActual;
                            const registro = completada ? registroEtapa(nombre, indice) : undefined;
                            const esContrato = /contrato/i.test(nombre);

                            return (
                                <li key={nombre} className={`flex gap-4 py-4 ${indice > 0 ? "border-t border-[#ECECE8]" : ""}`}>
                                    <span
                                        className={`flex-none w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                                            completada
                                                ? "bg-[#2F7D4F] text-white"
                                                : actual
                                                    ? "border-2 border-[#6B705C] text-[#3E4234]"
                                                    : "border border-[#D6D6CF] text-[#AAAAAA]"
                                        }`}
                                        aria-hidden="true"
                                    >
                                        {completada ? "✓" : indice + 1}
                                    </span>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <p className={`font-medium ${completada || actual ? "text-[#3E4234]" : "text-[#999999]"}`}>{nombre}</p>
                                            {completada && <span className="text-xs text-[#2F7D4F]">Completada</span>}
                                        </div>

                                        {registro && (
                                            <p className="mt-0.5 text-xs text-[#6B705C]">
                                                {formatearFechaHora(registro.fecha)}
                                                {registro.usuario ? ` · ${registro.usuario}` : solicitud.origen === "WEB" && indice === 0 ? " · Desde la web" : ""}
                                                {registro.comentario ? ` · "${registro.comentario}"` : ""}
                                            </p>
                                        )}

                                        {actual && puedeAdministrar && enProceso && indice < posicionAlta && (
                                            <div className="mt-3 flex flex-col gap-3">
                                                <div className="flex flex-col sm:flex-row gap-3">
                                                    <input
                                                        value={formularioEtapa.comentario}
                                                        onChange={(e) => formularioEtapa.setComentario(e.target.value)}
                                                        placeholder="Comentario (opcional)"
                                                        aria-label={`Comentario para ${nombre}`}
                                                        maxLength={2000}
                                                        className={claseCampo}
                                                    />
                                                    <label className="px-4 py-3 text-sm rounded border border-[#D6D6CF] text-[#3E4234] hover:bg-[#F1F1EF] cursor-pointer whitespace-nowrap text-center">
                                                        {esContrato ? "Adjuntar contrato" : "Adjuntar archivo"}
                                                        <input
                                                            ref={formularioEtapa.entradaArchivo}
                                                            type="file"
                                                            accept=".pdf,.jpg,.jpeg,.png"
                                                            className="sr-only"
                                                            onChange={(e) => formularioEtapa.setArchivo(e.target.files?.[0] || null)}
                                                        />
                                                    </label>
                                                </div>
                                                {formularioEtapa.archivo && (
                                                    <p className="text-xs text-[#6B705C]">
                                                        Archivo: {formularioEtapa.archivo.name}{" "}
                                                        <button
                                                            type="button"
                                                            className="underline cursor-pointer"
                                                            onClick={formularioEtapa.quitarArchivo}
                                                        >
                                                            Quitar
                                                        </button>
                                                    </p>
                                                )}
                                                <p className="text-xs text-[#888888]">PDF, JPG o PNG de hasta 10 MB.</p>
                                                <MensajeError mensaje={formularioEtapa.error} />
                                                <div>
                                                    <BotonPrimario onClick={formularioEtapa.onCompletar} disabled={formularioEtapa.guardando}>
                                                        {formularioEtapa.guardando ? "Guardando..." : "Marcar como completada"}
                                                    </BotonPrimario>
                                                </div>
                                            </div>
                                        )}

                                        {actual && puedeAdministrar && enProceso && indice === posicionAlta && (
                                            <div className="mt-3">
                                                <BotonPrimario onClick={onSolicitarAlta}>Solicitar alta</BotonPrimario>
                                            </div>
                                        )}

                                        {actual && solicitud.estado === "ALTA_SOLICITADA" && indice === posicionAlta + 1 && (
                                            <p className="mt-1 text-xs text-[#6B705C]">Se completa al dar de alta al proveedor.</p>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ol>
                </section>

                {/* Historial y archivos */}
                <aside className="w-full lg:w-[320px] flex-none flex flex-col gap-6">
                    <section className="bg-white rounded-lg shadow-md border border-[#D6D6CF] overflow-hidden" aria-label="Historial">
                        <h2 className="bg-[#E7E7E5] px-5 py-4 border-b border-[#D6D6CF] text-lg font-semibold text-[#3E4234]">Historial</h2>
                        <ol className="px-5 py-3 max-h-[420px] overflow-y-auto">
                            {solicitud.historial.map((h) => (
                                <ItemHistorial key={h.idHistorial} movimiento={h} />
                            ))}
                        </ol>
                    </section>

                    <section className="bg-white rounded-lg shadow-md border border-[#D6D6CF] overflow-hidden" aria-label="Archivos">
                        <h2 className="bg-[#E7E7E5] px-5 py-4 border-b border-[#D6D6CF] text-lg font-semibold text-[#3E4234]">Archivos</h2>
                        <div className="px-5 py-4">
                            {archivos.length === 0 ? (
                                <p className="text-sm text-[#888888]">Sin archivos</p>
                            ) : (
                                <ul className="flex flex-col gap-2">
                                    {archivos.map((h) => (
                                        <li key={h.idHistorial}>
                                            <a
                                                href={`${API_URL}/solicitudes-proveedor/${solicitud.folio}/archivos/${h.idHistorial}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-sm text-[#6B705C] underline hover:text-[#3E4234] break-all"
                                            >
                                                {h.nombreArchivo}
                                            </a>
                                            <span className="block text-xs text-[#888888]">{h.descripcion} · {formatearFechaHora(h.fecha)}</span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </section>
                </aside>
            </div>
        </>
    );
}

function ItemHistorial({ movimiento }: { movimiento: MovimientoHistorial }) {
    return (
        <li className="py-2.5 border-l-2 border-[#D6D6CF] pl-4 relative">
            <span className="absolute -left-[5px] top-4 w-2 h-2 rounded-full bg-[#6B705C]" aria-hidden="true" />
            <p className="text-sm font-medium text-[#3E4234]">{movimiento.descripcion}</p>
            {movimiento.comentario && <p className="text-sm text-[#555555] whitespace-pre-line">&quot;{movimiento.comentario}&quot;</p>}
            <p className="text-xs text-[#888888]">
                {formatearFechaHora(movimiento.fecha)}
                {movimiento.usuario && ` · ${movimiento.usuario}`}
            </p>
        </li>
    );
}

/*
 * ============================================================
 * MODALES
 * ============================================================
 */

function ModalCambioEstado({
    folio,
    cambio,
    onCerrar,
    onHecho,
}: {
    folio: string;
    cambio: Cambio;
    onCerrar: () => void;
    onHecho: (mensaje: string) => void;
}) {
    const textos = TEXTO_CAMBIO[cambio];
    const [comentario, setComentario] = useState("");
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");

    const confirmar = async () => {
        if (textos.obligatorio && !comentario.trim()) {
            setError("Agrega un comentario.");
            return;
        }

        try {
            setGuardando(true);
            setError("");
            const datos = await peticionApi(`/solicitudes-proveedor/${folio}/${cambio}`, {
                method: "PUT",
                json: { comentario: comentario.trim() },
            });
            onHecho(datos.response || "Listo.");
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setGuardando(false);
        }
    };

    return (
        <ModalBase
            titulo={textos.titulo}
            subtitulo={folio}
            onCerrar={onCerrar}
            cerrando={guardando}
            pie={
                <>
                    <BotonSecundario onClick={onCerrar} disabled={guardando}>Cancelar</BotonSecundario>
                    <BotonPrimario onClick={confirmar} disabled={guardando}>
                        {guardando ? "Guardando..." : textos.boton}
                    </BotonPrimario>
                </>
            }
        >
            <label htmlFor="comentarioCambio" className={claseEtiqueta}>
                {textos.pide}{textos.obligatorio ? " *" : ""}
            </label>
            <textarea
                id="comentarioCambio"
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

function ModalSolicitarAlta({
    solicitud,
    onCerrar,
    onHecho,
}: {
    solicitud: SolicitudDetalle;
    onCerrar: () => void;
    onHecho: (mensaje: string) => void;
}) {
    const [comentario, setComentario] = useState("");
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");

    const enviar = async () => {
        try {
            setGuardando(true);
            setError("");
            const datos = await peticionApi(`/solicitudes-proveedor/${solicitud.folio}/solicitar-alta`, {
                method: "PUT",
                json: { comentario: comentario.trim() },
            });
            onHecho(datos.response || "Se envió la petición de alta.");
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setGuardando(false);
        }
    };

    return (
        <ModalBase
            titulo="Solicitar alta"
            onCerrar={onCerrar}
            cerrando={guardando}
            pie={
                <>
                    <BotonSecundario onClick={onCerrar} disabled={guardando}>Cancelar</BotonSecundario>
                    <BotonPrimario onClick={enviar} disabled={guardando}>
                        {guardando ? "Enviando..." : "Enviar petición"}
                    </BotonPrimario>
                </>
            }
        >
            <p className="text-sm text-[#3E4234]">Se enviará la petición de alta de:</p>
            <p className="mt-3 text-[#3E4234]">
                <b>{solicitud.nombreProveedor}</b> · Proveedor {ETIQUETA_TIPO[solicitud.tipo].toLowerCase()}
            </p>
            <label htmlFor="comentarioAlta" className={`${claseEtiqueta} mt-5`}>Comentario (opcional)</label>
            <textarea
                id="comentarioAlta"
                rows={3}
                maxLength={2000}
                value={comentario}
                onChange={(e) => setComentario(e.target.value)}
                className={claseCampo}
            />
            <div className="mt-3"><MensajeError mensaje={error} /></div>
        </ModalBase>
    );
}
