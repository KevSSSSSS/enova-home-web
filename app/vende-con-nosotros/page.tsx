"use client";
import { Playfair_Display } from "next/font/google";
import { useEffect, useState } from "react";
import { usePageTitle } from "../hooks/usePageTitle";

/*
 * ============================================================
 * VENDE CON NOSOTROS
 * Mismo diseño que Contacto, con textos para proveedores.
 * La solicitud llega a Proveedores como proveedor externo.
 * ============================================================
 */

const playfair = Playfair_Display({
    subsets: ["latin"],
    weight: ["400", "700"],
});

const pasos = [
    { titulo: "Envía tu solicitud", texto: "Llena el formulario con los datos de tu empresa." },
    { titulo: "Te contactamos", texto: "Nuestro equipo revisa tu información y te pide lo necesario." },
    { titulo: "Firma de contrato", texto: "Acordamos las condiciones para vender en la tienda." },
    { titulo: "Empieza a vender", texto: "Te damos acceso para publicar tus productos." },
];

const formularioVacio = {
    nombreProveedor: "",
    nombreContacto: "",
    email: "",
    telefono: "",
    productosOfrece: "",
    comentarios: "",
};

const claseCampo = "w-full rounded-md border border-[#D6D6CF] px-4 py-3 outline-none focus:border-[#6B705C]";

export default function VendeConNosotrosPage() {

    usePageTitle("Vende con nosotros");

    const [formulario, setFormulario] = useState(formularioVacio);
    const [enviando, setEnviando] = useState(false);
    const [respuesta, setRespuesta] = useState("");
    const [envioExitoso, setEnvioExitoso] = useState(false);

    const cambiar = (campo: keyof typeof formularioVacio) =>
        (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
            setFormulario((actual) => ({ ...actual, [campo]: e.target.value }));

    const enviarSolicitud = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        setEnviando(true);
        setRespuesta("");
        setEnvioExitoso(false);

        try {
            const API_URL = process.env.NEXT_PUBLIC_API_URL;

            if (!API_URL) {
                throw new Error("No se encuentra configurada la dirección del servidor.");
            }

            const response = await fetch(`${API_URL}/solicitudes-proveedor/web`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formulario),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.response || "No fue posible enviar tu solicitud.");
            }

            setEnvioExitoso(true);
            setRespuesta(`¡Gracias! Recibimos tu solicitud (folio ${data.folio}). Te contactaremos pronto.`);
            setFormulario(formularioVacio);

        } catch (error) {
            console.error("Error al enviar la solicitud:", error);

            setRespuesta(
                error instanceof Error
                    ? error.message
                    : "Ocurrió un error al enviar tu solicitud. Inténtalo nuevamente."
            );

        } finally {
            setEnviando(false);
        }
    };

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    return (
        <div className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#3E4234]">

            <section className="relative px-0 bg-[#FFFFFF]">

                <div className="relative w-full min-h-screen overflow-hidden">

                    {/* Imagen de fondo */}
                    <img src="/Images/ComedorVerde.png" alt=""
                        className="absolute inset-0 w-full h-full object-cover brightness-110 contrast-105 saturate-115 sepia-[0.08]" />

                    <div className="relative z-10 flex justify-center px-4 sm:px-6 lg:px-8 pt-[110px] sm:pt-[120px] md:pt-[125px] lg:pt-24 xl:pt-28
                    pb-10 sm:pb-12 lg:pb-20 2xl:min-h-screen 2xl:items-center">

                        <div className="max-w-7xl w-full grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-7 sm:gap-8 lg:gap-8 xl:gap-12">

                            {/* FORMULARIO */}
                            <div className="bg-white rounded-2xl shadow-xl p-5 sm:p-6 md:p-10">

                                <div className="flex items-center gap-4 mb-6">
                                    <img src="/Images/ramita.png" alt="" className="w-12 h-12 -scale-x-100" />
                                    <div>
                                        <h1 className={`${playfair.className} text-2xl md:text-3xl text-[#3E4234]`}>
                                            Vende con nosotros
                                        </h1>

                                        <div className="flex items-center gap-2 mt-3">
                                            <hr className="w-16 border-t-2 border-[#6B705C]" />
                                            <span className="w-2 h-2 rounded-full bg-[#6B705C]" />
                                        </div>
                                    </div>
                                </div>

                                <p className="text-[#6B705C] mb-8">
                                    ¿Tienes una marca o fabricas productos para el hogar? Envíanos tu
                                    solicitud y nuestro equipo comercial se pondrá en contacto contigo
                                    para iniciar tu registro como proveedor.
                                </p>

                                <form onSubmit={enviarSolicitud} className="space-y-5">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                        <input type="text" placeholder="Nombre de la empresa" aria-label="Nombre de la empresa"
                                            value={formulario.nombreProveedor} onChange={cambiar("nombreProveedor")}
                                            required maxLength={150} className={claseCampo} />

                                        <input type="text" placeholder="Nombre del contacto" aria-label="Nombre del contacto"
                                            value={formulario.nombreContacto} onChange={cambiar("nombreContacto")}
                                            required maxLength={150} className={claseCampo} />
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                        <input type="email" placeholder="Correo electrónico" aria-label="Correo electrónico"
                                            value={formulario.email} onChange={cambiar("email")}
                                            required maxLength={150} className={claseCampo} />

                                        <input type="tel" placeholder="Teléfono" aria-label="Teléfono"
                                            value={formulario.telefono} onChange={cambiar("telefono")}
                                            required maxLength={30} className={claseCampo} />
                                    </div>

                                    <input type="text" placeholder="¿Qué productos vendes?" aria-label="¿Qué productos vendes?"
                                        value={formulario.productosOfrece} onChange={cambiar("productosOfrece")}
                                        required maxLength={255} className={claseCampo} />

                                    <textarea rows={4} placeholder="Cuéntanos sobre tu negocio..." aria-label="Cuéntanos sobre tu negocio"
                                        value={formulario.comentarios} onChange={cambiar("comentarios")}
                                        maxLength={5000} className={`${claseCampo} resize-none`} />

                                    <button
                                        type="submit"
                                        disabled={enviando}
                                        className="w-full sm:w-auto bg-[#6B705C] hover:bg-[#5C614E]
                                                    transition text-white uppercase tracking-wider px-8 h-[50px] rounded-md cursor-pointer
                                                    disabled:opacity-60 disabled:cursor-not-allowed"
                                    >
                                        {enviando ? "Enviando..." : "Enviar solicitud"}
                                    </button>

                                    {respuesta && (
                                        <p role="status" className={`text-sm mt-3 ${envioExitoso ? "text-green-700" : "text-red-600"}`}>
                                            {respuesta}
                                        </p>
                                    )}
                                </form>
                            </div>

                            {/* CÓMO FUNCIONA */}
                            <div className="bg-[#F7F5F2] rounded-2xl shadow-xl p-5 sm:p-6 md:p-10 flex flex-col justify-center">
                                <div className="flex items-center justify-center gap-4 mb-6">
                                    <div className="text-center">
                                        <h2 className={`${playfair.className} text-2xl md:text-3xl text-[#3E4234]`}>
                                            ¿Cómo funciona?
                                        </h2>

                                        <div className="flex items-center justify-center gap-2 mt-3">
                                            <hr className="w-16 border-t-2 border-[#6B705C]" />
                                            <span className="w-2 h-2 rounded-full bg-[#6B705C]" />
                                        </div>
                                    </div>
                                    <img src="/Images/ramita.png" alt="" className="w-12 h-12" />
                                </div>

                                <p className="text-center text-[#6B705C] mb-10">
                                    Vender con nosotros es muy sencillo.
                                </p>

                                <ol className="space-y-6">
                                    {pasos.map((paso, indice) => (
                                        <li key={paso.titulo} className="flex gap-4 items-start">
                                            <span className="flex-none w-10 h-10 rounded-full bg-white border-2 border-[#6B705C] text-[#3E4234] flex items-center justify-center font-semibold">
                                                {indice + 1}
                                            </span>
                                            <div>
                                                <p className="font-semibold text-[#3E4234]">{paso.titulo}</p>
                                                <p className="text-sm text-[#6B705C] mt-1">{paso.texto}</p>
                                            </div>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
