import type { Metadata } from "next";
import Link from "next/link";
import { ReporteEncabezado } from "@/app/components/reporte-encabezado";
import StatTile from "@/app/components/stat-tile";
import { cardClass, tdClass, thClass } from "@/app/components/ui";
import { api } from "@/app/lib/api";
import { formatMonto } from "@/app/lib/facturas";
import { fechaLima, leerPeriodo, queryDeRango, textoPeriodo } from "@/app/lib/periodo";
import ModulePage from "../../module-page";

export const metadata: Metadata = {
  title: "Ingresos por empresa",
};

type Corte = "mes" | "anio";

type Montos = { ingreso: number; igv: number; total: number; cobrado: number; porCobrar: number; facturas: number };

/** GET /reportes/ingresos-por-empresa?desde&hasta&corte — montos en soles. */
type Reporte = {
  corte: Corte;
  /** "2026-11" (mes) o "2026" (año). */
  columnas: string[];
  filas: Array<Montos & { empresaId: number; razonSocial: string; ruc: string; porPeriodo: Record<string, number> }>;
  totales: Montos & { porPeriodo: Record<string, number> };
};

type SearchParams = Promise<{ desde?: string; hasta?: string; periodo?: string; corte?: string }>;

const RUTA = "/reportes/ingresos-por-empresa";
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
/** "2026-11" → "nov 2026"; "2026" → "2026". */
const tituloPeriodo = (c: string) => (c.length === 7 ? `${MESES[Number(c.slice(5, 7)) - 1]} ${c.slice(0, 4)}` : c);
const soles = (monto: number) => formatMonto(monto, "PEN");
/** Celdas de la matriz: sin "S/" para que se lea como tabla; un cero se muestra como guion. */
const cifra = new Intl.NumberFormat("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const celda = (v: number) => (v ? cifra.format(v) : "—");

/** RF-39: ingresos (sin IGV) por empresa, por mes o por año, exportable a Excel. */
export default function IngresosPorEmpresaPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ModulePage
      modulo="reporte"
      title="Ingresos por empresa"
      description="Ingreso sin IGV de cada cliente, por mes o por año de la factura, en soles."
    >
      <Reporte searchParams={searchParams} />
    </ModulePage>
  );
}

async function Reporte({ searchParams }: { searchParams: SearchParams }) {
  const hoy = fechaLima();
  const params = await searchParams;
  // Una matriz por mes con un solo mes no dice mucho: por defecto, el año actual
  const periodo = leerPeriodo(params, hoy, "anio");
  const corte: Corte = params.corte === "anio" ? "anio" : "mes";

  const query = new URLSearchParams({ corte });
  if (periodo.desde) query.set("desde", periodo.desde);
  if (periodo.hasta) query.set("hasta", periodo.hasta);
  const r = await api<Reporte>(`/reportes/ingresos-por-empresa?${query}`);
  const rango = textoPeriodo(periodo.desde, periodo.hasta);
  const porCorte = corte === "mes" ? "por mes" : "por año";

  return (
    <div className="flex flex-col gap-4">
      <ReporteEncabezado ruta={RUTA} api="/api/reportes/ingresos-por-empresa" periodo={periodo} hoy={hoy} conservar={{ corte }}>
        <nav aria-label="Corte" className="flex gap-1 rounded-xl bg-black/[.04] p-1 dark:bg-white/[.06]">
          {(["mes", "anio"] as const).map((c) => (
            <Link
              key={c}
              href={`${RUTA}?${queryDeRango(periodo.desde, periodo.hasta)}&corte=${c}`}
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
      </ReporteEncabezado>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Ingreso sin IGV"
          value={soles(r.totales.ingreso)}
          nota={`${r.filas.length} ${r.filas.length === 1 ? "empresa" : "empresas"} · ${r.totales.facturas} ${r.totales.facturas === 1 ? "factura" : "facturas"} · ${rango}`}
        />
        <StatTile label="IGV" value={soles(r.totales.igv)} nota="No es ingreso: se muestra para conciliar" />
        <StatTile label="Cobrado" value={soles(r.totales.cobrado)} nota="Total con IGV de las facturas pagadas" />
        <StatTile label="Por cobrar" value={soles(r.totales.porCobrar)} nota="Total con IGV de las facturas no pagadas" />
      </div>

      {r.filas.length === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">No hay facturas en este periodo</p>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Pruebe con otro rango de fechas.</p>
        </div>
      ) : (
        <section aria-labelledby="titulo-matriz" className={cardClass}>
          <h2 id="titulo-matriz" className="px-5 pt-5 pb-3 text-sm font-medium text-zinc-600 dark:text-zinc-400">
            Ingreso sin IGV {porCorte}, en soles · de mayor a menor
          </h2>
          {/* Matriz con scroll horizontal; la columna de la empresa queda fija */}
          <div className="relative overflow-x-auto border-t border-black/[.06] dark:border-white/[.08]">
            <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
              <caption className="sr-only">
                Ingresos sin IGV por empresa {porCorte}, {rango}
              </caption>
              <thead className="bg-zinc-50 dark:bg-zinc-900">
                <tr>
                  <th scope="col" className={`${thClass} sticky left-0 z-10 bg-zinc-50 dark:bg-zinc-900`}>
                    Empresa
                  </th>
                  {r.columnas.map((c) => (
                    <th key={c} scope="col" className={`${thClass} text-right`}>
                      {tituloPeriodo(c)}
                    </th>
                  ))}
                  <th scope="col" className={`${thClass} text-right`}>Ingreso</th>
                  <th scope="col" className={`${thClass} text-right`}>IGV</th>
                  <th scope="col" className={`${thClass} text-right`}>Total</th>
                  <th scope="col" className={`${thClass} text-right`}>Por cobrar</th>
                  <th scope="col" className={`${thClass} text-right`}>Facturas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
                {r.filas.map((f) => (
                  <tr key={f.empresaId} className="group hover:bg-zinc-50 dark:hover:bg-white/[.03]">
                    <th
                      scope="row"
                      className={`${tdClass} sticky left-0 max-w-[18rem] truncate bg-white text-left font-normal group-hover:bg-zinc-50 dark:bg-zinc-950 dark:group-hover:bg-zinc-900`}
                      title={`${f.razonSocial} — ${f.ruc}`}
                    >
                      {f.razonSocial}
                    </th>
                    {r.columnas.map((c) => (
                      <td key={c} className={`${tdClass} text-right tabular-nums text-zinc-700 dark:text-zinc-300`}>
                        {celda(f.porPeriodo[c] ?? 0)}
                      </td>
                    ))}
                    <td className={`${tdClass} text-right font-medium tabular-nums`}>{soles(f.ingreso)}</td>
                    <td className={`${tdClass} text-right tabular-nums text-zinc-600 dark:text-zinc-400`}>{soles(f.igv)}</td>
                    <td className={`${tdClass} text-right tabular-nums`}>{soles(f.total)}</td>
                    <td className={`${tdClass} text-right tabular-nums`}>{soles(f.porCobrar)}</td>
                    <td className={`${tdClass} text-right tabular-nums`}>{f.facturas}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-black/[.08] bg-zinc-50 font-semibold dark:border-white/[.12] dark:bg-zinc-900">
                <tr>
                  <th scope="row" className={`${tdClass} sticky left-0 bg-zinc-50 text-left dark:bg-zinc-900`}>
                    Total
                  </th>
                  {r.columnas.map((c) => (
                    <td key={c} className={`${tdClass} text-right tabular-nums`}>
                      {celda(r.totales.porPeriodo[c] ?? 0)}
                    </td>
                  ))}
                  <td className={`${tdClass} text-right tabular-nums`}>{soles(r.totales.ingreso)}</td>
                  <td className={`${tdClass} text-right tabular-nums`}>{soles(r.totales.igv)}</td>
                  <td className={`${tdClass} text-right tabular-nums`}>{soles(r.totales.total)}</td>
                  <td className={`${tdClass} text-right tabular-nums`}>{soles(r.totales.porCobrar)}</td>
                  <td className={`${tdClass} text-right tabular-nums`}>{r.totales.facturas}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
