"use client";

import { ReactNode, useState } from "react";
import { useRouter, usePathname } from "next/navigation";

/*
 * ============================================================
 * SIDEBAR DEL PROVEEDOR EXTERNO
 * Mismo diseño que SidebarAdministrador.
 * ============================================================
 */

const opciones: { ruta: string; texto: string; icono: ReactNode }[] = [
    {
        ruta: "/mis-productos",
        texto: "Mis productos",
        icono: (
            <>
                <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
                <path d="M12 12l8-4.5" />
                <path d="M12 12v9" />
                <path d="M12 12L4 7.5" />
            </>
        ),
    },
    {
        ruta: "/mis-ventas",
        texto: "Mis ventas",
        icono: (
            <>
                <path d="M3 7h11v9H3z" />
                <path d="M14 10h4l3 3v3h-7" />
                <circle cx="7" cy="18" r="1.8" />
                <circle cx="17" cy="18" r="1.8" />
            </>
        ),
    },
    {
        ruta: "/perfil",
        texto: "Mi perfil",
        icono: (
            <>
                <circle cx="12" cy="8" r="3.5" />
                <path d="M5 20c.8-3.5 3.2-5.5 7-5.5s6.2 2 7 5.5" />
            </>
        ),
    },
];

function IconoMenu() {
    return (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 7h16" />
            <path d="M4 12h16" />
            <path d="M4 17h16" />
        </svg>
    );
}

export default function SidebarProveedor() {
    const router = useRouter();
    const pathname = usePathname();

    const [sidebarAbierto, setSidebarAbierto] = useState(false);

    return (
        <>
            {/* Botón sidebar — móvil */}
            <button
                type="button"
                onClick={() => setSidebarAbierto(true)}
                className="fixed top-[168px] left-4 z-40 flex items-center justify-center w-10 h-10 bg-white border border-[#D6D6CF] rounded-md shadow-sm text-[#3E4234] md:hidden"
                aria-label="Abrir menú"
            >
                <IconoMenu />
            </button>

            {/* Overlay — móvil */}
            {sidebarAbierto && (
                <button
                    type="button"
                    onClick={() => setSidebarAbierto(false)}
                    className="fixed top-[152px] bottom-0 left-0 right-0 z-40 bg-black/20 md:hidden"
                    aria-label="Cerrar menú"
                />
            )}

            <aside
                className={`fixed top-[152px] left-0 z-50 h-[calc(100vh-152px)] w-[240px] shrink-0 bg-white border border-[#D6D6CF] overflow-y-auto transition-transform duration-300 ease-in-out md:sticky md:top-[128px] md:h-[calc(100vh-128px)] md:z-0 md:translate-x-0 ${
                    sidebarAbierto ? "translate-x-0" : "-translate-x-full"
                }`}
            >
                <div className="flex items-center gap-4 h-[70px] px-5 border-b border-[#E5E5E5]">
                    <button
                        type="button"
                        onClick={() => setSidebarAbierto(false)}
                        className="text-[#666666] hover:text-[#3E4234] transition-colors"
                        aria-label="Cerrar menú"
                    >
                        <IconoMenu />
                    </button>

                    <span className="text-[15px] font-semibold text-[#222222]">Mi tienda</span>
                </div>

                <nav className="py-4">
                    {opciones.map((opcion) => (
                        <button
                            key={opcion.ruta}
                            type="button"
                            onClick={() => router.push(opcion.ruta)}
                            className={`w-full flex items-center gap-4 px-5 py-3.5 text-left cursor-pointer transition-colors ${
                                pathname === opcion.ruta
                                    ? "text-[#6B705C] bg-[#F1F1EF] font-medium"
                                    : "text-[#666666] hover:bg-[#F5F5F5]"
                            }`}
                        >
                            <svg className="w-6 h-6 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                                {opcion.icono}
                            </svg>

                            <span className="text-[13px]">{opcion.texto}</span>
                        </button>
                    ))}
                </nav>
            </aside>
        </>
    );
}
