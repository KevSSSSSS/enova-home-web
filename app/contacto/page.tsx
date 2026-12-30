"use client";
import { Playfair_Display } from "next/font/google";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePageTitle } from "../hooks/usePageTitle";

const playfair = Playfair_Display({
    subsets: ["latin"],
    weight: ["400", "700"],
});


export default function Contactopage() {

    usePageTitle("Contacto");

    const [nombre, setNombre] = useState("");
    const [email, setEmail] = useState("");
    const [telefono, setTelefono] = useState("");
    const [mensaje, setMensaje] = useState("");

    const [enviando, setEnviando] = useState(false);
    const [respuesta, setRespuesta] = useState("");
    const [envioExitoso, setEnvioExitoso] = useState(false);

    const handleEnviarMensaje = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        setEnviando(true);
        setRespuesta("");
        setEnvioExitoso(false);

        try {
            const API_URL = process.env.NEXT_PUBLIC_API_URL;

            if (!API_URL) {
                throw new Error("No se encuentra configurada la dirección del servidor.");
            }

            const response = await fetch(`${API_URL}/contacto`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    nombre,
                    email,
                    telefono,
                    mensaje,
                }),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.response || "No fue posible enviar tu mensaje."
                );
            }

            setEnvioExitoso(true);
            setRespuesta(data.response);
            setNombre("");
            setEmail("");
            setTelefono("");
            setMensaje("");

        } catch (error) {
            console.error("Error al enviar el mensaje:", error);

            setRespuesta(
                error instanceof Error
                    ? error.message
                    : "Ocurrió un error al enviar tu mensaje. Inténtalo nuevamente."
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

            {/* Banner */}
            <section className="relative px-0 bg-[#FFFFFF]">

                {/* Contenedor general */}
                <div className="relative w-full min-h-screen overflow-hidden">

                    {/* Imagen de fondo */}
                    <img src="/Images/ComedorVerde.png" alt="Comedor TiWix"
                        className="absolute inset-0 w-full h-full object-cover brightness-110 contrast-105 saturate-115 sepia-[0.08]" />

                    {/* Tarjetas flotantes */}
                    <div className="relative z-10 flex justify-center px-4 sm:px-6 lg:px-8 pt-[110px] sm:pt-[120px] md:pt-[125px] lg:pt-24 xl:pt-28
                    pb-10 sm:pb-12 lg:pb-20 2xl:min-h-screen 2xl:items-center">

                        <div className="max-w-7xl w-full grid grid-cols-1 lg:grid-cols-2 gap-7 sm:gap-8 lg:gap-8 xl:gap-12">

                            {/* FORMULARIO */}
                            <div className="bg-white rounded-2xl shadow-xl p-5 sm:p-6 md:p-10">

                                <div className="flex items-center gap-4 mb-6">
                                    <img src="/Images/ramita.png" alt="Decoración ramita" className="w-12 h-12 -scale-x-100" />
                                    <div>
                                        <h3 className={`${playfair.className} text-2xl md:text-3xl text-[#3E4234]`}>
                                            Contáctanos
                                        </h3>

                                        <div className="flex items-center gap-2 mt-3">
                                            <hr className="w-16 border-t-2 border-[#6B705C]" />
                                            <span className="w-2 h-2 rounded-full bg-[#6B705C]" />
                                        </div>
                                    </div>
                                </div>

                                <p className="text-[#6B705C] mb-8">
                                    ¿Tienes alguna duda o necesitas asesoría? Completa el
                                    formulario y con gusto nos pondremos en contacto contigo.
                                </p>

                                <form onSubmit={handleEnviarMensaje} className="space-y-5">
                                    <input
                                        type="text"
                                        placeholder="Nombre"
                                        value={nombre}
                                        onChange={(e) => setNombre(e.target.value)}
                                        required
                                        maxLength={100}
                                        className="w-full rounded-md border border-[#D6D6CF] px-4 py-3 outline-none focus:border-[#6B705C]"
                                    />

                                    <input
                                        type="email"
                                        placeholder="Correo electrónico"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                        maxLength={254}
                                        className="w-full rounded-md border border-[#D6D6CF] px-4 py-3 outline-none focus:border-[#6B705C]"
                                    />

                                    <input
                                        type="tel"
                                        placeholder="Teléfono"
                                        value={telefono}
                                        onChange={(e) => setTelefono(e.target.value)}
                                        maxLength={30}
                                        className="w-full rounded-md border border-[#D6D6CF] px-4 py-3 outline-none focus:border-[#6B705C]"
                                    />

                                    <textarea
                                        rows={4}
                                        placeholder="Mensaje..."
                                        value={mensaje}
                                        onChange={(e) => setMensaje(e.target.value)}
                                        required
                                        maxLength={5000}
                                        className="w-full rounded-md border border-[#D6D6CF] px-4 py-3 resize-none outline-none focus:border-[#6B705C]"
                                    />

                                    <button
                                        type="submit"
                                        disabled={enviando}
                                        className="w-full sm:w-auto bg-[#6B705C] hover:bg-[#5C614E] 
                                                    transition text-white uppercase tracking-wider px-8 h-[50px] rounded-md cursor-pointer
                                                    disabled:opacity-60 disabled:cursor-not-allowed"
                                    >
                                        {enviando ? "Enviando..." : "Enviar mensaje"}
                                    </button>


                                    {respuesta && (
                                        <p
                                            role="status"
                                            className={`text-sm mt-3 ${envioExitoso ? "text-green-700" : "text-red-600"
                                                }`}
                                        >
                                            {respuesta}
                                        </p>
                                    )}


                                </form>
                            </div>

                            {/* REDES */}
                            <div className="bg-[#F7F5F2] rounded-2xl shadow-xl p-5 sm:p-6 md:p-10 flex flex-col justify-center">
                                <div className="flex items-center justify-center gap-4 mb-6">
                                    <div className="text-center">
                                        <h3 className={`${playfair.className} text-2xl md:text-3xl text-[#3E4234]`}>
                                            Síguenos
                                        </h3>

                                        <div className="flex items-center justify-center gap-2 mt-3">
                                            <hr className="w-16 border-t-2 border-[#6B705C]" />
                                            <span className="w-2 h-2 rounded-full bg-[#6B705C]" />
                                        </div>
                                    </div>
                                    <img src="/Images/ramita.png" alt="Decoración ramita" className="w-12 h-12" />
                                </div>

                                <p className="text-center text-[#6B705C] mb-10">
                                    Mantente conectado con nosotros y descubre novedades,
                                    inspiración y promociones.
                                </p>

                                <div className="grid grid-cols-2 gap-8">
                                    <a href="https://www.instagram.com/?hl=es" className="flex flex-col items-center group">
                                        <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full bg-[#F7F5F2] 
                                        flex items-center justify-center transition-all duration-300 group-hover:bg-white 
                                        group-hover:shadow-lg group-hover:-translate-y-1">
                                            <img src="/icons/instagram.png" className="w-7 sm:w-8 md:w-10" />
                                        </div>
                                        <span className="mt-3 md:mt-4 uppercase tracking-widest text-[11px] sm:text-xs md:text-sm transition-colors duration-300 group-hover:text-[#6B705C]">
                                            Instagram
                                        </span>
                                    </a>

                                    <a href="https://www.facebook.com/?locale=es_LA" className="flex flex-col items-center group">
                                        <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full bg-[#F7F5F2] 
                                        flex items-center justify-center transition-all duration-300 group-hover:bg-white 
                                        group-hover:shadow-lg group-hover:-translate-y-1">
                                            <img src="/icons/facebook.png" className="w-7 sm:w-8 md:w-10" />
                                        </div>
                                        <span className="mt-3 md:mt-4 uppercase tracking-widest text-[11px] sm:text-xs md:text-sm transition-colors duration-300 group-hover:text-[#6B705C]">
                                            Facebook
                                        </span>
                                    </a>

                                    <a href="https://x.com/?lang=es" className="flex flex-col items-center group">
                                        <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full bg-[#F7F5F2] 
                                        flex items-center justify-center transition-all duration-300 group-hover:bg-white 
                                        group-hover:shadow-lg group-hover:-translate-y-1">
                                            <img src="/icons/x.png" className="w-7 sm:w-8 md:w-10" />
                                        </div>
                                        <span className="mt-3 md:mt-4 uppercase tracking-widest text-[11px] sm:text-xs md:text-sm transition-colors duration-300 group-hover:text-[#6B705C]">
                                            X
                                        </span>
                                    </a>

                                    <a href="https://mx.linkedin.com/" className="flex flex-col items-center group">
                                        <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full bg-[#F7F5F2] 
                                        flex items-center justify-center transition-all duration-300 group-hover:bg-white 
                                        group-hover:shadow-lg group-hover:-translate-y-1">
                                            <img src="/icons/linkedin.png" className="w-7 sm:w-8 md:w-10" />
                                        </div>
                                        <span className="mt-3 md:mt-4 uppercase tracking-widest text-[11px] sm:text-xs md:text-sm transition-colors duration-300 group-hover:text-[#6B705C]">
                                            LinkedIn
                                        </span>
                                    </a>
                                </div>

                                {/* Proveedores */}
                                <div className="mt-10 pt-8 border-t border-[#D6D6CF] text-center">
                                    <p className="text-[#3E4234] font-medium">
                                        ¿Quieres vender tus productos con nosotros?
                                    </p>
                                    <Link
                                        href="/vende-con-nosotros"
                                        className="mt-3 inline-block text-sm uppercase tracking-wider text-[#6B705C] underline underline-offset-4 hover:text-[#3E4234]"
                                    >
                                        Envía tu solicitud
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}