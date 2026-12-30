"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { usePermisos } from "../hooks/usePermisos";
import SidebarProveedor from "../components/SidebarProveedor";
import {
    AvisoAcceso,
    BotonPrimario,
    BotonSecundario,
    MensajeError,
    MensajeExito,
    ModalBase,
    claseCampo,
    claseEtiqueta,
} from "../components/proveedores/UiProveedores";
import { formatearFecha, formatearMoneda, peticionApi } from "../lib/proveedores";

/*
 * ============================================================
 * MIS VENTAS · PORTAL DEL PROVEEDOR EXTERNO
 * ============================================================
 */

type EstadoVenta = "POR_ENVIAR" | "ENVIADO" | "CANCELADO";
type Periodo = "MES" | "TODO";

interface Venta {
    idPedido: number;
    numeroPedido: string;
    fechaPedido: string;
    productos: string;
    piezas: number;
    total: number;
    cliente: string;
    estado: EstadoVenta;
    envio: {
        receptor: string;
        telefono: string | null;
        direccion: string;
        referencias: string | null;
    };
    paqueteria: string | null;
    numeroGuia: string | null;
    fechaEnvio: string | null;
}

interface Resumen {
    totalVendido: number;
    pedidos: number;
    porEnviar: number;
    enviados: number;
    cancelados: number;
}

interface Paqueteria {
    idPaqueteria: number;
    nombre: string;
}

const ESTADO_VENTA: Record<EstadoVenta, { texto: string; clases: string }> = {
    POR_ENVIAR: { texto: "Por enviar", clases: "bg-[#FBF0D4] text-[#8A6100]" },
    ENVIADO: { texto: "Enviado", clases: "bg-[#E3F1E8] text-[#2F7D4F]" },
    CANCELADO: { texto: "Cancelado", clases: "bg-[#FBE4E1] text-[#B03A2E]" },
};

const claseTh = "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#6B705C]";
const claseTd = "px-4 py-3 text-sm text-[#3E4234] align-middle";

export default function MisVentasPage() {
    const { usuario, autenticado, cargando: cargandoSesion } = useAuth();
    const { tienePermiso, cargando: cargandoPermisos } = usePermisos();

    const [periodo, setPeriodo] = useState<Periodo>("MES");
    const [pestana, setPestana] = useState<"" | EstadoVenta>("");
    const [ventas, setVentas] = useState<Venta[]>([]);
    const [resumen, setResumen] = useState<Resumen | null>(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");
    const [aviso, setAviso] = useState("");

    const [ventaEnviar, setVentaEnviar] = useState<Venta | null>(null);
    const [ventaDetalle, setVentaDetalle] = useState<Venta | null>(null);

    const puedeVer = tienePermiso("PORTAL_PROVEEDOR", "SELECT");
    const puedeEnviar = tienePermiso("PORTAL_PROVEEDOR", "UPDATE");

    const obtenerVentas = useCallback(async () => {
        try {
            const [datosResumen, datosVentas] = await Promise.all([
                peticionApi<{ resumen: Resumen }>(`/mi-proveedor/ventas/resumen?periodo=${periodo}`),
                peticionApi<{ ventas: Venta[] }>(`/mi-proveedor/ventas?periodo=${periodo}`),
            ]);
            setError("");
            setResumen(datosResumen.resumen);
            setVentas(datosVentas.ventas);
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setCargando(false);
        }
    }, [periodo]);

    useEffect(() => {
        if (puedeVer) obtenerVentas();
    }, [puedeVer, obtenerVentas]);

    if (cargandoSesion || (autenticado && cargandoPermisos)) {
        return <AvisoAcceso titulo="Cargando..." mensaje="Verificando tu sesión." />;
    }

    if (!autenticado || !usuario) {
        return <AvisoAcceso titulo="No hay una sesión activa" mensaje="Inicia sesión para consultar esta página." />;
    }

    if (!puedeVer) {
        return <AvisoAcceso titulo="Sin acceso" mensaje="No tienes permiso para consultar esta página." />;
    }

    const ventasVisibles = pestana ? ventas.filter((v) => v.estado === pestana) : ventas;

    const pestanas: { valor: "" | EstadoVenta; texto: string; total: number }[] = [
        { valor: "", texto: "Todos", total: ventas.length },
        { valor: "POR_ENVIAR", texto: "Por enviar", total: resumen?.porEnviar ?? 0 },
        { valor: "ENVIADO", texto: "Enviados", total: resumen?.enviados ?? 0 },
        { valor: "CANCELADO", texto: "Cancelados", total: resumen?.cancelados ?? 0 },
    ];

    return (
        <main className="min-h-screen px-4 sm:px-6 pt-32 pb-8 sm:pb-12">
            <div className="flex flex-col md:flex-row gap-8 md:gap-0">
                <SidebarProveedor />

                <div className="flex-1 min-w-0 w-full">
                    <div className="w-full max-w-7xl mx-auto md:pl-8">
                        <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                            <div>
                                <h1 className="text-3xl font-semibold text-[#3E4234]">Mis ventas</h1>
                                <p className="mt-2 text-gray-600">Resumen de tus ventas y pedidos por enviar.</p>
                            </div>

                            <select
                                value={periodo}
                                onChange={(e) => { setCargando(true); setPeriodo(e.target.value as Periodo); }}
                                aria-label="Periodo"
                                className={`${claseCampo} sm:max-w-[180px]`}
                            >
                                <option value="MES">Este mes</option>
                                <option value="TODO">Todo</option>
                            </select>
                        </div>

                        {/* Indicadores */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
                            <Indicador titulo="Total vendido" valor={resumen ? formatearMoneda(resumen.totalVendido) : "—"} detalle={`${resumen?.pedidos ?? 0} pedidos (sin cancelados)`} destacado />
                            <Indicador titulo="Por enviar" valor={String(resumen?.porEnviar ?? "—")} detalle="Pendientes de envío" color="text-[#8A6100]" />
                            <Indicador titulo="Enviados" valor={String(resumen?.enviados ?? "—")} detalle="Entregados o en camino" color="text-[#2F7D4F]" />
                            <Indicador titulo="Cancelados" valor={String(resumen?.cancelados ?? "—")} detalle="No se cobran" color="text-[#B03A2E]" />
                        </div>

                        {aviso && <div className="mb-4"><MensajeExito mensaje={aviso} /></div>}

                        <div className="bg-white rounded-lg shadow-md border border-[#D6D6CF] overflow-hidden">
                            <div className="flex flex-wrap border-b border-[#D6D6CF] bg-[#E7E7E5] px-2" role="tablist">
                                {pestanas.map((p) => (
                                    <button
                                        key={p.valor || "todos"}
                                        type="button"
                                        role="tab"
                                        aria-selected={pestana === p.valor}
                                        onClick={() => setPestana(p.valor)}
                                        className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                                            pestana === p.valor ? "border-[#6B705C] text-[#3E4234]" : "border-transparent text-[#888888] hover:text-[#3E4234]"
                                        }`}
                                    >
                                        {p.texto} ({p.total})
                                    </button>
                                ))}
                            </div>

                            <div className="p-6">
                                {error && <MensajeError mensaje={error} />}
                                {cargando && !error && <p className="text-gray-600">Cargando ventas...</p>}

                                {!cargando && !error && ventasVisibles.length === 0 && (
                                    <p className="text-gray-600">No hay pedidos en este periodo.</p>
                                )}

                                {!cargando && !error && ventasVisibles.length > 0 && (
                                    <div className="overflow-x-auto">
                                        <table className="w-full min-w-[820px]">
                                            <thead className="border-b border-[#D6D6CF]">
                                                <tr>
                                                    <th className={claseTh}>Pedido</th>
                                                    <th className={claseTh}>Producto</th>
                                                    <th className={claseTh}>Cliente</th>
                                                    <th className={claseTh}>Fecha</th>
                                                    <th className={claseTh}>Total</th>
                                                    <th className={claseTh}>Estado</th>
                                                    <th className={claseTh}><span className="sr-only">Acciones</span></th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-[#ECECE8]">
                                                {ventasVisibles.map((v) => (
                                                    <tr key={v.idPedido} className="hover:bg-[#FAFAF8]">
                                                        <td className={`${claseTd} font-semibold`}>{v.numeroPedido}</td>
                                                        <td className={claseTd}>{v.productos}</td>
                                                        <td className={claseTd}>{v.cliente}</td>
                                                        <td className={claseTd}>{formatearFecha(v.fechaPedido)}</td>
                                                        <td className={claseTd}>{formatearMoneda(v.total)}</td>
                                                        <td className={claseTd}>
                                                            <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${ESTADO_VENTA[v.estado].clases}`}>
                                                                {ESTADO_VENTA[v.estado].texto}
                                                            </span>
                                                        </td>
                                                        <td className={`${claseTd} text-right`}>
                                                            {v.estado === "POR_ENVIAR" && puedeEnviar ? (
                                                                <BotonPrimario onClick={() => { setAviso(""); setVentaEnviar(v); }}>Marcar enviado</BotonPrimario>
                                                            ) : (
                                                                <BotonSecundario onClick={() => setVentaDetalle(v)}>Ver</BotonSecundario>
                                                            )}
                                                        </td>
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

            {ventaEnviar && (
                <ModalMarcarEnviado
                    venta={ventaEnviar}
                    onCerrar={() => setVentaEnviar(null)}
                    onHecho={async (mensaje) => {
                        setVentaEnviar(null);
                        setAviso(mensaje);
                        await obtenerVentas();
                    }}
                />
            )}

            {ventaDetalle && <ModalDetalleVenta venta={ventaDetalle} onCerrar={() => setVentaDetalle(null)} />}
        </main>
    );
}

function Indicador({
    titulo,
    valor,
    detalle,
    color = "text-[#3E4234]",
    destacado = false,
}: {
    titulo: string;
    valor: string;
    detalle: string;
    color?: string;
    destacado?: boolean;
}) {
    return (
        <div className={`rounded-lg border border-[#D6D6CF] p-5 ${destacado ? "bg-[#F6F5F2]" : "bg-white"}`}>
            <p className="text-sm text-[#6B705C]">{titulo}</p>
            <p className={`mt-1 text-2xl font-semibold ${color}`}>{valor}</p>
            <p className="mt-1 text-xs text-[#888888]">{detalle}</p>
        </div>
    );
}

function DireccionEnvio({ venta }: { venta: Venta }) {
    return (
        <div className="rounded-md border border-[#ECECE8] bg-[#FAFAF8] px-4 py-3 text-sm text-[#3E4234]">
            <p className="font-medium">{venta.envio.receptor}{venta.envio.telefono && ` · ${venta.envio.telefono}`}</p>
            <p>{venta.envio.direccion}</p>
            {venta.envio.referencias && <p className="text-[#6B705C]">Referencias: {venta.envio.referencias}</p>}
        </div>
    );
}

function ModalMarcarEnviado({
    venta,
    onCerrar,
    onHecho,
}: {
    venta: Venta;
    onCerrar: () => void;
    onHecho: (mensaje: string) => void;
}) {
    const [paqueterias, setPaqueterias] = useState<Paqueteria[]>([]);
    const [idPaqueteria, setIdPaqueteria] = useState("");
    const [numeroGuia, setNumeroGuia] = useState("");
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        peticionApi<{ paqueterias: Paqueteria[] }>("/paqueterias")
            .then((datos) => setPaqueterias(datos.paqueterias))
            .catch((e) => setError((e as Error).message));
    }, []);

    const confirmar = async () => {
        if (!idPaqueteria || !numeroGuia.trim()) {
            setError("Selecciona la paquetería y escribe el número de guía.");
            return;
        }

        try {
            setGuardando(true);
            setError("");
            const datos = await peticionApi(`/mi-proveedor/ventas/${venta.idPedido}/enviado`, {
                method: "PUT",
                json: { idPaqueteria: Number(idPaqueteria), numeroGuia: numeroGuia.trim() },
            });
            onHecho(datos.response || "Envío registrado.");
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setGuardando(false);
        }
    };

    return (
        <ModalBase
            titulo="Marcar enviado"
            subtitulo={`Pedido ${venta.numeroPedido} · ${venta.productos}`}
            onCerrar={onCerrar}
            cerrando={guardando}
            pie={
                <>
                    <BotonSecundario onClick={onCerrar} disabled={guardando}>Cancelar</BotonSecundario>
                    <BotonPrimario onClick={confirmar} disabled={guardando}>{guardando ? "Guardando..." : "Confirmar envío"}</BotonPrimario>
                </>
            }
        >
            <p className={claseEtiqueta}>Enviar a</p>
            <DireccionEnvio venta={venta} />

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label htmlFor="paqueteria" className={claseEtiqueta}>Paquetería *</label>
                    <select id="paqueteria" value={idPaqueteria} onChange={(e) => setIdPaqueteria(e.target.value)} className={claseCampo}>
                        <option value="">Selecciona</option>
                        {paqueterias.map((p) => (
                            <option key={p.idPaqueteria} value={p.idPaqueteria}>{p.nombre}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor="numeroGuia" className={claseEtiqueta}>Número de guía *</label>
                    <input id="numeroGuia" maxLength={100} value={numeroGuia} onChange={(e) => setNumeroGuia(e.target.value)} className={claseCampo} />
                </div>
            </div>

            <p className="mt-3 text-xs text-[#888888]">El cliente verá la paquetería y la guía en su sección de envíos.</p>
            <div className="mt-3"><MensajeError mensaje={error} /></div>
        </ModalBase>
    );
}

function ModalDetalleVenta({ venta, onCerrar }: { venta: Venta; onCerrar: () => void }) {
    return (
        <ModalBase
            titulo={`Pedido ${venta.numeroPedido}`}
            subtitulo={`${formatearFecha(venta.fechaPedido)} · ${ESTADO_VENTA[venta.estado].texto}`}
            onCerrar={onCerrar}
            pie={<BotonSecundario onClick={onCerrar}>Cerrar</BotonSecundario>}
        >
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm text-[#3E4234]">
                <dt className="text-[#6B705C]">Productos</dt><dd>{venta.productos}</dd>
                <dt className="text-[#6B705C]">Total</dt><dd>{formatearMoneda(venta.total)}</dd>
                <dt className="text-[#6B705C]">Cliente</dt><dd>{venta.cliente}</dd>
                {venta.paqueteria && (<><dt className="text-[#6B705C]">Paquetería</dt><dd>{venta.paqueteria}</dd></>)}
                {venta.numeroGuia && (<><dt className="text-[#6B705C]">Guía</dt><dd className="font-mono">{venta.numeroGuia}</dd></>)}
                {venta.fechaEnvio && (<><dt className="text-[#6B705C]">Enviado</dt><dd>{formatearFecha(venta.fechaEnvio)}</dd></>)}
            </dl>
            <p className={`${claseEtiqueta} mt-5`}>Dirección de envío</p>
            <DireccionEnvio venta={venta} />
        </ModalBase>
    );
}
