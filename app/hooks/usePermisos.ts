"use client";

import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

export interface Permiso {
    idPermiso: number;
    nombrePermiso: string;
    modulo: string;
    accion: string | null;
}

/*
 * Permisos del usuario con sesión.
 *
 * Se usan para mostrar u ocultar opciones (menú, botones).
 * No dependen del nombre del rol: los roles y sus permisos se
 * administran desde Roles y Permisos. El backend vuelve a
 * validar cada petición.
 */
export function usePermisos() {
    const { usuario } = useAuth();
    const idUsuario = usuario?.idUsuario ?? null;

    // Permisos obtenidos y el usuario al que pertenecen.
    const [resultado, setResultado] = useState<{ idUsuario: number; permisos: Permiso[] } | null>(null);

    useEffect(() => {
        if (!idUsuario) return;

        let cancelado = false;

        fetch(`${process.env.NEXT_PUBLIC_API_URL}/usuarios/${idUsuario}/permisos`, {
            credentials: "include",
        })
            .then(async (respuesta) => {
                const datos = await respuesta.json();
                return respuesta.ok && datos.success ? (datos.permisos as Permiso[]) : [];
            })
            .catch((error) => {
                console.error("Error al obtener los permisos:", error);
                return [] as Permiso[];
            })
            .then((permisos) => {
                if (!cancelado) setResultado({ idUsuario, permisos });
            });

        return () => {
            cancelado = true;
        };
    }, [idUsuario]);

    const permisos = idUsuario && resultado?.idUsuario === idUsuario ? resultado.permisos : [];
    const cargando = Boolean(idUsuario) && resultado?.idUsuario !== idUsuario;

    const tienePermiso = (modulo: string, accion?: string) =>
        permisos.some(
            (permiso) =>
                permiso.modulo === modulo &&
                (!accion || permiso.accion === accion)
        );

    return { permisos, cargando, tienePermiso };
}
