/*
 * ============================================================
 * ALTA DE PROVEEDORES · TIPOS, ETIQUETAS Y PETICIONES
 * ============================================================
 */

export const API_URL = process.env.NEXT_PUBLIC_API_URL;

export type TipoProveedor = "INTERNO" | "EXTERNO";

export type EstadoSolicitud =
    | "EN_PROCESO"
    | "EN_ESPERA"
    | "ALTA_SOLICITADA"
    | "ACTIVO"
    | "RECHAZADA";

export interface Solicitud {
    idSolicitud: number;
    folio: string;
    tipo: TipoProveedor;
    origen: "WEB" | "MANUAL";
    nombreProveedor: string;
    nombreContacto: string;
    email: string;
    telefono: string | null;
    productosOfrece: string | null;
    comentarios: string | null;
    estado: EstadoSolicitud;
    comentarioAlta: string | null;
    etapasCompletadas: number;
    totalEtapas: number;
    etapaActual: string;
    ultimaEtapaCompletada: string;
    vendorId: string | null;
    fechaRegistro: string;
    fechaActualizacion: string;
}

export interface MovimientoHistorial {
    idHistorial: number;
    accion: string;
    descripcion: string;
    comentario: string | null;
    nombreArchivo: string | null;
    tieneArchivo: boolean;
    usuario: string | null;
    fecha: string;
}

export interface SolicitudDetalle extends Solicitud {
    etapas: string[];
    historial: MovimientoHistorial[];
}

export interface PeticionAlta extends Solicitud {
    solicito: string | null;
    fechaPeticion: string | null;
    fechaAlta: string | null;
}

export interface Proveedor {
    idProveedor: number;
    vendorId: string;
    tipo: TipoProveedor;
    nombre: string;
    nombreContacto: string;
    email: string;
    telefono: string | null;
    fechaAlta: string;
}

export const ETIQUETA_TIPO: Record<TipoProveedor, string> = {
    INTERNO: "Interno",
    EXTERNO: "Externo",
};

export const ESTADOS_SOLICITUD: Record<EstadoSolicitud, { texto: string; clases: string }> = {
    EN_PROCESO: { texto: "En proceso", clases: "bg-[#E8F0F8] text-[#2D5F8B]" },
    EN_ESPERA: { texto: "En espera", clases: "bg-[#FBF0D4] text-[#8A6100]" },
    ALTA_SOLICITADA: { texto: "Alta solicitada", clases: "bg-[#EFE8F7] text-[#6A4A8C]" },
    ACTIVO: { texto: "Activo", clases: "bg-[#E3F1E8] text-[#2F7D4F]" },
    RECHAZADA: { texto: "Rechazada", clases: "bg-[#FBE4E1] text-[#B03A2E]" },
};

export const formatearFecha = (fecha: string | null) =>
    fecha
        ? new Date(fecha).toLocaleDateString("es-MX", {
            day: "2-digit",
            month: "2-digit",
            year: "2-digit",
        })
        : "—";

export const formatearFechaHora = (fecha: string | null) =>
    fecha
        ? new Date(fecha).toLocaleString("es-MX", {
            day: "2-digit",
            month: "2-digit",
            year: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
        })
        : "—";

export const formatearMoneda = (valor: number) =>
    valor.toLocaleString("es-MX", { style: "currency", currency: "MXN" });

/*
 * Petición al backend con la cookie de sesión. Lanza un error
 * con el mensaje del backend si la respuesta no es correcta.
 */
export async function peticionApi<T = Record<string, unknown>>(
    ruta: string,
    opciones: { method?: string; json?: unknown; formData?: FormData } = {}
): Promise<T & { success: boolean; response?: string }> {
    const respuesta = await fetch(`${API_URL}${ruta}`, {
        method: opciones.method || "GET",
        credentials: "include",
        headers: opciones.json !== undefined ? { "Content-Type": "application/json" } : undefined,
        body:
            opciones.formData ??
            (opciones.json !== undefined ? JSON.stringify(opciones.json) : undefined),
    });

    let datos: T & { success: boolean; response?: string };

    try {
        datos = await respuesta.json();
    } catch {
        throw new Error("No fue posible conectar con el servidor.");
    }

    if (!respuesta.ok || !datos.success) {
        throw new Error(datos.response || "Ocurrió un error. Inténtalo nuevamente.");
    }

    return datos;
}
