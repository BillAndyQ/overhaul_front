import type { Metadata } from "next";
import { CorteNav, type Corte, MatrizIngresos, type MontosIngreso } from "@/app/components/matriz-ingresos";
import { ReporteEncabezado } from "@/app/components/reporte-encabezado";
import StatTile from "@/app/components/stat-tile";
import { cardClass } from "@/app/components/ui";
import { api } from "@/app/lib/api";
import { formatMonto } from "@/app/lib/facturas";
import { fechaLima, leerPeriodo, textoPeriodo } from "@/app/lib/periodo";
import ModulePage from "../../module-page";

export const metadata: Metadata = {
  title: "Ingresos por certificadora",
};

type Montos = MontosIngreso & { facturas: number; items: number };

/** GET /reportes/ingresos-por-certificadora?desde&hasta&corte — montos en soles, por ítem facturado. */
type Reporte = {
  corte: Corte;
  columnas: string[];
  filas: Array<Montos & { clave: string; nombre: string; porPeriodo: Record<string, number> }>;
  totales: Montos & { porPeriodo: Record<string, number> };
};

type SearchParams = Promise<{ desde?: string; hasta?: string; periodo?: string; corte?: string }>;

const RUTA = "/reportes/ingresos-por-certificadora";
const soles = (monto: number) => formatMonto(monto, "PEN");

/** RF-42: ingresos (sin IGV) por certificadora, por mes o por año, exportable a Excel. */
export default function IngresosPorCertificadoraPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ModulePage
      modulo="reporte"
      title="Ingresos por certificadora"
      description="Ingreso sin IGV de cada certificadora según el detalle de las facturas, en soles: en OT de Equipos, la del equipo; en OT de Personas, la de la OT."
    >
      <Reporte searchParams={searchParams} />
    </ModulePage>
  );
}

async function Reporte({ searchParams }: { searchParams: SearchParams }) {
  const hoy = fechaLima();
  const params = await searchParams;
  const periodo = leerPeriodo(params, hoy, "anio");
  const corte: Corte = params.corte === "anio" ? "anio" : "mes";

  const query = new URLSearchParams({ corte });
  if (periodo.desde) query.set("desde", periodo.desde);
  if (periodo.hasta) query.set("hasta", periodo.hasta);
  const r = await api<Reporte>(`/reportes/ingresos-por-certificadora?${query}`);
  const rango = textoPeriodo(periodo.desde, periodo.hasta);
  const porCorte = corte === "mes" ? "por mes" : "por año";
  const principal = r.filas[0];

  return (
    <div className="flex flex-col gap-4">
      <ReporteEncabezado ruta={RUTA} api="/api/reportes/ingresos-por-certificadora" periodo={periodo} hoy={hoy} conservar={{ corte }}>
        <CorteNav ruta={RUTA} periodo={periodo} corte={corte} />
      </ReporteEncabezado>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Ingreso sin IGV"
          value={soles(r.totales.ingreso)}
          nota={`${r.totales.items} ${r.totales.items === 1 ? "ítem facturado" : "ítems facturados"} · ${rango}`}
        />
        <StatTile
          label="Certificadora con más ingreso"
          value={principal ? principal.nombre : "—"}
          nota={principal ? `${soles(principal.ingreso)} (${Math.round((principal.ingreso / (r.totales.ingreso || 1)) * 100)}% del total)` : "Sin facturas en el periodo"}
        />
        <StatTile label="Cobrado" value={soles(r.totales.cobrado)} nota="Total con IGV de los ítems de facturas pagadas" />
        <StatTile label="Por cobrar" value={soles(r.totales.porCobrar)} nota="Total con IGV de los ítems de facturas no pagadas" />
      </div>

      {r.filas.length === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">No hay facturas en este periodo</p>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Pruebe con otro rango de fechas.</p>
        </div>
      ) : (
        <MatrizIngresos
          titulo={`Ingreso sin IGV ${porCorte}, en soles · de mayor a menor`}
          descripcion={`Ingresos sin IGV por certificadora ${porCorte}, ${rango}`}
          encabezado="Certificadora"
          etiquetaCuenta="Ítems"
          columnas={r.columnas}
          filas={r.filas.map((f) => ({ ...f, cuenta: f.items }))}
          totales={{ ...r.totales, cuenta: r.totales.items }}
        />
      )}
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        El ingreso y el IGV se calculan por ítem (18% de cada uno); en facturas en dólares el total puede diferir en
        céntimos del reporte por empresa, que redondea por factura.
      </p>
    </div>
  );
}
