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

/** `activa` viene del backend; una empresa desactivada no se ofrece en OT nuevas (RF-31). */
export type Empresa = { id: number; razonSocial: string; ruc: string; activa?: boolean };

/** RF-31: fila de la pantalla de Empresas (GET /empresas/lista). */
export type EmpresaGestion = Required<Empresa> & { otEquipos: number; otPersonas: number; createdAt: string };

/**
 * Empresas para el selector de una OT: las activas más la que la OT ya tiene, aunque esté
 * desactivada (una OT antigua conserva su empresa).
 */
export function empresasParaOt(activas: Empresa[], actual?: Empresa): Empresa[] {
  if (!actual || activas.some((e) => e.id === actual.id)) return activas;
  return [...activas, actual].sort((a, b) => a.razonSocial.localeCompare(b.razonSocial));
}

export type UsuarioResumen = { id: string; username: string };

/**
 * Inspector de un equipo / instructor de una OT de Personas: se escribe o se elige de la lista.
 * `id` solo si corresponde a un usuario inspector o a un instructor del catálogo.
 */
export type NombreElegido<Id> = { id: Id | null; nombre: string };

export type OpcionesOtEquipos = {
  inspectores: UsuarioResumen[];
  /** Nombres de inspector escritos en otras OT (sin usuario), para sugerirlos. */
  inspectoresEscritos: string[];
  certificadoras: Certificadora[];
  tiposServicio: TipoServicio[];
};

export type EquipoInput = {
  fechaServicio: string;
  /** Nombre del inspector (escrito o elegido de las sugerencias). */
  inspector: string;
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

/** RF-13: resultado de la búsqueda de equipos (GET /ot-equipos/equipos). */
export type EquipoBusqueda = {
  id: string;
  codigo: string;
  placa: string;
  tipoServicio: TipoServicio;
  tipoUnidad: string;
  certificadora: Certificadora;
  fechaServicio: string;
  inspector: NombreElegido<string>;
  ot: { id: string; codigo: string; estado: EstadoOt };
  empresa: Empresa;
  archivos: { certificado: boolean; informeFinal: boolean; informeCampo: boolean; fotos: number };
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

/** RF-11: archivos de cada equipo. */
export type TipoArchivo = "certificado" | "informe_final" | "informe_campo" | "foto";

export const TIPO_ARCHIVO_LABELS: Record<TipoArchivo, string> = {
  certificado: "Certificado",
  informe_final: "Informe final",
  informe_campo: "Informe de campo",
  foto: "Fotos",
};

/** Campo de permisos (permisos.config.ts) que controla quién sube cada tipo. */
export const CAMPO_POR_TIPO_ARCHIVO: Record<TipoArchivo, string> = {
  certificado: "certificadoPdf",
  informe_final: "informeFinalPdf",
  informe_campo: "informeCampoPdf",
  foto: "fotos",
};

export const LIMITES_ARCHIVOS = {
  pdfMB: 20,
  imagenMB: 10,
  maxFotos: 30,
};

export type ArchivoResumen = {
  id: string;
  tipo: TipoArchivo;
  nombreOriginal: string;
  mimeType: string;
  tamano: number;
  createdAt: string;
};

/** 1536000 -> "1,5 MB" */
export function formatTamano(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString("es-PE", { maximumFractionDigits: 1 })} MB`;
}

export type EquipoDetalle = {
  id: string;
  item: number;
  codigo: string;
  fechaServicio: string;
  inspector: NombreElegido<string>;
  certificadora: Certificadora;
  tipoUnidad: string;
  tipoServicio: TipoServicio;
  placa: string;
  observacion: string | null;
  comentarios: string | null;
  archivos: ArchivoResumen[];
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

// --- OT Personas (RF-15, RF-16) ---

/** Catálogos mínimos con alta rápida desde el formulario. */
export type TipoCatalogo = "proyecto" | "curso" | "instructor";

export type ItemCatalogo = { id: number; nombre: string };

export type Modalidad = "presencial" | "virtual";

export const MODALIDAD_LABELS: Record<Modalidad, string> = {
  presencial: "Presencial",
  virtual: "Virtual",
};

export const NUMERO_VECES_LABELS: Record<number, string> = { 1: "1ra", 2: "2da", 3: "3ra" };

export type OpcionesOtPersonas = {
  modalidades: Modalidad[];
  certificadoras: Certificadora[];
  /** Nombres de instructor escritos en otras OT (sin catálogo), para sugerirlos. */
  instructoresEscritos: string[];
};

/** Datos del participante tal como se editan en el formulario. */
export type PersonaInput = {
  dni: string;
  nombres: string;
  apellidos: string;
  numeroVeces: number | null;
  aprobo: boolean | null;
  comentarios: string;
};

export type OtPersonasInput = {
  empresaId: number | null;
  proyectoId: number | null;
  modalidad: Modalidad | "";
  cursoId: number | null;
  fechaCurso: string;
  /** Nombre del instructor (escrito o elegido de las sugerencias). */
  instructor: string;
  certificadora: Certificadora | "";
  personas: PersonaInput[];
};

/** En la edición, los participantes existentes llevan su `id`; los nuevos no. */
export type OtPersonasUpdateInput = Omit<OtPersonasInput, "personas"> & {
  version: number;
  personas: Array<PersonaInput & { id?: string }>;
};

/** GET /ot-personas/historial: sugerencia del N° de veces y nombres según el DNI. */
export type HistorialPersona = {
  dni: string;
  nombres: string | null;
  apellidos: string | null;
  participaciones: number;
  numeroVecesSugerido: number;
};

export type OtPersonasResumen = {
  id: string;
  codigo: string;
  empresa: Empresa;
  proyecto: ItemCatalogo;
  curso: ItemCatalogo;
  modalidad: Modalidad;
  fechaCurso: string;
  estado: EstadoOt;
  cantidadPersonas: number;
  cantidadAprobados: number;
  /** RF-18: participantes con certificado subido. */
  cantidadCertificados: number;
  createdAt: string;
};

/** RF-18: certificado de una persona (PDF o imagen JPG/PNG/WebP). */
export type ArchivoPersona = Omit<ArchivoResumen, "tipo"> & { tipo: "certificado" };

export type PersonaDetalle = {
  id: string;
  item: number;
  codigo: string;
  dni: string;
  nombres: string;
  apellidos: string;
  numeroVeces: number;
  aprobo: boolean;
  comentarios: string | null;
  certificado: ArchivoPersona | null;
};

export type OtPersonasDetalle = {
  id: string;
  codigo: string;
  estado: EstadoOt;
  /** Control de edición simultánea. */
  version: number;
  empresa: Empresa;
  proyecto: ItemCatalogo;
  modalidad: Modalidad;
  curso: ItemCatalogo;
  fechaCurso: string;
  instructor: NombreElegido<number>;
  certificadora: Certificadora;
  creadoPor: UsuarioResumen;
  createdAt: string;
  personas: PersonaDetalle[];
};

/** RF-21: resultado de la búsqueda de certificados (GET /ot-personas/certificados). */
export type CertificadoBusqueda = {
  id: string;
  codigo: string;
  dni: string;
  nombres: string;
  apellidos: string;
  numeroVeces: number;
  aprobo: boolean;
  certificado: ArchivoPersona | null;
  ot: { id: string; codigo: string; estado: EstadoOt; fechaCurso: string; curso: ItemCatalogo };
  empresa: Empresa;
};
