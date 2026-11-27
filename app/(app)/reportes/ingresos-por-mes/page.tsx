import type { Metadata } from "next";
import { ReporteEncabezado } from "@/app/components/reporte-encabezado";
import StatTile from "@/app/components/stat-tile";
import { cardClass, tdClass, thClass } from "@/app/components/ui";
import { api } from "@/app/lib/api";
import { formatMonto } from "@/app/lib/facturas";
import { fechaLima, leerPeriodo, textoPeriodo } from "@/app/lib/periodo";
import ModulePage from "../../module-page";

export const metadata: Metadata = {
  title: "Ingresos por mes",
};

type Montos = {
  ingresoEquipos: number;
  ingresoPersonas: number;
  ingreso: number;
  igv: number;
  total: number;
  cobrado: number;
  porCobrar: number;
  facturas: number;
};

/** GET /reportes/ingresos-por-mes?desde&hasta — montos en soles, un fila por mes del periodo. */
type Reporte = { filas: Array<Montos & { mes: string }>; totales: Montos };

type SearchParams = Promise<{ desde?: string; hasta?: string; periodo?: string }>;

const RUTA = "/reportes/ingresos-por-mes";
const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];
/** "2026-11" → "Noviembre 2026" */
const nombreMes = (m: string) => {
  const nombre = MESES[Number(m.slice(5, 7)) - 1];
  return `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)} ${m.slice(0, 4)}`;
};
const soles = (monto: number) => formatMonto(monto, "PEN");
/** Un mes sin ingresos se muestra con guion para que resalten los que sí tienen. */
const celda = (v: number) => (v ? soles(v) : "—");

/** RF-40: ingresos (sin IGV) por mes de la factura, exportable a Excel. */
export default function IngresosPorMesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ModulePage
      modulo="reporte"
      title="Ingresos por mes"
      description="Ingreso sin IGV de cada mes de la factura, separado en OT de Equipos y de Personas, en soles."
    >
      <Reporte searchParams={searchParams} />
    </ModulePage>
  );
}

async function Reporte({ searchParams }: { searchParams: SearchParams }) {
  const hoy = fechaLima();
  // Por defecto el año actual: un reporte mensual de un solo mes dice poco
  const periodo = leerPeriodo(await searchParams, hoy, "anio");

  const query = new URLSearchParams();
  if (periodo.desde) query.set("desde", periodo.desde);
  if (periodo.hasta) query.set("hasta", periodo.hasta);
  const { filas, totales } = await api<Reporte>(`/reportes/ingresos-por-mes?${query}`);
  const rango = textoPeriodo(periodo.desde, periodo.hasta);
  const conIngreso = filas.filter((f) => f.ingreso > 0);
  const promedio = filas.length ? totales.ingreso / filas.length : 0;

  return (
    <div className="flex flex-col gap-4">
      <ReporteEncabezado ruta={RUTA} api="/api/reportes/ingresos-por-mes" periodo={periodo} hoy={hoy} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Ingreso sin IGV"
          value={soles(totales.ingreso)}
          nota={`${totales.facturas} ${totales.facturas === 1 ? "factura" : "facturas"} · ${rango}`}
        />
        <StatTile
          label="Promedio mensual"
          value={soles(promedio)}
          nota={`${filas.length} ${filas.length === 1 ? "mes" : "meses"} del periodo · ${conIngreso.length} con ingresos`}
        />
        <StatTile label="Cobrado" value={soles(totales.cobrado)} nota="Total con IGV de las facturas pagadas" />
        <StatTile label="Por cobrar" value={soles(totales.porCobrar)} nota="Total con IGV de las facturas no pagadas" />
      </div>

      <section aria-labelledby="titulo-meses" className={cardClass}>
        <h2 id="titulo-meses" className="px-5 pt-5 pb-3 text-sm font-medium text-zinc-600 dark:text-zinc-400">
          Ingresos por mes de la factura, en soles
        </h2>
        <div className="relative overflow-x-auto border-t border-black/[.06] dark:border-white/[.08]">
          <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
            <caption className="sr-only">Ingresos por mes, {rango}</caption>
            <thead className="bg-zinc-50/80 dark:bg-white/[.03]">
              <tr>
                <th scope="col" className={thClass}>Mes</th>
                <th scope="col" className={`${thClass} text-right`}>OT Equipos</th>
                <th scope="col" className={`${thClass} text-right`}>OT Personas</th>
                <th scope="col" className={`${thClass} text-right`}>Ingreso sin IGV</th>
                <th scope="col" className={`${thClass} text-right`}>IGV</th>
                <th scope="col" className={`${thClass} text-right`}>Total</th>
                <th scope="col" className={`${thClass} text-right`}>Cobrado</th>
                <th scope="col" className={`${thClass} text-right`}>Por cobrar</th>
                <th scope="col" className={`${thClass} text-right`}>Facturas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
              {filas.map((f) => (
                <tr key={f.mes} className={f.ingreso ? "hover:bg-zinc-50 dark:hover:bg-white/[.03]" : "text-zinc-500"}>
                  <th scope="row" className={`${tdClass} text-left font-normal`}>{nombreMes(f.mes)}</th>
                  <td className={`${tdClass} text-right tabular-nums`}>{celda(f.ingresoEquipos)}</td>
                  <td className={`${tdClass} text-right tabular-nums`}>{celda(f.ingresoPersonas)}</td>
                  <td className={`${tdClass} text-right font-medium tabular-nums`}>{celda(f.ingreso)}</td>
                  <td className={`${tdClass} text-right tabular-nums text-zinc-600 dark:text-zinc-400`}>{celda(f.igv)}</td>
                  <td className={`${tdClass} text-right tabular-nums`}>{celda(f.total)}</td>
                  <td className={`${tdClass} text-right tabular-nums`}>{celda(f.cobrado)}</td>
                  <td className={`${tdClass} text-right tabular-nums`}>{celda(f.porCobrar)}</td>
                  <td className={`${tdClass} text-right tabular-nums`}>{f.facturas || "—"}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-black/[.08] bg-zinc-50 font-semibold dark:border-white/[.12] dark:bg-zinc-900">
              <tr>
                <th scope="row" className={`${tdClass} text-left`}>Total</th>
                <td className={`${tdClass} text-right tabular-nums`}>{soles(totales.ingresoEquipos)}</td>
                <td className={`${tdClass} text-right tabular-nums`}>{soles(totales.ingresoPersonas)}</td>
                <td className={`${tdClass} text-right tabular-nums`}>{soles(totales.ingreso)}</td>
                <td className={`${tdClass} text-right tabular-nums`}>{soles(totales.igv)}</td>
                <td className={`${tdClass} text-right tabular-nums`}>{soles(totales.total)}</td>
                <td className={`${tdClass} text-right tabular-nums`}>{soles(totales.cobrado)}</td>
                <td className={`${tdClass} text-right tabular-nums`}>{soles(totales.porCobrar)}</td>
                <td className={`${tdClass} text-right tabular-nums`}>{totales.facturas}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
