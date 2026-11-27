import type { Metadata } from "next";
import Link from "next/link";
import FiltroPeriodo from "@/app/components/filtro-periodo";
import GraficoColumnasMes, { type PuntoMes } from "@/app/components/grafico-columnas-mes";
import PartesTile from "@/app/components/partes-tile";
import StatTile from "@/app/components/stat-tile";
import { cardClass } from "@/app/components/ui";
import { api } from "@/app/lib/api";
import { formatMonto, TIPO_OT_LABELS, type TipoOt } from "@/app/lib/facturas";
import { formatFechaHora } from "@/app/lib/ot";
import { fechaLima, leerPeriodo, queryDeRango, textoPeriodo } from "@/app/lib/periodo";
import ModulePage from "../module-page";

export const metadata: Metadata = {
  title: "Dashboard Facturación",
};

/** GET /dashboard-facturas/resumen?desde&hasta&tipo (por fecha de factura) */
type ResumenDashboardFacturas = {
  periodo: { desde: string | null; hasta: string | null };
  tipo: TipoOt | null;
  /** RF-DF-01: montos en soles (las facturas en USD, con su tipo de cambio). */
  resumen: { cantidad: number; cantidadDolares: number; subtotal: number; igv: number; total: number };
  /** RF-DF-03: por total en soles; cobrado = factura marcada como pagada. */
  cobranza: { cobrado: Grupo; porCobrar: Grupo };
  /** RF-DF-04: montos de detracción (en soles). */
  detraccion: { cantidad: number; monto: number; pagada: Grupo; pendiente: Grupo };
  /** RF-DF-05: un punto por mes del periodo (mes de la factura), en soles. */
  porMes: PuntoMes[];
  generadoEn: string;
};

type Grupo = { cantidad: number; monto: number };

/** "1 factura" / "3 facturas" */
const facturas = (n: number) => `${n} ${n === 1 ? "factura" : "facturas"}`;
const soles = (monto: number) => formatMonto(monto, "PEN");
/** "2026-08", "2026-11" -> "08/2026 – 11/2026" (o un solo mes). */
const rangoMeses = (desde: string, hasta: string) => {
  const f = (m: string) => `${m.slice(5, 7)}/${m.slice(0, 4)}`;
  return desde === hasta ? f(desde) : `${f(desde)} – ${f(hasta)}`;
};

type SearchParams = Promise<{ desde?: string; hasta?: string; periodo?: string; tipo?: string }>;

const RUTA = "/dashboard-facturas";

/** Dashboard de Facturación (sección 3.6.1 del requerimiento). Hoy: RF-DF-01 a RF-DF-05. */
export default function DashboardFacturasPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ModulePage
      modulo="dashboard_factura"
      title="Dashboard Facturación"
      description="Indicadores de las facturas registradas, en soles."
    >
      <Indicadores searchParams={searchParams} />
    </ModulePage>
  );
}

async function Indicadores({ searchParams }: { searchParams: SearchParams }) {
  const hoy = fechaLima();
  const params = await searchParams;
  const periodo = leerPeriodo(params, hoy);
  const tipo = params.tipo === "equipos" || params.tipo === "personas" ? params.tipo : undefined;

  const query = new URLSearchParams();
  if (periodo.desde) query.set("desde", periodo.desde);
  if (periodo.hasta) query.set("hasta", periodo.hasta);
  if (tipo) query.set("tipo", tipo);
  const { resumen: r, cobranza, detraccion, porMes, generadoEn } = await api<ResumenDashboardFacturas>(`/dashboard-facturas/resumen?${query}`);
  const rango = textoPeriodo(periodo.desde, periodo.hasta);
  const alcance = `${tipo ? `OT de ${TIPO_OT_LABELS[tipo]}` : "Todas las OT"} · ${rango}`;
  const conversion = r.cantidadDolares
    ? `Incluye ${r.cantidadDolares} ${r.cantidadDolares === 1 ? "factura en dólares convertida" : "facturas en dólares convertidas"} con su tipo de cambio`
    : "Montos en soles";

  return (
    <div className="flex flex-col gap-4">
      {/* RF-DF-02: periodo por fecha de factura y tipo de OT; se aplican a todo lo de abajo */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <FiltroPeriodo ruta={RUTA} periodo={periodo} hoy={hoy} conservar={{ tipo }} />
        <nav aria-label="Tipo de OT" className="flex gap-1 rounded-xl bg-black/[.04] p-1 dark:bg-white/[.06]">
          {([undefined, "equipos", "personas"] as const).map((t) => {
            const q = new URLSearchParams(queryDeRango(periodo.desde, periodo.hasta));
            if (t) q.set("tipo", t);
            return (
              <Link
                key={t ?? "todas"}
                href={`${RUTA}?${q}`}
                aria-current={tipo === t ? "true" : undefined}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  tipo === t
                    ? "bg-white text-[#0b2a5b] shadow-sm dark:bg-zinc-800 dark:text-blue-200"
                    : "text-zinc-600 hover:bg-black/[.04] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[.06] dark:hover:text-zinc-100"
                }`}
              >
                {t ? `OT ${TIPO_OT_LABELS[t]}` : "Todas"}
              </Link>
            );
          })}
        </nav>
      </div>
      {periodo.aviso && (
        <p
          role="status"
          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {periodo.aviso}
        </p>
      )}
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Facturas por fecha de factura: <span className="font-medium text-zinc-900 dark:text-zinc-100">{alcance}</span>
      </p>

      {/* RF-DF-01 */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Facturas"
          value={r.cantidad}
          nota={alcance}
          enlace={{ href: tipo ? `/facturas?tipo=${tipo}` : "/facturas", texto: "Ver facturas →" }}
        />
        <StatTile label="Subtotal" value={formatMonto(r.subtotal, "PEN")} nota="Sin IGV" />
        <StatTile label="IGV" value={formatMonto(r.igv, "PEN")} nota="18% del subtotal" />
        <StatTile label="Total facturado" value={formatMonto(r.total, "PEN")} nota={conversion} />
        {/* RF-DF-03 */}
        <PartesTile
          className="sm:col-span-2"
            label="Cobranza"
            resumen={`${soles(cobranza.porCobrar.monto)} por cobrar`}
            formato={soles}
            partes={[
              { clave: "cobrado", nombre: "Cobrado", valor: cobranza.cobrado.monto, detalle: facturas(cobranza.cobrado.cantidad) },
              { clave: "porCobrar", nombre: "Por cobrar", valor: cobranza.porCobrar.monto, detalle: facturas(cobranza.porCobrar.cantidad) },
            ]}
            nota="Por el total de cada factura · Cobrado: factura marcada como pagada"
          />
        {/* RF-DF-04 */}
        <PartesTile
          className="sm:col-span-2"
            label="Detracciones"
            resumen={
              detraccion.cantidad
                ? `${soles(detraccion.pendiente.monto)} pendiente`
                : "Sin detracciones"
            }
            formato={soles}
            partes={[
              { clave: "pagada", nombre: "Pagada", valor: detraccion.pagada.monto, detalle: facturas(detraccion.pagada.cantidad) },
              { clave: "pendiente", nombre: "Pendiente", valor: detraccion.pendiente.monto, detalle: facturas(detraccion.pendiente.cantidad) },
            ]}
            nota={`${facturas(detraccion.cantidad)} con detracción · Total ${soles(detraccion.monto)} (en soles)`}
          />
      </div>
      {/* RF-DF-05: a lo ancho, debajo de las tarjetas */}
      <section aria-labelledby="titulo-por-mes" className={`${cardClass} flex flex-col gap-3 p-5`}>
        <div>
          <h2 id="titulo-por-mes" className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
            Facturación por mes
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Por mes de la factura, en soles ·{" "}
            {porMes.length ? rangoMeses(porMes[0].mes, porMes[porMes.length - 1].mes) : rango}
          </p>
        </div>
        <GraficoColumnasMes puntos={porMes} descripcion={`Facturado y cobrado por mes, en soles, ${alcance}`} />
      </section>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">Actualizado: {formatFechaHora(generadoEn)}</p>
    </div>
  );
}
