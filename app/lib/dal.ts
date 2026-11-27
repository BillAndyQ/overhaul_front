import "server-only";
import { cache } from "react";
import { api } from "./api";
import type { Permisos, User } from "./definitions";

/**
 * Data Access Layer: usuario autenticado, validado por el backend.
 * `cache` evita repetir la consulta dentro de una misma petición.
 */
export const getCurrentUser = cache(() => api<User>("/auth/me"));

/** RF-02: módulos, acciones y campos permitidos para el rol del usuario. */
export const getPermissions = cache(() => api<Permisos>("/auth/permisos"));
