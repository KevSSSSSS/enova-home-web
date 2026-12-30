"use client";

import { ReactNode } from "react";
import { ESTADOS_SOLICITUD, EstadoSolicitud } from "../../lib/proveedores";

/*
 * ============================================================
 * PIEZAS DE INTERFAZ DEL MÓDULO DE PROVEEDORES
 * (mismos estilos que el resto del panel)
 * ============================================================
 */

export const claseCampo =
    "w-full px-4 py-3 text-sm rounded border border-[#D6D6CF] bg-white text-[#3E4234] focus:outline-none focus:ring-2 focus:ring-[#6B705C] disabled:bg-[#F5F5F3]";

export const claseEtiqueta = "block mb-2 text-sm font-medium text-[#3E4234]";

const claseBotonBase =
    "px-5 py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed";

export function BotonPrimario({
    children,
    onClick,
    disabled,
    type = "button",
}: {
    children: ReactNode;
    onClick?: () => void;
    disabled?: boolean;
    type?: "button" | "submit";
}) {
    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled}
            className={`${claseBotonBase} bg-[#6B705C] text-white hover:bg-[#5B604E]`}
        >
            {children}
        </button>
    );
}

export function BotonSecundario({
    children,
    onClick,
    disabled,
    peligro = false,
}: {
    children: ReactNode;
    onClick?: () => void;
    disabled?: boolean;
    peligro?: boolean;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={`${claseBotonBase} border ${
                peligro
                    ? "border-red-300 text-red-700 hover:bg-red-50"
                    : "border-[#D6D6CF] text-[#3E4234] hover:bg-[#F1F1EF]"
            }`}
        >
            {children}
        </button>
    );
}

export function EtiquetaEstado({ estado }: { estado: EstadoSolicitud }) {
    const { texto, clases } = ESTADOS_SOLICITUD[estado];

    return (
        <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${clases}`}>
            {texto}
        </span>
    );
}

export function Etiqueta({ children }: { children: ReactNode }) {
    return (
        <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#EFEDE8] text-[#5E584F]">
            {children}
        </span>
    );
}

export function MensajeError({ mensaje }: { mensaje: string }) {
    if (!mensaje) return null;

    return (
        <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-4 py-3">
            {mensaje}
        </p>
    );
}

export function MensajeExito({ mensaje }: { mensaje: string }) {
    if (!mensaje) return null;

    return (
        <p role="status" className="text-sm text-[#2F7D4F] bg-[#E3F1E8] border border-[#BFDDC9] rounded-md px-4 py-3">
            {mensaje}
        </p>
    );
}

/*
 * Modal con el mismo diseño de los modales del panel.
 */
export function ModalBase({
    titulo,
    subtitulo,
    onCerrar,
    cerrando = false,
    children,
    pie,
    ancho = "max-w-lg",
}: {
    titulo: string;
    subtitulo?: string;
    onCerrar: () => void;
    cerrando?: boolean;
    children: ReactNode;
    pie?: ReactNode;
    ancho?: string;
}) {
    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 px-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-label={titulo}
                className={`w-full ${ancho} max-h-[90vh] flex flex-col bg-white rounded-xl shadow-2xl border border-[#D6D6CF]`}
            >
                <div className="flex items-start justify-between px-6 py-5 bg-[#E7E7E5] border-b border-[#D6D6CF] rounded-t-xl">
                    <div>
                        <h2 className="text-xl font-semibold text-[#3E4234]">{titulo}</h2>
                        {subtitulo && <p className="mt-1 text-sm text-[#6B705C]">{subtitulo}</p>}
                    </div>

                    <button
                        type="button"
                        onClick={onCerrar}
                        disabled={cerrando}
                        aria-label="Cerrar"
                        className="w-9 h-9 flex items-center justify-center rounded-full text-[#3E4234] hover:bg-white transition-colors cursor-pointer disabled:opacity-50"
                    >
                        ✕
                    </button>
                </div>

                <div className="p-6 overflow-y-auto">{children}</div>

                {pie && (
                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 px-6 py-4 border-t border-[#D6D6CF]">
                        {pie}
                    </div>
                )}
            </div>
        </div>
    );
}

/*
 * Mensaje para páginas que requieren sesión o permiso.
 */
export function AvisoAcceso({ titulo, mensaje }: { titulo: string; mensaje: string }) {
    return (
        <main className="min-h-screen flex items-center justify-center px-6">
            <div className="text-center">
                <h1 className="text-2xl font-semibold text-[#3E4234]">{titulo}</h1>
                <p className="mt-2 text-gray-600">{mensaje}</p>
            </div>
        </main>
    );
}
