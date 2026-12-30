"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { usePermisos } from "../hooks/usePermisos";
import SidebarProveedor from "../components/SidebarProveedor";
import ModalRegistrarProducto from "../components/ModalRegistrarProducto";
import ModalActualizarProducto from "../components/ModalActualizarProducto";
import {
    AvisoAcceso,
    BotonPrimario,
    BotonSecundario,
    MensajeError,
    MensajeExito,
} from "../components/proveedores/UiProveedores";
import { API_URL, formatearMoneda, peticionApi } from "../lib/proveedores";

/*
 * ============================================================
 * MIS PRODUCTOS · PORTAL DEL PROVEEDOR EXTERNO
 * Usa el mismo formulario de productos de administración.
 * ============================================================
 */

interface VarianteProducto {
    idVariante: number;
    sku: string;
    precioNormal: number | string;
    precioOferta: number | string | null;
    stock: number;
    stockMinimo: number;
    activo: boolean;
}

interface ProductoProveedor {
    id_producto: number;
    id_subcategoria: number;
    nombre: string;
    marca: string | null;
    descripcion_corta: string | null;
    descripcion: string | null;
    destacado: boolean;
    activo: boolean;
    publicado: boolean;
    subcategoria: { nombre: string; categoria: { nombre: string } } | null;
    imagenes: { idImagen: number }[];
    variantes: VarianteProducto[];
    especificaciones: { idEspecificacion: number; nombre: string; valor: string; orden: number }[];
}

const claseTh = "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#6B705C]";
const claseTd = "px-4 py-3 text-sm text-[#3E4234] align-middle";

const rangoPrecio = (variantes: VarianteProducto[]) => {
    const precios = variantes
        .filter((v) => v.activo !== false)
        .map((v) => Number(v.precioOferta || v.precioNormal))
        .filter((p) => !Number.isNaN(p));

    if (precios.length === 0) return "—";

    const minimo = Math.min(...precios);
    const maximo = Math.max(...precios);

    return minimo === maximo ? formatearMoneda(minimo) : `${formatearMoneda(minimo)} – ${formatearMoneda(maximo)}`;
};

export default function MisProductosPage() {
    const { usuario, autenticado, cargando: cargandoSesion } = useAuth();
    const { tienePermiso, cargando: cargandoPermisos } = usePermisos();

    const [productos, setProductos] = useState<ProductoProveedor[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");
    const [aviso, setAviso] = useState("");
    const [cambiando, setCambiando] = useState<number | null>(null);

    const [modalNuevo, setModalNuevo] = useState(false);
    const [productoEditar, setProductoEditar] = useState<ProductoProveedor | null>(null);

    const puedeVer = tienePermiso("PORTAL_PROVEEDOR", "SELECT");
    const puedeAdministrar = tienePermiso("PORTAL_PROVEEDOR", "UPDATE");

    const obtenerProductos = useCallback(async () => {
        try {
            const datos = await peticionApi<{ productos: ProductoProveedor[] }>("/mi-proveedor/productos");
            setError("");
            setProductos(datos.productos);
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        if (puedeVer) obtenerProductos();
    }, [puedeVer, obtenerProductos]);

    if (cargandoSesion || (autenticado && cargandoPermisos)) {
        return <AvisoAcceso titulo="Cargando..." mensaje="Verificando tu sesión." />;
    }

    if (!autenticado || !usuario) {
        return <AvisoAcceso titulo="No hay una sesión activa" mensaje="Inicia sesión para consultar esta página." />;
    }

    if (!puedeVer) {
        return <AvisoAcceso titulo="Sin acceso" mensaje="No tienes permiso para consultar esta página." />;
    }

    const cambiarPublicado = async (producto: ProductoProveedor) => {
        try {
            setCambiando(producto.id_producto);
            setAviso("");
            setError("");
            const datos = await peticionApi(`/mi-proveedor/productos/${producto.id_producto}/publicado`, {
                method: "PUT",
                json: { publicado: !producto.publicado },
            });
            setAviso(datos.response || "Producto actualizado.");
            await obtenerProductos();
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setCambiando(null);
        }
    };

    return (
        <main className="min-h-screen px-4 sm:px-6 pt-32 pb-8 sm:pb-12">
            <div className="flex flex-col md:flex-row gap-8 md:gap-0">
                <SidebarProveedor />

                <div className="flex-1 min-w-0 w-full">
                    <div className="w-full max-w-7xl mx-auto md:pl-8">
                        <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                            <div>
                                <h1 className="text-3xl font-semibold text-[#3E4234]">Mis productos</h1>
                                <p className="mt-2 text-gray-600">Productos que vendes en la tienda.</p>
                            </div>

                            {puedeAdministrar && (
                                <BotonPrimario onClick={() => { setAviso(""); setModalNuevo(true); }}>+ Agregar producto</BotonPrimario>
                            )}
                        </div>

                        {aviso && <div className="mb-4"><MensajeExito mensaje={aviso} /></div>}

                        <div className="bg-white rounded-lg shadow-md border border-[#D6D6CF] overflow-hidden">
                            <div className="bg-[#E7E7E5] px-6 py-5 border-b border-[#D6D6CF]">
                                <h2 className="text-xl font-semibold text-[#3E4234]">Lista de productos ({productos.length})</h2>
                            </div>

                            <div className="p-6">
                                {error && <div className="mb-4"><MensajeError mensaje={error} /></div>}
                                {cargando && <p className="text-gray-600">Cargando productos...</p>}

                                {!cargando && productos.length === 0 && !error && (
                                    <p className="text-gray-600">Aún no tienes productos. Agrega el primero.</p>
                                )}

                                {!cargando && productos.length > 0 && (
                                    <div className="overflow-x-auto">
                                        <table className="w-full min-w-[760px]">
                                            <thead className="border-b border-[#D6D6CF]">
                                                <tr>
                                                    <th className={claseTh}>Producto</th>
                                                    <th className={claseTh}>Categoría</th>
                                                    <th className={claseTh}>Precio</th>
                                                    <th className={claseTh}>Existencias</th>
                                                    <th className={claseTh}>Estado</th>
                                                    <th className={claseTh}><span className="sr-only">Acciones</span></th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-[#ECECE8]">
                                                {productos.map((p) => {
                                                    const existencias = p.variantes.reduce((suma, v) => suma + Number(v.stock || 0), 0);
                                                    const imagen = p.imagenes[0];

                                                    return (
                                                        <tr key={p.id_producto} className="hover:bg-[#FAFAF8]">
                                                            <td className={claseTd}>
                                                                <div className="flex items-center gap-3">
                                                                    {imagen ? (
                                                                        // eslint-disable-next-line @next/next/no-img-element
                                                                        <img
                                                                            src={`${API_URL}/imagenes-productos/${imagen.idImagen}`}
                                                                            alt=""
                                                                            className="w-12 h-12 rounded object-cover border border-[#ECECE8]"
                                                                        />
                                                                    ) : (
                                                                        <span className="w-12 h-12 rounded bg-[#F1F1EF] border border-[#ECECE8]" aria-hidden="true" />
                                                                    )}
                                                                    <span className="font-medium">{p.nombre}</span>
                                                                </div>
                                                            </td>
                                                            <td className={claseTd}>
                                                                {p.subcategoria ? `${p.subcategoria.categoria.nombre} · ${p.subcategoria.nombre}` : "—"}
                                                            </td>
                                                            <td className={claseTd}>{rangoPrecio(p.variantes)}</td>
                                                            <td className={claseTd}>{existencias}</td>
                                                            <td className={claseTd}>
                                                                <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${p.publicado ? "bg-[#E3F1E8] text-[#2F7D4F]" : "bg-[#EFEDE8] text-[#5E584F]"}`}>
                                                                    {p.publicado ? "Publicado" : "Pausado"}
                                                                </span>
                                                            </td>
                                                            <td className={`${claseTd} text-right whitespace-nowrap`}>
                                                                {puedeAdministrar && (
                                                                    <div className="inline-flex gap-2">
                                                                        <BotonSecundario onClick={() => { setAviso(""); setProductoEditar(p); }}>Editar</BotonSecundario>
                                                                        <BotonSecundario onClick={() => cambiarPublicado(p)} disabled={cambiando === p.id_producto}>
                                                                            {p.publicado ? "Pausar" : "Activar"}
                                                                        </BotonSecundario>
                                                                    </div>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <ModalRegistrarProducto
                abierto={modalNuevo}
                modoPortal
                onCerrar={() => setModalNuevo(false)}
                onRegistrado={() => {
                    setModalNuevo(false);
                    setAviso("Producto registrado.");
                    obtenerProductos();
                }}
            />

            {productoEditar && (
                <ModalActualizarProducto
                    abierto={productoEditar !== null}
                    modoPortal
                    producto={productoEditar as unknown as Parameters<typeof ModalActualizarProducto>[0]["producto"]}
                    onCerrar={() => setProductoEditar(null)}
                    onActualizado={() => {
                        setProductoEditar(null);
                        setAviso("Producto actualizado.");
                        obtenerProductos();
                    }}
                />
            )}
        </main>
    );
}
