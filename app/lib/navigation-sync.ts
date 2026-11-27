import type { Permisos } from "./definitions";
import { NAV_ITEMS } from "./navigation";

export type NavMismatches = {
  /** Módulos que existen en el backend pero no tienen ítem en el menú. */
  sinMenu: string[];
  /** Ítems del menú cuyo módulo no existe en el backend (nadie podría verlos). */
  sinBackend: string[];
};

/**
 * Compara los módulos de permisos.config.ts (backend) con el menú (NAV_SECTIONS).
 *
 * - `sinMenu` se detecta con cualquier rol, para los módulos que ese rol puede ver.
 * - `sinBackend` solo se puede detectar como superadmin, porque es el único rol
 *   que recibe todos los módulos del backend.
 */
export function findNavMismatches(permisos: Permisos, isSuperadmin: boolean): NavMismatches {
  const navModules = new Set<string>(NAV_ITEMS.map((item) => item.modulo));
  const backendModules = Object.keys(permisos.modulos);

  return {
    sinMenu: backendModules.filter((modulo) => !navModules.has(modulo)),
    sinBackend: isSuperadmin ? [...navModules].filter((modulo) => !backendModules.includes(modulo)) : [],
  };
}
