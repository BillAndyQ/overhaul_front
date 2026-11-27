import Link from "next/link";
import { inputClass, secondaryButtonClass } from "@/app/components/ui";
import { type PeriodoElegido, PRESETS, queryDeRango, rangoDePreset } from "@/app/lib/periodo";

// Mismo estilo que el resto de los campos, más bajo y de ancho automático
const inputCompacto = inputClass.replace("h-10 w-full", "h-9 w-auto");

/**
 * Filtro de periodo de los dashboards (RF-DE-03, RF-DP-03): una sola fila encima de los indicadores.
 * Primero los accesos rápidos y luego el rango personalizado. Todo queda en la URL de `ruta`
 * (se puede recargar o compartir) y funciona sin JavaScript.
 */
export default function FiltroPeriodo({
  ruta,
  periodo,
  hoy,
  permitirFuturo = false,
  conservar = {},
}: {
  /** Página del dashboard, p. ej. "/dashboard-equipos". */
  ruta: string;
  periodo: PeriodoElegido;
  hoy: string;
  /** Si "desde" puede ser posterior a hoy (p. ej. cursos programados en OT Personas). */
  permitirFuturo?: boolean;
  /** Otros filtros de la página que se conservan al cambiar el periodo (p. ej. `tipo`). */
  conservar?: Record<string, string | undefined>;
}) {
  const extra = Object.entries(conservar).filter((par): par is [string, string] => Boolean(par[1]));
  const sufijo = extra.length ? `&${new URLSearchParams(extra)}` : "";
  return (
    <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
      <nav aria-label="Periodo" className="flex flex-wrap gap-1 rounded-xl bg-black/[.04] p-1 dark:bg-white/[.06]">
        {PRESETS.map((p) => {
          const r = rangoDePreset(p.id, hoy);
          const activo = periodo.preset === p.id;
          return (
            <Link
              key={p.id}
              href={`${ruta}?${queryDeRango(r.desde, r.hasta)}${sufijo}`}
              aria-current={activo ? "true" : undefined}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                activo
                  ? "bg-white text-[#0b2a5b] shadow-sm dark:bg-zinc-800 dark:text-blue-200"
                  : "text-zinc-600 hover:bg-black/[.04] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[.06] dark:hover:text-zinc-100"
              }`}
            >
              {p.texto}
            </Link>
          );
        })}
      </nav>

      {/* Rango personalizado: formulario GET */}
      <form action={ruta} className="flex flex-wrap items-end gap-2">
        {extra.map(([nombre, valor]) => (
          <input key={nombre} type="hidden" name={nombre} value={valor} />
        ))}
        <div className="flex flex-col gap-1">
          <label htmlFor="desde" className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            Desde
          </label>
          <input
            id="desde"
            name="desde"
            type="date"
            defaultValue={periodo.desde ?? ""}
            max={permitirFuturo ? undefined : hoy}
            className={inputCompacto}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="hasta" className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            Hasta
          </label>
          <input
            id="hasta"
            name="hasta"
            type="date"
            defaultValue={periodo.hasta ?? ""}
            className={inputCompacto}
          />
        </div>
        <button type="submit" className={secondaryButtonClass.replace("h-10", "h-9")}>
          Aplicar
        </button>
      </form>
    </div>
  );
}
