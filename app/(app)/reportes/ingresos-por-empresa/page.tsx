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
  title: "Ingresos por empresa",
};

type Montos = MontosIngreso & { facturas: number };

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
const soles = (monto: number) => formatMonto(monto, "PEN");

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
        <CorteNav ruta={RUTA} periodo={periodo} corte={corte} />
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
        <MatrizIngresos
          titulo={`Ingreso sin IGV ${porCorte}, en soles · de mayor a menor`}
          descripcion={`Ingresos sin IGV por empresa ${porCorte}, ${rango}`}
          encabezado="Empresa"
          etiquetaCuenta="Facturas"
          columnas={r.columnas}
          filas={r.filas.map((f) => ({ ...f, clave: f.empresaId, nombre: f.razonSocial, detalle: f.ruc, cuenta: f.facturas }))}
          totales={{ ...r.totales, cuenta: r.totales.facturas }}
        />
      )}
    </div>
  );
}
