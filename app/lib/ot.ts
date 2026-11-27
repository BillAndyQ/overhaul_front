// Tipos y etiquetas de las Órdenes de Trabajo (deben coincidir con el backend)

export type Certificadora = "OVERHAUL" | "PREXA";

export type TipoServicio =
  | "NDT"
  | "IZAJE"
  | "MANTENIMIENTO_INDUSTRIAL"
  | "FARADAY"
  | "METROLOGIA"
  | "CALCULO_ESTRUCTURAL";

export type EstadoOt = "abierta" | "cerrada";

export const TIPO_SERVICIO_LABELS: Record<TipoServicio, string> = {
  NDT: "NDT",
  IZAJE: "Izaje",
  MANTENIMIENTO_INDUSTRIAL: "Mantenimiento industrial",
  FARADAY: "Faraday",
  METROLOGIA: "Metrología",
  CALCULO_ESTRUCTURAL: "Cálculo estructural",
};

export const ESTADO_LABELS: Record<EstadoOt, string> = {
  abierta: "Abierta",
  cerrada: "Cerrada",
};

export type Empresa = { id: number; razonSocial: string; ruc: string };

export type UsuarioResumen = { id: string; username: string };

export type OpcionesOtEquipos = {
  inspectores: UsuarioResumen[];
  certificadoras: Certificadora[];
  tiposServicio: TipoServicio[];
};

export type EquipoInput = {
  fechaServicio: string;
  inspectorId: string;
  certificadora: Certificadora | "";
  tipoUnidad: string;
  tipoServicio: TipoServicio | "";
  placa: string;
  observacion: string;
  comentarios: string;
};

export type OtEquiposInput = {
  empresaId: number | null;
  lugar: string;
  descripcionServicio: string;
  equipos: EquipoInput[];
};

/** RF-10: en la edición, los equipos existentes llevan su `id`; los nuevos no. */
export type OtEquiposUpdateInput = Omit<OtEquiposInput, "equipos"> & {
  version: number;
  equipos: Array<EquipoInput & { id?: string }>;
};

export type OtResumen = {
  id: string;
  codigo: string;
  empresa: Empresa;
  lugar: string;
  estado: EstadoOt;
  cantidadEquipos: number;
  createdAt: string;
};

export type Paginado<T> = { data: T[]; total: number; page: number; limit: number };

export type EquipoDetalle = {
  id: string;
  item: number;
  codigo: string;
  fechaServicio: string;
  inspector: UsuarioResumen;
  certificadora: Certificadora;
  tipoUnidad: string;
  tipoServicio: TipoServicio;
  placa: string;
  observacion: string | null;
  comentarios: string | null;
};

export type OtEquiposDetalle = {
  id: string;
  codigo: string;
  estado: EstadoOt;
  /** Control de edición simultánea (RF-10). */
  version: number;
  empresa: Empresa;
  lugar: string;
  descripcionServicio: string | null;
  creadoPor: UsuarioResumen;
  createdAt: string;
  equipos: EquipoDetalle[];
};

/** "2026-11-27" -> "27/11/2026" (sin pasar por Date para no correr el día por zona horaria). */
export function formatFecha(fecha: string) {
  const [anio, mes, dia] = fecha.slice(0, 10).split("-");
  return `${dia}/${mes}/${anio}`;
}

/** Fecha y hora en hora de Perú. */
export function formatFechaHora(iso: string) {
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(iso));
}
