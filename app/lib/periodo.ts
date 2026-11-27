/**
 * Periodo de los dashboards, con fechas en hora de Lima. OT Equipos (RF-DE-03) filtra por fecha
 * de registro de la OT; OT Personas (RF-DP-03), por fecha del curso.
 * En la URL: ?desde=AAAA-MM-DD&hasta=AAAA-MM-DD, o ?periodo=todo. Sin nada: mes actual.
 */

const ZONA = "America/Lima";

/** Fecha AAAA-MM-DD de `fecha` en hora de Lima. */
export function fechaLima(fecha = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(fecha);
}

/** Suma días a una fecha AAAA-MM-DD (sin zona horaria de por medio). */
function sumarDias(fecha: string, dias: number) {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export type Preset = "hoy" | "7d" | "30d" | "mes" | "anio" | "todo";

export const PRESETS: Array<{ id: Preset; texto: string }> = [
  { id: "hoy", texto: "Hoy" },
  { id: "7d", texto: "Últimos 7 días" },
  { id: "30d", texto: "Últimos 30 días" },
  { id: "mes", texto: "Mes actual" },
  { id: "anio", texto: "Año actual" },
  { id: "todo", texto: "Todo" },
];

export const PRESET_POR_DEFECTO: Preset = "mes";

/** Rango de un preset; `null` en ambos extremos significa "todas las fechas". */
export function rangoDePreset(preset: Preset, hoy = fechaLima()): { desde: string | null; hasta: string | null } {
  switch (preset) {
    case "hoy":
      return { desde: hoy, hasta: hoy };
    case "7d":
      return { desde: sumarDias(hoy, -6), hasta: hoy };
    case "30d":
      return { desde: sumarDias(hoy, -29), hasta: hoy };
    case "mes":
      return { desde: `${hoy.slice(0, 8)}01`, hasta: hoy };
    case "anio":
      return { desde: `${hoy.slice(0, 4)}-01-01`, hasta: hoy };
    case "todo":
      return { desde: null, hasta: null };
  }
}

/** Enlace de la página para un rango (o "todo"). */
export function queryDeRango(desde: string | null, hasta: string | null) {
  if (!desde && !hasta) return "periodo=todo";
  const sp = new URLSearchParams();
  if (desde) sp.set("desde", desde);
  if (hasta) sp.set("hasta", hasta);
  return sp.toString();
}

const esFecha = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) &&
  new Date(`${v}T00:00:00Z`).toISOString().startsWith(v);

export type PeriodoElegido = {
  desde: string | null;
  hasta: string | null;
  /** Preset que coincide con el rango (para marcarlo), o null si es personalizado. */
  preset: Preset | null;
  /** Aviso si la URL traía un rango no válido y se usó el periodo por defecto. */
  aviso?: string;
};

/**
 * Lee el periodo de la URL; si no es válido, usa el periodo por defecto (el mes actual, salvo que la
 * página pida otro, p. ej. el año actual en los reportes por mes) y lo avisa.
 */
export function leerPeriodo(
  params: { desde?: string; hasta?: string; periodo?: string },
  hoy = fechaLima(),
  porDefecto: Preset = PRESET_POR_DEFECTO,
): PeriodoElegido {
  const conPreset = (desde: string | null, hasta: string | null, aviso?: string): PeriodoElegido => ({
    desde,
    hasta,
    preset:
      PRESETS.find((p) => {
        const r = rangoDePreset(p.id, hoy);
        return r.desde === desde && r.hasta === hasta;
      })?.id ?? null,
    aviso,
  });

  if (params.periodo === "todo") return conPreset(null, null);

  // Un campo vacío del formulario ("desde=") significa "sin límite" en ese extremo
  const desde = params.desde || undefined;
  const hasta = params.hasta || undefined;
  if (desde === undefined && hasta === undefined) {
    const r = rangoDePreset(porDefecto, hoy);
    return conPreset(r.desde, r.hasta);
  }
  if ((desde !== undefined && !esFecha(desde)) || (hasta !== undefined && !esFecha(hasta)) || (desde && hasta && desde > hasta)) {
    const r = rangoDePreset(porDefecto, hoy);
    const texto = PRESETS.find((p) => p.id === porDefecto)?.texto.toLowerCase() ?? "el periodo por defecto";
    return conPreset(r.desde, r.hasta, `El rango de fechas no era válido; se muestra: ${texto}.`);
  }
  return conPreset(desde ?? null, hasta ?? null);
}

/** "01/11/2026 – 27/11/2026", "desde 01/11/2026", "todas las fechas". */
export function textoPeriodo(desde: string | null, hasta: string | null) {
  const f = (v: string) => `${v.slice(8, 10)}/${v.slice(5, 7)}/${v.slice(0, 4)}`;
  if (desde && hasta) return desde === hasta ? f(desde) : `${f(desde)} – ${f(hasta)}`;
  if (desde) return `desde ${f(desde)}`;
  if (hasta) return `hasta ${f(hasta)}`;
  return "todas las fechas";
}
