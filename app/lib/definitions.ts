export type Role = "superadmin" | "admin" | "inspector" | "gerente" | "contador";

export type User = {
  id: string;
  username: string;
  role: Role;
};

export const ROLE_LABELS: Record<Role, string> = {
  superadmin: "Superadmin",
  admin: "Administrador",
  inspector: "Inspector",
  gerente: "Gerente",
  contador: "Contador",
};

/** RF-36: roles que se pueden asignar desde la pantalla (el superadmin es una cuenta técnica). */
export const ROLES_ASIGNABLES = ["admin", "inspector", "gerente", "contador"] as const satisfies readonly Role[];
export type RolAsignable = (typeof ROLES_ASIGNABLES)[number];

/** RF-36: fila de la pantalla de Usuarios (GET /usuarios). */
export type UsuarioGestion = {
  id: string;
  username: string;
  role: RolAsignable;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
};

// Deben coincidir con overhaul_back/src/permisos/permisos.config.ts.
// Si no coinciden, el sidebar muestra un aviso en desarrollo (ver navigation-sync.ts).
export type Modulo =
  | "panel"
  | "ot_equipo"
  | "dashboard_equipo"
  | "ot_persona"
  | "dashboard_persona"
  | "inscripcion"
  | "factura"
  | "dashboard_factura"
  | "seguimiento_factura"
  | "compra"
  | "empresa"
  | "curso"
  | "reporte"
  | "reclamacion"
  | "usuario";

export type Accion = "ver" | "crear" | "editar" | "eliminar" | "cerrar";

/** Respuesta de GET /auth/permisos */
export type Permisos = {
  modulos: Partial<Record<Modulo, Accion[]>>;
  campos: Partial<Record<Modulo, Record<string, Array<"ver" | "editar">>>>;
};

/** ¿El rol puede realizar la acción en el módulo? Solo para la interfaz: el backend vuelve a validar. */
export function can(permisos: Permisos, modulo: Modulo, accion: Accion = "ver") {
  return permisos.modulos[modulo]?.includes(accion) ?? false;
}

/** ¿El rol puede ver/editar el campo? Si el campo no está restringido, manda el módulo. */
export function canField(permisos: Permisos, modulo: Modulo, campo: string, accion: "ver" | "editar" = "ver") {
  const regla = permisos.campos[modulo]?.[campo];
  return regla ? regla.includes(accion) : can(permisos, modulo, accion);
}
