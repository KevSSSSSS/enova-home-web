
"use client";

import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import SidebarCliente from "../components/SidebarCliente";

type FiltroCompra =
    | "TODAS"
    | "EN_CURSO"
    | "COMPLETADAS"
    | "CANCELADAS";


type DireccionCompra = {
    id_direccion: number;
    nombre_receptor: string;
    telefono: string;
    calle: string;
    numero_exterior: string;
    numero_interior: string | null;
    colonia: string;
    codigo_postal: string;
    municipio: string;
    estado: string;
    pais: string;
    referencias: string | null;
};

type PagoCompra = {
    id_pago: number;
    id_metodo_pago: number;
    metodo_pago: string;
    monto: number;
    estado: string;
    referencia: string | null;
    fecha_pago: string | null;
};

type DetalleCompra = {
    id_detalle: number;
    id_variante: number;
    id_producto: number;
    sku: string;
    nombre_producto: string;
    cantidad: number;
    precio_unitario: number;
    subtotal: number;
    imagen: string | null;
};

type HistorialPedido = {
    estado: string;
    fecha_registro: string;
};

type Compra = {
    id_pedido: number;
    numero_pedido: string;
    estado: string;
    subtotal: number;
    descuento: number;
    costo_envio: number;
    total: number;
    fecha_pedido: string;
    fecha_actualizacion: string;
    historial: HistorialPedido[];
    direccion: DireccionCompra | null;
    pago: PagoCompra | null;
    detalles: DetalleCompra[];
};



const filtros: { etiqueta: string; valor: FiltroCompra }[] = [
    { etiqueta: "Todas", valor: "TODAS" },
    { etiqueta: "En curso", valor: "EN_CURSO" },
    { etiqueta: "Completadas", valor: "COMPLETADAS" },
    { etiqueta: "Canceladas", valor: "CANCELADAS" },
];

function obtenerEstado(estado: Compra["estado"]) {
    switch (estado) {
        case "PENDIENTE":
            return {
                texto: "Pedido pendiente",
                color: "bg-amber-50 text-amber-800"
            };

        case "CONFIRMADO":
            return {
                texto: "Pedido confirmado",
                color: "bg-blue-50 text-blue-800"
            };

        case "PREPARANDO":
            return {
                texto: "En preparación",
                color: "bg-blue-50 text-blue-800"
            };

        case "ENVIADO":
            return {
                texto: "Pedido enviado",
                color: "bg-indigo-50 text-indigo-800"
            };

        case "ENVIO PARCIAL":
            return {
                texto: "Envío parcial",
                color: "bg-indigo-50 text-indigo-800"
            };

        case "ENTREGADO":
            return {
                texto: "Pedido entregado",
                color: "bg-green-50 text-green-800"
            };

        case "CANCELADO":
            return {
                texto: "Pedido cancelado",
                color: "bg-red-50 text-red-800"
            };

        case "CANCELACION PARCIAL":
            return {
                texto: "Cancelación parcial",
                color: "bg-orange-50 text-orange-800"
            };

        case "DEVOLUCION":
            return {
                texto: "Devolución",
                color: "bg-orange-50 text-orange-800"
            };

        case "DEVOLUCION PARCIAL":
            return {
                texto: "Devolución parcial",
                color: "bg-orange-50 text-orange-800"
            };

        case "REEMBOLSO":
            return {
                texto: "Reembolso",
                color: "bg-purple-50 text-purple-800"
            };

        case "REEMBOLSO PARCIAL":
            return {
                texto: "Reembolso parcial",
                color: "bg-purple-50 text-purple-800"
            };

        default:
            return {
                texto: estado,
                color: "bg-gray-100 text-gray-700"
            };
    }
}

function esCompraEnCurso(estado: Compra["estado"]) {
    return [
        "PENDIENTE",
        "CONFIRMADO",
        "PREPARANDO",
        "ENVIADO",
        "ENVIO PARCIAL"
    ].includes(estado);
}

function IconoPaquete() {
    return (
        <svg
            className="w-8 h-8"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
        >
            <path d="m12 3 9 5-9 5-9-5 9-5Z" />
            <path d="m3 8 9 5 9-5" />
            <path d="M3 8v9l9 5 9-5V8" />
            <path d="M12 13v9" />
        </svg>
    );
}

function IconoEstado({ completado = false }: { completado?: boolean }) {
    return completado ? (
        <svg
            className="w-5 h-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
        >
            <circle cx="12" cy="12" r="9" />
            <path d="m8 12 3 3 5-6" />
        </svg>
    ) : (
        <span className="w-3 h-3 rounded-full border-2 border-current inline-block" />
    );
}


function SeguimientoPedido({
    estado,
    historial
}: {
    estado: Compra["estado"];
    historial: HistorialPedido[];
}) {

    const etapas = [
        { texto: "Pedido recibido", estados: ["PENDIENTE"] },
        { texto: "Pedido confirmado", estados: ["CONFIRMADO"] },
        { texto: "En preparación", estados: ["PREPARANDO"] },
        { texto: "Enviado", estados: ["ENVIADO", "ENVIO PARCIAL"] },
        { texto: "Entregado", estados: ["ENTREGADO"] }
    ];

    const indiceActual =
        estado === "PENDIENTE" ? 0 :
            estado === "CONFIRMADO" ? 1 :
                estado === "PREPARANDO" ? 2 :
                    estado === "ENVIADO" || estado === "ENVIO PARCIAL" ? 3 :
                        estado === "ENTREGADO" ? 4 : -1;

    return (
        <div className="mt-5 border-t border-[#E5E5E0] pt-5">

            <h3 className="text-sm font-semibold text-[#3E4234] mb-4">
                Seguimiento del pedido
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">

                {etapas.map((etapa, indice) => {

                    const activa = indiceActual >= indice;

                    const registro = historial?.find((item) =>
                        etapa.estados.includes(item.estado)
                    );

                    return (
                        <div
                            key={etapa.texto}
                            className="flex items-start gap-2"
                        >
                            <div className={activa ? "text-[#6B705C]" : "text-gray-300"}>
                                <IconoEstado
                                    completado={indice < indiceActual}
                                />
                            </div>

                            <div>
                                <p className={`text-xs leading-5 ${activa
                                    ? "text-[#3E4234] font-medium"
                                    : "text-gray-400"
                                    }`}>
                                    {etapa.texto}
                                </p>

                                <p className={`text-[11px] mt-1 ${registro
                                    ? "text-gray-500"
                                    : "text-gray-400"
                                    }`}>
                                    {registro
                                        ? new Date(registro.fecha_registro).toLocaleString("es-MX", {
                                            day: "2-digit",
                                            month: "2-digit",
                                            year: "numeric",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                            hour12: true
                                        })
                                        : "Pendiente"}
                                </p>
                            </div>
                        </div>
                    );
                })}

            </div>
        </div>
    );
}


function obtenerImagenDataURL(imagen: string | null): string | null {
    if (!imagen) return null;

    // Si ya contiene una dirección Base64 completa.
    if (imagen.startsWith("data:image/")) {
        return imagen;
    }

    // Identificar formato JPEG.
    if (imagen.startsWith("/9j/")) {
        return `data:image/jpeg;base64,${imagen}`;
    }

    // Identificar formato PNG.
    if (imagen.startsWith("iVBORw0KGgo")) {
        return `data:image/png;base64,${imagen}`;
    }

    return null;
}

function formatearMoneda(valor: number | string): string {
    return new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency: "MXN",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(valor));
}

export default function ComprasPage() {
    const { usuario, autenticado } = useAuth();

    const [filtro, setFiltro] = useState<FiltroCompra>("TODAS");
    const [compras, setCompras] = useState<Compra[]>([]);
    const [cargando, setCargando] = useState(true);
    const [errorCompras, setErrorCompras] = useState("");
    const [cancelandoId, setCancelandoId] = useState<number | null>(null);
    const [mensajeCancelacion, setMensajeCancelacion] = useState("");
    const [errorCancelacion, setErrorCancelacion] = useState("");
    const [compraSeleccionada, setCompraSeleccionada] =
        useState<Compra | null>(null);

    const [mostrarModalCompra, setMostrarModalCompra] =
        useState(false);

    const [generandoPDF, setGenerandoPDF] =
        useState(false);

    useEffect(() => {

        if (!autenticado || !usuario) {
            setCargando(false);
            return;
        }

        const controller = new AbortController();

        const obtenerMisCompras = async () => {
            try {
                setCargando(true);
                setErrorCompras("");

                const respuesta = await fetch(
                    `${process.env.NEXT_PUBLIC_API_URL}/pedidos/mis-compras`,
                    {
                        method: "GET",
                        credentials: "include",
                        signal: controller.signal
                    }
                );

                const resultado = await respuesta.json();

                if (!respuesta.ok || !resultado.success) {
                    throw new Error(
                        resultado.response || "No se pudieron obtener tus compras."
                    );
                }

                setCompras(resultado.compras || []);

            } catch (error) {

                if (error instanceof Error && error.name === "AbortError") {
                    return;
                }

                console.error("Error al obtener mis compras:", error);

                setErrorCompras(
                    error instanceof Error
                        ? error.message
                        : "Ocurrió un error al consultar tus compras."
                );

            } finally {
                if (!controller.signal.aborted) {
                    setCargando(false);
                }
            }
        };

        obtenerMisCompras();

        return () => controller.abort();

    }, [autenticado, usuario]);

    const cancelarPedido = async (compra: Compra) => {

        const confirmar = window.confirm(
            `¿Estás seguro de cancelar el pedido ${compra.numero_pedido}?`
        );

        if (!confirmar) return;

        try {

            setCancelandoId(compra.id_pedido);
            setMensajeCancelacion("");
            setErrorCancelacion("");

            const respuesta = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/pedidos/${compra.id_pedido}/cancelar`,
                {
                    method: "PATCH",
                    credentials: "include"
                }
            );

            const resultado = await respuesta.json();

            if (!respuesta.ok || !resultado.success) {
                throw new Error(
                    resultado.response || "No se pudo cancelar el pedido."
                );
            }

            // Actualizar el pedido sin recargar la página.
            setCompras((comprasActuales) =>
                comprasActuales.map((pedido) =>
                    pedido.id_pedido === compra.id_pedido
                        ? {
                            ...pedido,
                            estado: "CANCELADO",
                            fecha_actualizacion:
                                resultado.pedido.fecha_actualizacion
                        }
                        : pedido
                )
            );

            setMensajeCancelacion(
                "Tu pedido se canceló correctamente."
            );

        } catch (error) {

            console.error("Error al cancelar el pedido:", error);

            setErrorCancelacion(
                error instanceof Error
                    ? error.message
                    : "Ocurrió un error al cancelar el pedido."
            );

        } finally {

            setCancelandoId(null);

        }
    };

    const abrirResumenCompra = (compra: Compra) => {
        setCompraSeleccionada(compra);
        setMostrarModalCompra(true);
    };

    const cerrarResumenCompra = () => {
        setMostrarModalCompra(false);
        setCompraSeleccionada(null);
    };


    const generarPDFCompra = async () => {
        if (!compraSeleccionada) return;

        setGenerandoPDF(true);

        try {
            const documento = new jsPDF();

            const colorPrincipal: [number, number, number] = [62, 66, 52];
            const colorSecundario: [number, number, number] = [107, 112, 92];

            const compra = compraSeleccionada;
            const direccion = compra.direccion;
            const pago = compra.pago;

            // Encabezado.

            // Cargar el logotipo de eNova Home.
            const respuestaLogo = await fetch("/Images/Logo-eNovaHome-.png");

            if (!respuestaLogo.ok) {
                throw new Error("No se pudo cargar el logotipo de eNova Home.");
            }

            const blobLogo = await respuestaLogo.blob();

            const logoDataURL = await new Promise<string>((resolve, reject) => {
                const lector = new FileReader();

                lector.onload = () => {
                    if (typeof lector.result === "string") {
                        resolve(lector.result);
                    } else {
                        reject(new Error("No fue posible leer el logotipo."));
                    }
                };

                lector.onerror = () => reject(
                    new Error("Error al procesar el logotipo.")
                );

                lector.readAsDataURL(blobLogo);
            });

            // Ajustar el logotipo sin deformarlo.
            const propiedadesLogo = documento.getImageProperties(logoDataURL);

            const escalaLogo = Math.min(
                35 / propiedadesLogo.width,
                14 / propiedadesLogo.height
            );

            const anchoLogo = propiedadesLogo.width * escalaLogo;
            const altoLogo = propiedadesLogo.height * escalaLogo;

            // Logo en la parte superior izquierda.
            documento.addImage(
                logoDataURL,
                "PNG",
                14,
                8,
                anchoLogo,
                altoLogo
            );

            // Título original.
            documento.setTextColor(...colorPrincipal);
            documento.setFont("helvetica", "bold");
            documento.setFontSize(11);
            documento.text("COMPROBANTE DE PEDIDO", 14, 27);

            // Línea divisoria original.
            documento.setDrawColor(...colorSecundario);
            documento.line(14, 32, 196, 32);

            // Información del pedido.
            documento.setFont("helvetica", "bold");
            documento.setFontSize(11);
            documento.text("Información del pedido", 14, 42);

            documento.setFont("helvetica", "normal");
            documento.setFontSize(9);

            documento.text(`Número de pedido: ${compra.numero_pedido}`, 14, 50);
            documento.text(
                `Fecha: ${new Date(compra.fecha_pedido).toLocaleString("es-MX")}`,
                14,
                56
            );
            documento.text(`Estado: ${compra.estado}`, 14, 62);

            // Dirección de entrega.
            documento.setFont("helvetica", "bold");
            documento.setFontSize(11);
            documento.text("Dirección de entrega", 14, 74);

            documento.setFont("helvetica", "normal");
            documento.setFontSize(9);

            const lineasDireccion = direccion
                ? [
                    `Receptor: ${direccion.nombre_receptor}`,
                    `Teléfono: ${direccion.telefono}`,
                    `Calle: ${direccion.calle} #${direccion.numero_exterior}`,
                    direccion.numero_interior
                        ? `Interior: ${direccion.numero_interior}`
                        : "",
                    `Colonia: ${direccion.colonia}`,
                    `Código postal: ${direccion.codigo_postal}`,
                    `Municipio: ${direccion.municipio}`,
                    `Estado: ${direccion.estado}`,
                    `País: ${direccion.pais}`,
                    direccion.referencias
                        ? `Referencias: ${direccion.referencias}`
                        : ""
                ].filter(Boolean)
                : ["Dirección no disponible"];

            let posicionY = 82;

            lineasDireccion.forEach((linea) => {
                const lineas = documento.splitTextToSize(linea, 180);

                documento.text(lineas, 14, posicionY);
                posicionY += lineas.length * 5;
            });

            // Información del pago.
            posicionY += 4;

            documento.setFont("helvetica", "bold");
            documento.setFontSize(11);
            documento.text("Información del pago", 14, posicionY);

            posicionY += 8;

            documento.setFont("helvetica", "normal");
            documento.setFontSize(9);

            documento.text(
                `Método: ${pago?.metodo_pago ?? "No disponible"}`,
                14,
                posicionY
            );

            documento.text(
                `Estado del pago: ${pago?.estado ?? "No disponible"}`,
                14,
                posicionY + 6
            );

            if (pago) {
                documento.text(
                    `Monto: ${formatearMoneda(pago.monto)}`,
                    14,
                    posicionY + 12
                );
            }

            // Tabla de productos.
            autoTable(documento, {
                startY: posicionY + 20,

                head: [[
                    "Imagen",
                    "Producto",
                    "SKU",
                    "Cantidad",
                    "Precio unitario",
                    "Importe"
                ]],

                body: compra.detalles.map((detalle) => [
                    "",
                    detalle.nombre_producto,
                    detalle.sku,
                    String(detalle.cantidad),
                    formatearMoneda(detalle.precio_unitario),
                    formatearMoneda(detalle.subtotal)
                ]),

                theme: "grid",

                headStyles: {
                    fillColor: colorPrincipal,
                    textColor: [255, 255, 255],
                    fontSize: 8
                },

                styles: {
                    fontSize: 8,
                    cellPadding: 3,
                    valign: "middle"
                },

                columnStyles: {
                    0: { cellWidth: 20 },
                    1: { cellWidth: 48 },
                    2: { cellWidth: 30 },
                    3: { cellWidth: 18 },
                    4: { cellWidth: 32 },
                    5: { cellWidth: 30 }
                },

                didParseCell: (datos) => {
                    if (
                        datos.section === "body" &&
                        datos.column.index === 0
                    ) {
                        datos.cell.styles.minCellHeight = 20;
                    }
                },

                didDrawCell: (datos) => {
                    if (
                        datos.section === "body" &&
                        datos.column.index === 0
                    ) {
                        const detalle = compra.detalles[datos.row.index];
                        const imagen = obtenerImagenDataURL(detalle.imagen);

                        if (imagen) {
                            const formato = imagen.startsWith("data:image/jpeg")
                                ? "JPEG"
                                : "PNG";

                            try {
                                documento.addImage(
                                    imagen,
                                    formato,
                                    datos.cell.x + 3,
                                    datos.cell.y + 3,
                                    14,
                                    14
                                );
                            } catch (error) {
                                console.error(
                                    "No fue posible agregar la imagen al PDF:",
                                    error
                                );
                            }
                        }
                    }
                }
            });

            // Resumen financiero.
            const posicionResumen =
                (documento as jsPDF & {
                    lastAutoTable: { finalY: number };
                }).lastAutoTable.finalY + 12;

            if (posicionResumen > 250) {
                documento.addPage();
                posicionY = 25;
            } else {
                posicionY = posicionResumen;
            }

            documento.setFont("helvetica", "normal");
            documento.setFontSize(10);
            documento.setTextColor(...colorPrincipal);

            documento.text(
                `Subtotal: ${formatearMoneda(compra.subtotal)}`,
                140,
                posicionY
            );

            documento.text(
                `Descuento: -${formatearMoneda(compra.descuento)}`,
                140,
                posicionY + 7
            );

            documento.text(
                `Envío: ${formatearMoneda(compra.costo_envio)}`,
                140,
                posicionY + 14
            );

            documento.setFont("helvetica", "bold");
            documento.setFontSize(12);

            documento.text(
                `TOTAL: ${formatearMoneda(compra.total)}`,
                140,
                posicionY + 25
            );

            // Pie de página.
            const paginas = documento.getNumberOfPages();

            for (let pagina = 1; pagina <= paginas; pagina++) {
                documento.setPage(pagina);

                documento.setFont("helvetica", "normal");
                documento.setFontSize(8);
                documento.setTextColor(120, 120, 120);

                documento.text(
                    "Gracias por tu compra. eNova Home.",
                    105,
                    285,
                    { align: "center" }
                );
            }

            documento.save(`${compra.numero_pedido}.pdf`);

        } catch (error) {
            console.error("Error al generar el comprobante PDF:", error);
            window.alert("No fue posible generar el comprobante PDF.");
        } finally {
            setGenerandoPDF(false);
        }
    };


    const comprasFiltradas = compras.filter((compra) => {

        if (filtro === "TODAS") return true;

        if (filtro === "EN_CURSO") {
            return esCompraEnCurso(compra.estado);
        }

        if (filtro === "COMPLETADAS") {
            return compra.estado === "ENTREGADO";
        }

        if (filtro === "CANCELADAS") {
            return [
                "CANCELADO",
                "CANCELACION PARCIAL"
            ].includes(compra.estado);
        }

        return false;
    });

    if (!autenticado || !usuario) {
        return (
            <main className="min-h-screen flex items-center justify-center px-6">
                <div className="text-center">
                    <h1 className="text-2xl font-semibold text-[#3E4234]">
                        No hay una sesión activa
                    </h1>
                    <p className="mt-2 text-gray-600">
                        Inicia sesión para consultar tus compras.
                    </p>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen px-4 sm:px-6 pt-32 pb-8 sm:pb-12">
            <div className="flex flex-col md:flex-row gap-8 md:gap-0">
                <SidebarCliente />

                <div className="flex-1 min-w-0 w-full md:pl-8">
                    <div className="w-full max-w-5xl mx-auto">
                        <div className="mb-8">
                            <h1 className="text-3xl font-semibold text-[#3E4234]">
                                Mis compras
                            </h1>
                            <p className="mt-2 text-gray-600">
                                Consulta tus compras y revisa el estado de tus pedidos.
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-2 mb-6">
                            {filtros.map((opcion) => (
                                <button
                                    key={opcion.valor}
                                    type="button"
                                    onClick={() => setFiltro(opcion.valor)}
                                    className={`px-4 py-2.5 rounded-full text-sm border transition-colors cursor-pointer ${filtro === opcion.valor
                                        ? "bg-[#3E4234] text-white border-[#3E4234]"
                                        : "bg-white text-[#3E4234] border-[#D6D6CF] hover:bg-[#F1F1EF]"
                                        }`}
                                >
                                    {opcion.etiqueta}
                                </button>
                            ))}
                        </div>

                        <div className="space-y-5">
                            {mensajeCancelacion && (
                                <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
                                    {mensajeCancelacion}
                                </div>
                            )}

                            {errorCancelacion && (
                                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                                    {errorCancelacion}
                                </div>
                            )}
                            {comprasFiltradas.map((compra) => {
                                const estado = obtenerEstado(compra.estado);
                                const enCurso = esCompraEnCurso(compra.estado);
                                const puedeCancelar = [
                                    "PENDIENTE",
                                    "CONFIRMADO"
                                ].includes(compra.estado);
                                const registroCancelacion = compra.historial?.find(
                                    (item) => item.estado === "CANCELADO"
                                );

                                return (
                                    <article
                                        key={compra.id_pedido}
                                        className="bg-white rounded-lg shadow-sm border border-[#D6D6CF] overflow-hidden"
                                    >
                                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#F5F5F2] px-5 py-4 border-b border-[#D6D6CF]">
                                            <div>
                                                <p className="text-xs text-gray-500">
                                                    Número de pedido
                                                </p>
                                                <p className="font-semibold text-[#3E4234]">
                                                    {compra.numero_pedido}
                                                </p>
                                            </div>

                                            <span className="text-sm text-gray-600">
                                                {new Date(compra.fecha_pedido).toLocaleDateString("es-MX", {
                                                    day: "numeric",
                                                    month: "long",
                                                    year: "numeric"
                                                })}
                                            </span>

                                            <span className={`inline-flex w-fit rounded-full px-3 py-1.5 text-xs font-medium ${estado.color}`}>
                                                {estado.texto}
                                            </span>
                                        </div>

                                        <div className="p-5">
                                            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                                                <div className="w-16 h-16 shrink-0 rounded-lg bg-[#F1F1EF] flex items-center justify-center text-[#6B705C]">
                                                    <IconoPaquete />
                                                </div>

                                                <div className="flex-1">
                                                    <h2 className="font-semibold text-[#3E4234]">
                                                        {compra.detalles
                                                            .map((detalle) => `${detalle.nombre_producto} (x${detalle.cantidad})`)
                                                            .join(", ")}
                                                    </h2>
                                                    <button
                                                        type="button"
                                                        onClick={() => abrirResumenCompra(compra)}
                                                        className="text-sm text-gray-500 mt-1 hover:text-[#6B705C] hover:underline transition-colors cursor-pointer"
                                                    >
                                                        Resumen de la compra
                                                    </button>
                                                </div>

                                                <div className="sm:text-right">
                                                    <p className="text-xs text-gray-500">
                                                        Total de la compra
                                                    </p>
                                                    <p className="text-xl font-semibold text-[#3E4234] mt-1">
                                                        {formatearMoneda(compra.total)}
                                                    </p>
                                                </div>
                                            </div>

                                            {(enCurso || compra.estado === "ENTREGADO") && (
                                                <SeguimientoPedido
                                                    estado={compra.estado}
                                                    historial={compra.historial}
                                                />
                                            )}

                                            {compra.estado === "ENTREGADO" && (
                                                <div className="mt-5 border-t border-[#E5E5E0] pt-4 flex items-center gap-2 text-sm text-green-800">
                                                    <IconoEstado completado />
                                                    Compra completada
                                                </div>
                                            )}

                                            {compra.estado === "CANCELADO" && (
                                                <div className="mt-5 border-t border-[#E5E5E0] pt-4 flex items-start gap-2 text-sm text-red-700">
                                                    <div className="mt-0.5">
                                                        <IconoEstado />
                                                    </div>

                                                    <div>
                                                        <p>Este pedido fue cancelado.</p>

                                                        <p className="text-xs text-gray-500 mt-1">
                                                            {registroCancelacion
                                                                ? new Date(registroCancelacion.fecha_registro).toLocaleString("es-MX", {
                                                                    day: "2-digit",
                                                                    month: "2-digit",
                                                                    year: "numeric",
                                                                    hour: "2-digit",
                                                                    minute: "2-digit",
                                                                    hour12: true
                                                                })
                                                                : "Fecha de cancelación no disponible"}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                            {puedeCancelar && (
                                                <div className="mt-5 border-t border-[#E5E5E0] pt-4 flex justify-end">

                                                    <button
                                                        type="button"
                                                        onClick={() => cancelarPedido(compra)}
                                                        disabled={cancelandoId === compra.id_pedido}
                                                        className="px-5 py-2.5 rounded-lg border border-red-300 text-red-700 text-sm font-medium hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                                    >
                                                        {cancelandoId === compra.id_pedido
                                                            ? "Cancelando..."
                                                            : "Cancelar pedido"}
                                                    </button>

                                                </div>
                                            )}
                                        </div>
                                    </article>
                                );
                            })}

                            {comprasFiltradas.length === 0 && (
                                <div className="bg-white rounded-lg border border-[#D6D6CF] px-6 py-12 text-center">
                                    <div className="flex justify-center text-[#6B705C] mb-4">
                                        <IconoPaquete />
                                    </div>
                                    <h2 className="text-lg font-semibold text-[#3E4234]">
                                        No hay compras en esta categoría
                                    </h2>
                                    <p className="text-sm text-gray-500 mt-2">
                                        Aquí aparecerán tus compras cuando estén disponibles.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/** Modal Compra **/}
            {mostrarModalCompra && compraSeleccionada && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">

                    <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-xl bg-white shadow-xl">

                        {/* Encabezado */}
                        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#D6D6CF] bg-[#F5F5F2] px-6 py-4">

                            <div>
                                <h2 className="text-xl font-semibold text-[#3E4234]">
                                    Resumen de la compra
                                </h2>

                                <p className="text-sm text-gray-500 mt-1">
                                    Pedido {compraSeleccionada.numero_pedido}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={cerrarResumenCompra}
                                className="text-2xl text-gray-500 hover:text-[#3E4234] cursor-pointer"
                                aria-label="Cerrar resumen"
                            >
                                &times;
                            </button>

                        </div>

                        <div className="p-6 space-y-6">

                            {/* Información del pedido */}
                            <section>
                                <h3 className="font-semibold text-[#3E4234] mb-3">
                                    Información del pedido
                                </h3>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-lg bg-[#F8F8F6] p-4">

                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Número de pedido
                                        </p>
                                        <p className="text-sm font-medium text-[#3E4234] mt-1">
                                            {compraSeleccionada.numero_pedido}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Fecha de compra
                                        </p>
                                        <p className="text-sm font-medium text-[#3E4234] mt-1">
                                            {new Date(compraSeleccionada.fecha_pedido).toLocaleDateString("es-MX", {
                                                day: "numeric",
                                                month: "long",
                                                year: "numeric"
                                            })}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Estado del pedido
                                        </p>
                                        <p className="text-sm font-medium text-[#3E4234] mt-1">
                                            {obtenerEstado(compraSeleccionada.estado).texto}
                                        </p>
                                    </div>

                                </div>
                            </section>

                            {/* Dirección */}
                            <section>
                                <h3 className="font-semibold text-[#3E4234] mb-3">
                                    Dirección de entrega
                                </h3>

                                {compraSeleccionada.direccion ? (
                                    <div className="rounded-lg border border-[#D6D6CF] p-4 text-sm text-gray-600 space-y-1">

                                        <p className="font-medium text-[#3E4234]">
                                            {compraSeleccionada.direccion.nombre_receptor}
                                        </p>

                                        <p>
                                            {compraSeleccionada.direccion.calle} #{compraSeleccionada.direccion.numero_exterior}
                                            {compraSeleccionada.direccion.numero_interior
                                                ? `, Int. ${compraSeleccionada.direccion.numero_interior}`
                                                : ""}
                                        </p>

                                        <p>
                                            {compraSeleccionada.direccion.colonia},
                                            {" "}{compraSeleccionada.direccion.codigo_postal}
                                        </p>

                                        <p>
                                            {compraSeleccionada.direccion.municipio},{" "}
                                            {compraSeleccionada.direccion.estado},{" "}
                                            {compraSeleccionada.direccion.pais}
                                        </p>

                                        <p>
                                            Teléfono: {compraSeleccionada.direccion.telefono}
                                        </p>

                                        {compraSeleccionada.direccion.referencias && (
                                            <p>
                                                Referencias: {compraSeleccionada.direccion.referencias}
                                            </p>
                                        )}

                                    </div>
                                ) : (
                                    <p className="text-sm text-gray-500">
                                        No hay información de dirección disponible.
                                    </p>
                                )}
                            </section>

                            {/* Método de pago */}
                            <section>
                                <h3 className="font-semibold text-[#3E4234] mb-3">
                                    Información de pago
                                </h3>

                                {compraSeleccionada.pago ? (
                                    <div className="rounded-lg border border-[#D6D6CF] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">

                                        <div>
                                            <p className="text-xs text-gray-500">
                                                Método de pago
                                            </p>
                                            <p className="text-sm font-medium text-[#3E4234] mt-1">
                                                {compraSeleccionada.pago.metodo_pago}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-xs text-gray-500">
                                                Estado del pago
                                            </p>
                                            <p className="text-sm font-medium text-[#3E4234] mt-1">
                                                {compraSeleccionada.pago.estado}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-xs text-gray-500">
                                                Monto
                                            </p>
                                            <p className="text-sm font-medium text-[#3E4234] mt-1">
                                                {formatearMoneda(compraSeleccionada.pago.monto)}
                                            </p>
                                        </div>

                                        {compraSeleccionada.pago.referencia && (
                                            <div>
                                                <p className="text-xs text-gray-500">
                                                    Referencia
                                                </p>
                                                <p className="text-sm font-medium text-[#3E4234] mt-1">
                                                    {compraSeleccionada.pago.referencia}
                                                </p>
                                            </div>
                                        )}

                                    </div>
                                ) : (
                                    <p className="text-sm text-gray-500">
                                        No hay información de pago disponible.
                                    </p>
                                )}
                            </section>

                            {/* Productos */}
                            <section>
                                <h3 className="font-semibold text-[#3E4234] mb-3">
                                    Productos de la compra
                                </h3>

                                <div className="space-y-4">

                                    {compraSeleccionada.detalles.map((detalle) => {
                                        const imagen = obtenerImagenDataURL(detalle.imagen);

                                        return (
                                            <div
                                                key={detalle.id_detalle}
                                                className="flex flex-col sm:flex-row sm:items-center gap-4 border-b border-[#E5E5E0] pb-4"
                                            >

                                                <div className="w-20 h-20 shrink-0 rounded-lg bg-[#F5F5F2] flex items-center justify-center overflow-hidden">

                                                    {imagen ? (
                                                        <img
                                                            src={imagen}
                                                            alt={detalle.nombre_producto}
                                                            className="w-full h-full object-contain"
                                                        />
                                                    ) : (
                                                        <IconoPaquete />
                                                    )}

                                                </div>

                                                <div className="flex-1 min-w-0">
                                                    <p className="font-medium text-[#3E4234]">
                                                        {detalle.nombre_producto}
                                                    </p>

                                                    <p className="text-xs text-gray-500 mt-1">
                                                        SKU: {detalle.sku}
                                                    </p>

                                                    <p className="text-sm text-gray-500 mt-1">
                                                        Cantidad: {detalle.cantidad}
                                                    </p>
                                                </div>

                                                <div className="sm:text-right">
                                                    <p className="text-sm text-gray-500">
                                                        Precio unitario
                                                    </p>

                                                    <p className="font-medium text-[#3E4234]">
                                                        {formatearMoneda(detalle.precio_unitario)}
                                                    </p>

                                                    <p className="text-sm font-semibold text-[#3E4234] mt-1">
                                                        Importe: {formatearMoneda(detalle.subtotal)}
                                                    </p>
                                                </div>

                                            </div>
                                        );
                                    })}

                                </div>
                            </section>

                            {/* Resumen financiero */}
                            <section className="border-t border-[#D6D6CF] pt-5">

                                <h3 className="font-semibold text-[#3E4234] mb-4">
                                    Resumen de pago
                                </h3>

                                <div className="space-y-3 max-w-sm ml-auto">

                                    <div className="flex justify-between text-sm text-gray-600">
                                        <span>Subtotal</span>
                                        <span>
                                            {formatearMoneda(compraSeleccionada.subtotal)}
                                        </span>
                                    </div>

                                    <div className="flex justify-between text-sm text-gray-600">
                                        <span>Descuento</span>
                                        <span>
                                            -{formatearMoneda(compraSeleccionada.descuento)}
                                        </span>
                                    </div>

                                    <div className="flex justify-between text-sm text-gray-600">
                                        <span>Costo de envío</span>
                                        <span>
                                            {formatearMoneda(compraSeleccionada.costo_envio)}
                                        </span>
                                    </div>

                                    <div className="flex justify-between border-t border-[#D6D6CF] pt-3 text-lg font-semibold text-[#3E4234]">
                                        <span>Total</span>
                                        <span>
                                            {/*
                                            ${Number(compraSeleccionada.total).toLocaleString("es-MX", {
                                                minimumFractionDigits: 2
                                            })}*/}
                                            {formatearMoneda(compraSeleccionada.total)}
                                        </span>
                                    </div>

                                </div>
                            </section>

                        </div>


                        {/* Pie del modal */}
                        <div className="sticky bottom-0 flex flex-col sm:flex-row justify-end gap-3 border-t border-[#D6D6CF] bg-white px-6 py-4">

                            <button
                                type="button"
                                onClick={generarPDFCompra}
                                disabled={generandoPDF}
                                className="px-6 py-2.5 rounded-lg bg-[#6B705C] text-white text-sm font-medium hover:bg-[#3E4234] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {generandoPDF
                                    ? "Generando comprobante..."
                                    : "Descargar comprobante PDF"}
                            </button>

                            <button
                                type="button"
                                onClick={cerrarResumenCompra}
                                className="px-6 py-2.5 rounded-lg bg-[#3E4234] text-white text-sm font-medium hover:bg-[#525844] transition-colors cursor-pointer"
                            >
                                Cerrar
                            </button>

                        </div>


                    </div>
                </div>
            )}

        </main>
    );
}
