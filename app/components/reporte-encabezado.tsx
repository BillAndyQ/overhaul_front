import Link from "next/link";
import FiltroPeriodo from "@/app/components/filtro-periodo";
import { primaryButtonClass, secondaryButtonClass } from "@/app/components/ui";
import type { PeriodoElegido } from "@/app/lib/periodo";

/**
 * Encabezado de un reporte (sección 3.10): filtro de periodo, botón para descargar el Excel con
 * todas las filas del periodo y aviso si la URL traía un rango no válido.
 * `api`: ruta del route handler que reenvía el Excel (p. ej. "/api/reportes/equipos-facturados").
 */
export function ReporteEncabezado({
  ruta,
  api,
  periodo,
  hoy,
  conservar = {},
  children,
}: {
  ruta: string;
  api: string;
  periodo: PeriodoElegido;
  hoy: string;
  /** Otros filtros del reporte (p. ej. `corte`): se conservan al cambiar el periodo y van al Excel. */
  conservar?: Record<string, string | undefined>;
  /** Controles extra junto al filtro (p. ej. el corte por mes o año). */
  children?: React.ReactNode;
}) {
  const fechas = Object.entries({ desde: periodo.desde, hasta: periodo.hasta, ...conservar }).filter(
    (par): par is [string, string] => Boolean(par[1]),
  );
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <FiltroPeriodo ruta={ruta} periodo={periodo} hoy={hoy} conservar={conservar} />
          {children}
        </div>
        {/* Enlace de descarga normal: funciona sin JavaScript; el navegador guarda el .xlsx */}
        <a href={`${api}/excel?${new URLSearchParams(fechas)}`} download className={primaryButtonClass}>
          Descargar Excel
        </a>
      </div>
      {periodo.aviso && (
        <p
          role="status"
          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {periodo.aviso}
        </p>
      )}
    </>
  );
}

/** Paginación de un reporte, conservando el periodo. */
export function ReportePaginacion({
  ruta,
  rangoQuery,
  page,
  totalPaginas,
  total,
  unidad,
}: {
  ruta: string;
  rangoQuery: string;
  page: number;
  totalPaginas: number;
  total: number;
  unidad: [singular: string, plural: string];
}) {
  return (
    <nav aria-label="Paginación" className="flex items-center justify-between text-sm text-zinc-600 dark:text-zinc-400">
      <span>
        {total} {total === 1 ? unidad[0] : unidad[1]} · página {page} de {totalPaginas}
      </span>
      <div className="flex gap-2">
        {page > 1 && (
          <Link href={`${ruta}?${rangoQuery}&page=${page - 1}`} className={secondaryButtonClass}>
            Anterior
          </Link>
        )}
        {page < totalPaginas && (
          <Link href={`${ruta}?${rangoQuery}&page=${page + 1}`} className={secondaryButtonClass}>
            Siguiente
          </Link>
        )}
      </div>
    </nav>
  );
}
