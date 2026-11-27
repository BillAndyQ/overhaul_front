import type { Metadata } from "next";
import Link from "next/link";
import FiltroPeriodo from "@/app/components/filtro-periodo";
import StatTile from "@/app/components/stat-tile";
import { cardClass, primaryButtonClass, secondaryButtonClass, tdClass, thClass } from "@/app/components/ui";
import { api } from "@/app/lib/api";
import { formatMonto, type Moneda } from "@/app/lib/facturas";
import { formatFecha, TIPO_SERVICIO_LABELS, type TipoServicio } from "@/app/lib/ot";
import { fechaLima, leerPeriodo, queryDeRango, textoPeriodo } from "@/app/lib/periodo";
import ModulePage from "../../module-page";

export const metadata: Metadata = {
  title: "Equipos facturados",
};

/** GET /reportes/equipos-facturados?desde&hasta&page&limit */
type EquipoFacturado = {
  fecha: string;
  facturaId: number;
  numeroFactura: string;
  moneda: Moneda;
  tipoCambio: number | null;
  otId: string;
  otCodigo: string;
  codigoEquipo: string;
  placa: string;
  tipoServicio: TipoServicio;
  certificadora: string;
  empresa: string;
  ruc: string;
  monto: number;
  igv: number;
  total: number;
  totalSoles: number;
  pagado: boolean;
};
type Reporte = {
  data: EquipoFacturado[];
  total: number;
  totales: { equipos: number; facturas: number; monto: number; igv: number; total: number };
};

type SearchParams = Promise<{ desde?: string; hasta?: string; periodo?: string; page?: string }>;

const RUTA = "/reportes/equipos-facturados";
const POR_PAGINA = 50;
const soles = (monto: number) => formatMonto(monto, "PEN");

/** RF-37: equipos facturados en un periodo (por fecha de factura), exportable a Excel. */
export default function EquiposFacturadosPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ModulePage
      modulo="reporte"
      title="Equipos facturados"
      description="Cada equipo incluido en una factura del periodo, por fecha de factura."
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
  const { data, total, totales } = await api<Reporte>(`/reportes/equipos-facturados?${query}`);
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const rango = textoPeriodo(periodo.desde, periodo.hasta);
  const rangoQuery = queryDeRango(periodo.desde, periodo.hasta);
  // El Excel trae todas las filas del periodo (no solo esta página)
  const excel = `/api/reportes/equipos-facturados/excel?${new URLSearchParams(
    Object.entries({ desde: periodo.desde, hasta: periodo.hasta }).filter((par): par is [string, string] => Boolean(par[1])),
  )}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <FiltroPeriodo ruta={RUTA} periodo={periodo} hoy={hoy} />
        {/* Enlace de descarga normal: funciona sin JavaScript; el navegador guarda el .xlsx */}
        <a href={excel} download className={primaryButtonClass}>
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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Equipos facturados" value={totales.equipos} nota={`En ${totales.facturas} ${totales.facturas === 1 ? "factura" : "facturas"} · ${rango}`} />
        <StatTile label="Monto sin IGV" value={soles(totales.monto)} nota="En soles" />
        <StatTile label="IGV" value={soles(totales.igv)} nota="18% por equipo" />
        <StatTile label="Total" value={soles(totales.total)} nota="En soles (USD con el tipo de cambio de cada factura)" />
      </div>

      {total === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">No hay equipos facturados en este periodo</p>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Pruebe con otro rango de fechas.</p>
        </div>
      ) : (
        <>
          <div className={`${cardClass} relative overflow-x-auto`}>
            <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
              <caption className="sr-only">Equipos facturados, {rango}</caption>
              <thead className="bg-zinc-50/80 dark:bg-white/[.03]">
                <tr>
                  <th scope="col" className={thClass}>Fecha</th>
                  <th scope="col" className={thClass}>N° factura</th>
                  <th scope="col" className={thClass}>Equipo</th>
                  <th scope="col" className={thClass}>Placa</th>
                  <th scope="col" className={thClass}>Servicio</th>
                  <th scope="col" className={thClass}>Certificadora</th>
                  <th scope="col" className={thClass}>Empresa</th>
                  <th scope="col" className={`${thClass} text-right`}>Monto sin IGV</th>
                  <th scope="col" className={`${thClass} text-right`}>Total</th>
                  <th scope="col" className={`${thClass} text-right`}>Total en soles</th>
                  <th scope="col" className={thClass}>Pagado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
                {data.map((f) => (
                  <tr key={`${f.facturaId}-${f.codigoEquipo}`} className="hover:bg-zinc-50 dark:hover:bg-white/[.03]">
                    <td className={`${tdClass} tabular-nums`}>{formatFecha(f.fecha)}</td>
                    <td className={tdClass}>
                      <Link
                        href={`/facturas/${f.facturaId}`}
                        className="font-mono font-medium text-[#0b2a5b] hover:underline dark:text-blue-300"
                      >
                        {f.numeroFactura}
                      </Link>
                    </td>
                    <td className={`${tdClass} font-mono text-xs`}>{f.codigoEquipo}</td>
                    <td className={`${tdClass} font-mono`}>{f.placa}</td>
                    <td className={tdClass}>{TIPO_SERVICIO_LABELS[f.tipoServicio] ?? f.tipoServicio}</td>
                    <td className={tdClass}>{f.certificadora}</td>
                    <td className={`${tdClass} max-w-[16rem] truncate`} title={`${f.empresa} — ${f.ruc}`}>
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

          <nav aria-label="Paginación" className="flex items-center justify-between text-sm text-zinc-600 dark:text-zinc-400">
            <span>
              {total} {total === 1 ? "equipo" : "equipos"} · página {page} de {totalPaginas}
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link href={`${RUTA}?${rangoQuery}&page=${page - 1}`} className={secondaryButtonClass}>
                  Anterior
                </Link>
              )}
              {page < totalPaginas && (
                <Link href={`${RUTA}?${rangoQuery}&page=${page + 1}`} className={secondaryButtonClass}>
                  Siguiente
                </Link>
              )}
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
