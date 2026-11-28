import Link from "next/link";
import { cardClass, tdClass, thClass } from "@/app/components/ui";
import { formatMonto } from "@/app/lib/facturas";
import { queryDeRango } from "@/app/lib/periodo";

export type Corte = "mes" | "anio";

/** Montos en soles de una fila (o del total) de un reporte de ingresos. */
export type MontosIngreso = { ingreso: number; igv: number; total: number; cobrado: number; porCobrar: number };

export type FilaMatriz = MontosIngreso & {
  clave: string | number;
  nombre: string;
  /** Texto al pasar el puntero (p. ej. el RUC). */
  detalle?: string;
  porPeriodo: Record<string, number>;
  /** Facturas o ítems, según el reporte. */
  cuenta: number;
};

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
/** "2026-11" → "nov 2026"; "2026" → "2026". */
const tituloPeriodo = (c: string) => (c.length === 7 ? `${MESES[Number(c.slice(5, 7)) - 1]} ${c.slice(0, 4)}` : c);
const soles = (monto: number) => formatMonto(monto, "PEN");
/** Celdas de la matriz: sin "S/" para que se lea como tabla; un cero se muestra como guion. */
const cifra = new Intl.NumberFormat("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const celda = (v: number) => (v ? cifra.format(v) : "—");

/** Selector "Por mes / Por año" de los reportes de ingresos, conservando el periodo. */
export function CorteNav({
  ruta,
  periodo,
  corte,
}: {
  ruta: string;
  periodo: { desde: string | null; hasta: string | null };
  corte: Corte;
}) {
  return (
    <nav aria-label="Corte" className="flex gap-1 rounded-xl bg-black/[.04] p-1 dark:bg-white/[.06]">
      {(["mes", "anio"] as const).map((c) => (
        <Link
          key={c}
          href={`${ruta}?${queryDeRango(periodo.desde, periodo.hasta)}&corte=${c}`}
          aria-current={corte === c ? "true" : undefined}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            corte === c
              ? "bg-white text-[#0b2a5b] shadow-sm dark:bg-zinc-800 dark:text-blue-200"
              : "text-zinc-600 hover:bg-black/[.04] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[.06] dark:hover:text-zinc-100"
          }`}
        >
          {c === "mes" ? "Por mes" : "Por año"}
        </Link>
      ))}
    </nav>
  );
}

/**
 * Matriz de un reporte de ingresos (RF-39, RF-41, RF-42): una fila por grupo, una columna por mes o
 * año con el ingreso sin IGV, y al final ingreso, IGV, total, por cobrar y la cuenta (facturas o
 * ítems), con fila de totales. La primera columna queda fija al desplazarse.
 */
export function MatrizIngresos({
  titulo,
  descripcion,
  encabezado,
  etiquetaCuenta,
  columnas,
  filas,
  totales,
}: {
  titulo: string;
  /** Resumen para lectores de pantalla (caption). */
  descripcion: string;
  /** Título de la primera columna (p. ej. "Empresa"). */
  encabezado: string;
  etiquetaCuenta: string;
  columnas: string[];
  filas: FilaMatriz[];
  totales: MontosIngreso & { porPeriodo: Record<string, number>; cuenta: number };
}) {
  return (
    <section aria-labelledby="titulo-matriz" className={cardClass}>
      <h2 id="titulo-matriz" className="px-5 pt-5 pb-3 text-sm font-medium text-zinc-600 dark:text-zinc-400">
        {titulo}
      </h2>
      <div className="relative overflow-x-auto border-t border-black/[.06] dark:border-white/[.08]">
        <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
          <caption className="sr-only">{descripcion}</caption>
          <thead className="bg-zinc-50 dark:bg-zinc-900">
            <tr>
              <th scope="col" className={`${thClass} sticky left-0 z-10 bg-zinc-50 dark:bg-zinc-900`}>
                {encabezado}
              </th>
              {columnas.map((c) => (
                <th key={c} scope="col" className={`${thClass} text-right`}>
                  {tituloPeriodo(c)}
                </th>
              ))}
              <th scope="col" className={`${thClass} text-right`}>Ingreso</th>
              <th scope="col" className={`${thClass} text-right`}>IGV</th>
              <th scope="col" className={`${thClass} text-right`}>Total</th>
              <th scope="col" className={`${thClass} text-right`}>Por cobrar</th>
              <th scope="col" className={`${thClass} text-right`}>{etiquetaCuenta}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
            {filas.map((f) => (
              <tr key={f.clave} className="group hover:bg-zinc-50 dark:hover:bg-white/[.03]">
                <th
                  scope="row"
                  className={`${tdClass} sticky left-0 max-w-[18rem] truncate bg-white text-left font-normal group-hover:bg-zinc-50 dark:bg-zinc-950 dark:group-hover:bg-zinc-900`}
                  title={f.detalle ? `${f.nombre} — ${f.detalle}` : f.nombre}
                >
                  {f.nombre}
                </th>
                {columnas.map((c) => (
                  <td key={c} className={`${tdClass} text-right tabular-nums text-zinc-700 dark:text-zinc-300`}>
                    {celda(f.porPeriodo[c] ?? 0)}
                  </td>
                ))}
                <td className={`${tdClass} text-right font-medium tabular-nums`}>{soles(f.ingreso)}</td>
                <td className={`${tdClass} text-right tabular-nums text-zinc-600 dark:text-zinc-400`}>{soles(f.igv)}</td>
                <td className={`${tdClass} text-right tabular-nums`}>{soles(f.total)}</td>
                <td className={`${tdClass} text-right tabular-nums`}>{soles(f.porCobrar)}</td>
                <td className={`${tdClass} text-right tabular-nums`}>{f.cuenta}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-black/[.08] bg-zinc-50 font-semibold dark:border-white/[.12] dark:bg-zinc-900">
            <tr>
              <th scope="row" className={`${tdClass} sticky left-0 bg-zinc-50 text-left dark:bg-zinc-900`}>
                Total
              </th>
              {columnas.map((c) => (
                <td key={c} className={`${tdClass} text-right tabular-nums`}>
                  {celda(totales.porPeriodo[c] ?? 0)}
                </td>
              ))}
              <td className={`${tdClass} text-right tabular-nums`}>{soles(totales.ingreso)}</td>
              <td className={`${tdClass} text-right tabular-nums`}>{soles(totales.igv)}</td>
              <td className={`${tdClass} text-right tabular-nums`}>{soles(totales.total)}</td>
              <td className={`${tdClass} text-right tabular-nums`}>{soles(totales.porCobrar)}</td>
              <td className={`${tdClass} text-right tabular-nums`}>{totales.cuenta}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
