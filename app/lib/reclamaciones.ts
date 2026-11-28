// Libro de Reclamaciones (RF-REC-016 a 030). Catálogos iguales a overhaul_back/src/reclamaciones/reclamacion.enums.ts.

export const TIPOS_RECLAMO = ["Reclamo", "Queja"] as const;
export type TipoReclamo = (typeof TIPOS_RECLAMO)[number];

export const ESTADOS_RECLAMACION = ["Pendiente", "Respondido"] as const;
export type EstadoReclamacion = (typeof ESTADOS_RECLAMACION)[number];

export type OrdenReclamaciones = "fechaEmision" | "numeroHoja";
export type Sentido = "asc" | "desc";

/** Plazo de respuesta calculado por el servidor: 15 días calendario desde la emisión (hora de Lima). */
export type Plazo = {
  venceEl: string;
  vencido: boolean;
  /** Días que faltan (negativo si venció); null si ya fue respondida. */
  diasRestantes: number | null;
};

/** Fila de GET /reclamaciones. */
export type ReclamacionResumen = Plazo & {
  id: string;
  numeroHoja: string;
  fechaEmision: string;
  consumidor: string;
  tipoDocumento: string;
  numeroDocumento: string;
  tipoReclamo: TipoReclamo;
  monto: number;
  estado: EstadoReclamacion;
  fechaRespuesta: string | null;
};

/** GET /reclamaciones/:id */
export type ReclamacionDetalle = Plazo & {
  id: string;
  numeroHoja: string;
  fechaEmision: string;
  nombres: string;
  apellidos: string;
  tipoDocumento: string;
  numeroDocumento: string;
  celular: string;
  correo: string;
  departamento: string;
  provincia: string;
  distrito: string;
  direccion: string;
  referencia: string;
  menorEdad: boolean;
  apoderadoNombre: string | null;
  apoderadoDocumento: string | null;
  tipoConsumo: "Producto" | "Servicio";
  numeroPedido: string;
  fechaIncidente: string;
  monto: number;
  descripcionBien: string;
  tipoReclamo: TipoReclamo;
  detalle: string;
  pedido: string;
  conformidad: boolean;
  observacionesProveedor: string | null;
  fechaRespuesta: string | null;
  respondidoPor: { id: string; username: string } | null;
  estado: EstadoReclamacion;
  version: number;
  createdAt: string;
  updatedAt: string;
};

/** El monto del bien siempre es en soles (formulario de la web). */
export const formatSoles = (monto: number) =>
  new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(monto);

/** Texto del plazo: "Vence hoy", "Faltan 3 días", "Venció hace 2 días". */
export function textoPlazo(p: Plazo) {
  if (p.diasRestantes === null) return null;
  const d = p.diasRestantes;
  if (d === 0) return "Vence hoy";
  if (d > 0) return d === 1 ? "Falta 1 día" : `Faltan ${d} días`;
  return d === -1 ? "Venció hace 1 día" : `Venció hace ${-d} días`;
}
