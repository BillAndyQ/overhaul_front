import type { Metadata } from "next";
import Link from "next/link";
import { ReporteEncabezado, ReportePaginacion } from "@/app/components/reporte-encabezado";
import StatTile from "@/app/components/stat-tile";
import { cardClass, tdClass, thClass } from "@/app/components/ui";
import { api } from "@/app/lib/api";
import { formatMonto, type Moneda } from "@/app/lib/facturas";
import { formatFecha } from "@/app/lib/ot";
import { fechaLima, leerPeriodo, queryDeRango, textoPeriodo } from "@/app/lib/periodo";
import ModulePage from "../../module-page";

export const metadata: Metadata = {
  title: "Personas facturadas",
};

/** GET /reportes/personas-facturadas?desde&hasta&page&limit */
type PersonaFacturada = {
  fecha: string;
  facturaId: number;
  numeroFactura: string;
  moneda: Moneda;
  tipoCambio: number | null;
  otId: string;
  otCodigo: string;
  codigoCertificado: string;
  dni: string;
  apellidos: string;
  nombres: string;
  curso: string;
  fechaCurso: string;
  certificadora: string;
  aprobo: boolean;
  empresa: string;
  ruc: string;
  monto: number;
  igv: number;
  total: number;
  totalSoles: number;
  pagado: boolean;
};
type Reporte = {
  data: PersonaFacturada[];
  total: number;
  totales: { personas: number; facturas: number; monto: number; igv: number; total: number };
};

type SearchParams = Promise<{ desde?: string; hasta?: string; periodo?: string; page?: string }>;

const RUTA = "/reportes/personas-facturadas";
const POR_PAGINA = 50;
const soles = (monto: number) => formatMonto(monto, "PEN");

/** RF-38: personas facturadas en un periodo (por fecha de factura), exportable a Excel. */
export default function PersonasFacturadasPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ModulePage
      modulo="reporte"
      title="Personas facturadas"
      description="Cada participante incluido en una factura del periodo (una certificación), por fecha de factura."
    >
      <Reporte searchParams={searchParams} />
    </ModulePage>
  );
}

async function Reporte({ searchParams }: { searchParams: SearchParams }) {
  const hoy = fechaLima();
  const params = await searchParams;
  const periodo = leerPeriodo(params, hoy);
  const page = Math.max(1, Number(params.page) || 1);

  const query = new URLSearchParams({ page: String(page), limit: String(POR_PAGINA) });
  if (periodo.desde) query.set("desde", periodo.desde);
  if (periodo.hasta) query.set("hasta", periodo.hasta);
  const { data, total, totales } = await api<Reporte>(`/reportes/personas-facturadas?${query}`);
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const rango = textoPeriodo(periodo.desde, periodo.hasta);

  return (
    <div className="flex flex-col gap-4">
      <ReporteEncabezado ruta={RUTA} api="/api/reportes/personas-facturadas" periodo={periodo} hoy={hoy} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Personas facturadas"
          value={totales.personas}
          nota={`En ${totales.facturas} ${totales.facturas === 1 ? "factura" : "facturas"} · ${rango}`}
        />
        <StatTile label="Monto sin IGV" value={soles(totales.monto)} nota="En soles" />
        <StatTile label="IGV" value={soles(totales.igv)} nota="18% por persona" />
        <StatTile label="Total" value={soles(totales.total)} nota="En soles (USD con el tipo de cambio de cada factura)" />
      </div>

      {total === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">No hay personas facturadas en este periodo</p>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Pruebe con otro rango de fechas.</p>
        </div>
      ) : (
        <>
          <div className={`${cardClass} relative overflow-x-auto`}>
            <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
              <caption className="sr-only">Personas facturadas, {rango}</caption>
              <thead className="bg-zinc-50/80 dark:bg-white/[.03]">
                <tr>
                  <th scope="col" className={thClass}>Fecha</th>
                  <th scope="col" className={thClass}>N° factura</th>
                  <th scope="col" className={thClass}>Certificado</th>
                  <th scope="col" className={thClass}>DNI</th>
                  <th scope="col" className={thClass}>Participante</th>
                  <th scope="col" className={thClass}>Curso</th>
                  <th scope="col" className={thClass}>Aprobó</th>
                  <th scope="col" className={thClass}>Empresa</th>
                  <th scope="col" className={`${thClass} text-right`}>Monto sin IGV</th>
                  <th scope="col" className={`${thClass} text-right`}>Total</th>
                  <th scope="col" className={`${thClass} text-right`}>Total en soles</th>
                  <th scope="col" className={thClass}>Pagado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
                {data.map((f) => (
                  <tr key={`${f.facturaId}-${f.codigoCertificado}`} className="hover:bg-zinc-50 dark:hover:bg-white/[.03]">
                    <td className={`${tdClass} tabular-nums`}>{formatFecha(f.fecha)}</td>
                    <td className={tdClass}>
                      <Link
                        href={`/facturas/${f.facturaId}`}
                        className="font-mono font-medium text-[#0b2a5b] hover:underline dark:text-blue-300"
                      >
                        {f.numeroFactura}
                      </Link>
                    </td>
                    <td className={`${tdClass} font-mono text-xs`}>{f.codigoCertificado}</td>
                    <td className={`${tdClass} font-mono`}>{f.dni}</td>
                    <td className={`${tdClass} max-w-[14rem] truncate`} title={`${f.apellidos}, ${f.nombres}`}>
                      {f.apellidos}, {f.nombres}
                    </td>
                    <td className={`${tdClass} max-w-[14rem] truncate`} title={`${f.curso} · ${formatFecha(f.fechaCurso)} · ${f.certificadora}`}>
                      {f.curso}
                    </td>
                    <td className={tdClass}>{f.aprobo ? "Sí" : "No"}</td>
                    <td className={`${tdClass} max-w-[14rem] truncate`} title={`${f.empresa} — ${f.ruc}`}>
                      {f.empresa}
                    </td>
                    <td className={`${tdClass} text-right tabular-nums`}>{formatMonto(f.monto, f.moneda)}</td>
                    <td className={`${tdClass} text-right tabular-nums`}>{formatMonto(f.total, f.moneda)}</td>
                    <td className={`${tdClass} text-right font-medium tabular-nums`}>{soles(f.totalSoles)}</td>
                    <td className={tdClass}>{f.pagado ? "Sí" : "No"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ReportePaginacion
            ruta={RUTA}
            rangoQuery={queryDeRango(periodo.desde, periodo.hasta)}
            page={page}
            totalPaginas={totalPaginas}
            total={total}
            unidad={["persona", "personas"]}
          />
        </>
      )}
    </div>
  );
}
