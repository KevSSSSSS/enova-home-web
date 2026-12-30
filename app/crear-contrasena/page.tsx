"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

/*
 * ============================================================
 * CREAR CONTRASEÑA (enlace enviado al proveedor externo)
 * ============================================================
 */

function FormularioCrearContrasena() {
    const token = useSearchParams().get("token") || "";

    const [contrasena, setContrasena] = useState("");
    const [confirmacion, setConfirmacion] = useState("");
    const [mostrar, setMostrar] = useState(false);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");
    const [lista, setLista] = useState(false);

    const enlaceValido = /^[a-f0-9]{64}$/i.test(token);

    const enviar = async (evento: FormEvent) => {
        evento.preventDefault();

        if (contrasena.length < 8) {
            setError("La contraseña debe tener al menos 8 caracteres.");
            return;
        }

        if (contrasena !== confirmacion) {
            setError("Las contraseñas no coinciden.");
            return;
        }

        try {
            setGuardando(true);
            setError("");

            const respuesta = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/proveedores/crear-contrasena`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token, contrasena }),
            });

            const datos = await respuesta.json();

            if (!respuesta.ok || !datos.success) {
                setError(datos.response || "No fue posible crear la contraseña.");
                return;
            }

            setLista(true);
        } catch {
            setError("No fue posible conectar con el servidor. Inténtalo nuevamente.");
        } finally {
            setGuardando(false);
        }
    };

    if (!enlaceValido) {
        return (
            <div className="bg-[#E7E7E5] rounded-lg p-8 shadow-sm text-center">
                <p className="text-[#3E4234]">El enlace no es válido o está incompleto.</p>
                <p className="mt-2 text-sm text-[#6B705C]">Abre el enlace completo que recibiste por correo.</p>
            </div>
        );
    }

    if (lista) {
        return (
            <div className="bg-[#E7E7E5] rounded-lg p-8 shadow-sm text-center">
                <p className="text-[#3E4234] font-medium">Tu contraseña quedó lista.</p>
                <p className="mt-2 text-sm text-[#6B705C]">Ya puedes iniciar sesión para administrar tus productos y ventas.</p>
                <Link
                    href="/login"
                    className="mt-6 inline-flex items-center justify-center w-full h-[52px] bg-[#3E4234] text-white rounded uppercase tracking-wide hover:bg-[#6B705C] transition"
                >
                    Iniciar sesión
                </Link>
            </div>
        );
    }

    const claseInput = "w-full px-4 py-3 border border-[#D6D6CF] rounded-md bg-white text-[#3E4234] outline-none focus:border-[#6B705C]";

    return (
        <form onSubmit={enviar} className="bg-[#E7E7E5] rounded-lg p-8 shadow-sm">
            <div className="mb-5">
                <label htmlFor="contrasena" className="block mb-2 text-sm font-medium text-[#3E4234]">Nueva contraseña</label>
                <input
                    id="contrasena"
                    type={mostrar ? "text" : "password"}
                    autoComplete="new-password"
                    value={contrasena}
                    onChange={(e) => setContrasena(e.target.value)}
                    minLength={8}
                    maxLength={72}
                    required
                    disabled={guardando}
                    className={claseInput}
                />
                <p className="mt-1 text-xs text-[#6B705C]">Mínimo 8 caracteres.</p>
            </div>

            <div className="mb-5">
                <label htmlFor="confirmacion" className="block mb-2 text-sm font-medium text-[#3E4234]">Confirmar contraseña</label>
                <input
                    id="confirmacion"
                    type={mostrar ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmacion}
                    onChange={(e) => setConfirmacion(e.target.value)}
                    maxLength={72}
                    required
                    disabled={guardando}
                    className={claseInput}
                />
            </div>

            <label className="mb-5 flex items-center gap-2 text-sm text-[#3E4234] cursor-pointer">
                <input type="checkbox" checked={mostrar} onChange={(e) => setMostrar(e.target.checked)} className="accent-[#6B705C]" />
                Mostrar contraseña
            </label>

            {error && (
                <div role="alert" className="mb-5 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            <button
                type="submit"
                disabled={guardando}
                className="w-full h-[52px] bg-[#3E4234] text-white rounded uppercase tracking-wide hover:bg-[#6B705C] transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
                {guardando ? "Guardando..." : "Crear contraseña"}
            </button>
        </form>
    );
}

export default function CrearContrasenaPage() {
    return (
        <main className="min-h-screen bg-[#FFFFFF] flex items-center justify-center px-6 py-12">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-[var(--font-playfair)] text-[#3E4234]">Crea tu contraseña</h1>
                    <p className="mt-3 text-[#6B705C]">Con ella entrarás a tu portal de proveedor.</p>
                </div>

                <Suspense fallback={<div className="bg-[#E7E7E5] rounded-lg p-8 shadow-sm text-center text-[#6B705C]">Cargando...</div>}>
                    <FormularioCrearContrasena />
                </Suspense>
            </div>
        </main>
    );
}
