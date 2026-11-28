import type { Modulo } from "./definitions";

export type IconName =
  | "home"
  | "truck"
  | "users"
  | "clipboard"
  | "receipt"
  | "cart"
  | "building"
  | "book"
  | "chart"
  | "shield"
  | "seguimiento"
  | "reclamo";

export type NavItem = {
  href: string;
  label: string;
  modulo: Modulo;
  icon: IconName;
  rf: string; // requerimiento que implementa el módulo
  description: string;
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

/** Menú lateral. Cada ítem se muestra solo si el rol tiene permiso "ver" en su módulo. */
export const NAV_SECTIONS: NavSection[] = [
  {
    title: "General",
    items: [
      { href: "/", label: "Panel", modulo: "panel", icon: "home", rf: "RF-06", description: "Resumen de órdenes de trabajo" },
    ],
  },
  {
    title: "Operaciones",
    items: [
      { href: "/ot-equipos", label: "OT Equipos", modulo: "ot_equipo", icon: "truck", rf: "RF-07", description: "Órdenes de inspección y certificación de equipos" },
      { href: "/dashboard-equipos", label: "Dashboard OT Equipos", modulo: "dashboard_equipo", icon: "chart", rf: "RF-DE-01", description: "Indicadores de las órdenes de trabajo de equipos" },
      { href: "/ot-personas", label: "OT Personas", modulo: "ot_persona", icon: "users", rf: "RF-15", description: "Órdenes de capacitación y certificación de personas" },
      { href: "/dashboard-personas", label: "Dashboard OT Personas", modulo: "dashboard_persona", icon: "chart", rf: "RF-DP-01", description: "Indicadores de las órdenes de capacitación de personas" },
      { href: "/inscripciones", label: "Inscripciones", modulo: "inscripcion", icon: "clipboard", rf: "RF-22", description: "Inscripciones a cursos de izaje" },
    ],
  },
  {
    title: "Finanzas",
    items: [
      { href: "/facturas", label: "Facturas", modulo: "factura", icon: "receipt", rf: "RF-24", description: "Facturas de las órdenes de trabajo" },
      { href: "/seguimiento-facturacion", label: "Seguimiento facturación", modulo: "seguimiento_factura", icon: "seguimiento", rf: "Hoja del Gerente", description: "Cada equipo facturado con su pago, su detracción y los días transcurridos" },
      { href: "/dashboard-facturas", label: "Dashboard Facturación", modulo: "dashboard_factura", icon: "chart", rf: "RF-DF-01", description: "Indicadores de la facturación" },
      { href: "/compras", label: "Compras", modulo: "compra", icon: "cart", rf: "RF-30", description: "Registro de compras" },
      { href: "/reportes", label: "Reportes", modulo: "reporte", icon: "chart", rf: "RF-37", description: "Ingresos y facturación, exportables a Excel" },
    ],
  },
  {
    title: "Atención al cliente",
    items: [
      { href: "/reclamaciones", label: "Libro de Reclamaciones", modulo: "reclamacion", icon: "reclamo", rf: "RF-REC-021", description: "Reclamos y quejas registrados desde la web, con su plazo y la respuesta del proveedor" },
    ],
  },
  {
    title: "Configuración",
    items: [
      { href: "/empresas", label: "Empresas y proyectos", modulo: "empresa", icon: "building", rf: "RF-31", description: "Empresas, proyectos y áreas" },
      { href: "/cursos", label: "Cursos", modulo: "curso", icon: "book", rf: "RF-33", description: "Catálogo de cursos" },
      { href: "/usuarios", label: "Usuarios", modulo: "usuario", icon: "shield", rf: "RF-36", description: "Cuentas y roles" },
    ],
  },
];

export const NAV_ITEMS = NAV_SECTIONS.flatMap((section) => section.items);

export function findNavItem(modulo: Modulo) {
  return NAV_ITEMS.find((item) => item.modulo === modulo);
}
