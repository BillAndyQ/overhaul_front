import type { Metadata } from "next";
import Link from "next/link";
import { ReporteEncabezado, ReportePaginacion } from "@/app/components/reporte-encabezado";
import StatTile from "@/app/components/stat-tile";
import { cardClass, inputClass, secondaryButtonClass, tdClass, thClass } from "@/app/components/ui";
import { api } from "@/app/lib/api";
import { formatMonto } from "@/app/lib/facturas";
import { formatFecha, TIPO_SERVICIO_LABELS, type TipoServicio } from "@/app/lib/ot";
import { fechaLima, leerPeriodo, queryDeRango, textoPeriodo } from "@/app/lib/periodo";
import ModulePage from "../module-page";

export const metadata: Metadata = {
  title: "Seguimiento facturación",
};

type Estado = "todas" | "pendientes" | "sin-facturar" | "por-cobrar" | "detraccion";
type EstadoDetraccion = "no_aplica" | "pendiente" | "pagada";

/**
 * GET /seguimiento-facturacion — una fila por equipo atendido, facturado o no (como la hoja del
 * Gerente). Los datos de factura y los montos son null mientras no esté facturado.
 */
type Fila = {
  equipoId: string;
  codigoEquipo: string;
  otId: string;
  otCodigo: string;
  empresa: string;
  ruc: string;
  fechaServicio: string;
  tipoUnidad: string;
  placa: string;
  tipoServicio: TipoServicio;
  facturado: boolean;
  facturaId: number | null;
  numeroFactura: string | null;
  fechaFactura: string | null;
  dias: number;
  diasDesde: "factura" | "servicio";
  sinIgv: number | null;
  igv: number | null;
  total: number | null;
  totalDolares: number | null;
  detraccion: number | null;
  pagado: boolean | null;
  estadoDetraccion: EstadoDetraccion | null;
};
type Respuesta = {
  data: Fila[];
  total: number;
  totales: {
    equipos: number;
    sinFacturar: number;
    facturas: number;
    total: number;
    porCobrar: number;
    detraccionPendiente: number;
    facturasDetraccionPendiente: number;
  };
};

type SearchParams = Promise<{ desde?: string; hasta?: string; periodo?: string; estado?: string; q?: string; page?: string }>;

const RUTA = "/seguimiento-facturacion";
const POR_PAGINA = 50;
const ESTADOS: Array<{ id: Estado; texto: string }> = [
  { id: "todas", texto: "Todos" },
  { id: "pendientes", texto: "Pendientes" },
  { id: "sin-facturar", texto: "Sin facturar" },
  { id: "por-cobrar", texto: "Por cobrar" },
  { id: "detraccion", texto: "Detracción pendiente" },
];
const soles = (monto: number) => formatMonto(monto, "PEN");
const monto = (v: number | null) => (v === null ? "—" : soles(v));

const etiqueta = "inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset";
const ok = "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-400/20";
const pendiente = "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-950/40 dark:text-red-300 dark:ring-red-400/20";
const neutro = "bg-zinc-100 text-zinc-600 ring-zinc-500/20 dark:bg-white/[.06] dark:text-zinc-300 dark:ring-white/10";

function SiNo({ valor }: { valor: boolean | null }) {
  if (valor === null) return <span className="text-zinc-400">—</span>;
  return <span className={`${etiqueta} ${valor ? ok : pendiente}`}>{valor ? "Sí" : "No"}</span>;
}

function PagoDetraccion({ estado }: { estado: EstadoDetraccion | null }) {
  if (estado === null) return <span className="text-zinc-400">—</span>;
  if (estado === "no_aplica") return <span className={`${etiqueta} ${neutro}`}>No aplica</span>;
  return (
    <span className={`${etiqueta} ${estado === "pagada" ? ok : pendiente}`}>
      {estado === "pagada" ? "Pagada" : "Falta pagar"}
    </span>
  );
}

/**
 * Seguimiento facturación (hoja que usaba el Gerente, `entregable/analisis-vista-gerente.md`): todos
 * los equipos atendidos, con las columnas de la hoja en su orden. Por ahora la ve el Contador.
 */
export default function SeguimientoFacturacionPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ModulePage
      modulo="seguimiento_factura"
      description="Cada equipo atendido, facturado o no, con su factura, su pago, su detracción y los días transcurridos."
    >
      <Seguimiento searchParams={searchParams} />
    </ModulePage>
  );
}

async function Seguimiento({ searchParams }: { searchParams: SearchParams }) {
  const hoy = fechaLima();
  const params = await searchParams;
  // Lo pendiente puede ser antiguo: por defecto, todas las fechas
  const periodo = leerPeriodo(params, hoy, "todo");
  const estado: Estado = ESTADOS.some((e) => e.id === params.estado) ? (params.estado as Estado) : "todas";
  const page = Math.max(1, Number(params.page) || 1);
  const q = (params.q ?? "").trim().slice(0, 50);

  const query = new URLSearchParams({ estado, page: String(page), limit: String(POR_PAGINA) });
  if (q) query.set("q", q);
  if (periodo.desde) query.set("desde", periodo.desde);
  if (periodo.hasta) query.set("hasta", periodo.hasta);
  const { data, total, totales } = await api<Respuesta>(`/seguimiento-facturacion?${query}`);
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const rango = textoPeriodo(periodo.desde, periodo.hasta);
  const rangoQuery = queryDeRango(periodo.desde, periodo.hasta);
  const busquedaQuery = q ? `&${new URLSearchParams({ q })}` : "";
  const enlace = (e: Estado, texto: string) =>
    estado !== e ? { href: `${RUTA}?${rangoQuery}&estado=${e}`, texto } : undefined;

  return (
    <div className="flex flex-col gap-4">
      <ReporteEncabezado ruta={RUTA} api="/api/seguimiento-facturacion" periodo={periodo} hoy={hoy} conservar={{ estado, q: q || undefined }}>
        <nav aria-label="Estado" className="flex flex-wrap gap-1 rounded-xl bg-black/[.04] p-1 dark:bg-white/[.06]">
          {ESTADOS.map((e) => (
            <Link
              key={e.id}
              href={`${RUTA}?${rangoQuery}&estado=${e.id}${busquedaQuery}`}
              aria-current={estado === e.id ? "true" : undefined}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                estado === e.id
                  ? "bg-white text-[#0b2a5b] shadow-sm dark:bg-zinc-800 dark:text-blue-200"
                  : "text-zinc-600 hover:bg-black/[.04] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[.06] dark:hover:text-zinc-100"
              }`}
            >
              {e.texto}
            </Link>
          ))}
        </nav>
      </ReporteEncabezado>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Equipos por fecha de servicio: <span className="font-medium text-zinc-900 dark:text-zinc-100">{rango}</span>
      </p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Sin facturar"
          value={totales.sinFacturar}
          nota={`${totales.sinFacturar === 1 ? "Equipo atendido" : "Equipos atendidos"} que aún no están en una factura`}
          enlace={enlace("sin-facturar", "Ver sin facturar →")}
        />
        <StatTile
          label="Por cobrar"
          value={soles(totales.porCobrar)}
          nota="Total con IGV de los equipos en facturas no pagadas"
          enlace={enlace("por-cobrar", "Ver por cobrar →")}
        />
        <StatTile
          label="Detracción pendiente"
          value={soles(totales.detraccionPendiente)}
          nota={`${totales.facturasDetraccionPendiente} ${totales.facturasDetraccionPendiente === 1 ? "factura" : "facturas"} con la detracción por pagar`}
          enlace={enlace("detraccion", "Ver detracciones →")}
        />
        <StatTile
          label="Equipos"
          value={totales.equipos}
          nota={`${soles(totales.total)} facturado (con IGV) en ${totales.facturas} ${totales.facturas === 1 ? "factura" : "facturas"}`}
        />
      </div>

      {/* Búsqueda: filtra la tabla y el Excel; las tarjetas siguen siendo las del periodo y el estado */}
      <form action={RUTA} role="search" className="flex flex-wrap items-center gap-2">
        {Object.entries({ ...Object.fromEntries(new URLSearchParams(rangoQuery)), estado }).map(([nombre, valor]) => (
          <input key={nombre} type="hidden" name={nombre} value={valor} />
        ))}
        <label htmlFor="q" className="sr-only">
          Buscar por N° OT, placa, equipo o factura
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={50}
          placeholder="N° OT, placa, equipo o factura"
          className={inputClass.replace("h-10 w-full", "h-9 w-full sm:w-80")}
        />
        <button type="submit" className={secondaryButtonClass.replace("h-10", "h-9")}>
          Buscar
        </button>
        {q && (
          <Link
            href={`${RUTA}?${rangoQuery}&estado=${estado}`}
            className="text-sm font-medium text-[#0b2a5b] hover:underline dark:text-blue-300"
          >
            Limpiar búsqueda
          </Link>
        )}
      </form>

      {total === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
            {q
              ? `Ningún equipo coincide con «${q}»`
              : estado === "todas"
                ? "No hay equipos atendidos en este periodo"
                : "No hay pendientes en este periodo"}
          </p>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {q ? "Revise el texto o busque en todos los estados y fechas." : "Pruebe con otro rango de fechas o estado."}
          </p>
        </div>
      ) : (
        <>
          {/* Columnas en el orden de la hoja del Gerente (SOCIO, pendiente de la duda A) */}
          <div className={`${cardClass} relative overflow-x-auto`}>
            <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
              <caption className="sr-only">Seguimiento de facturación por equipo, {rango}</caption>
              <thead className="bg-zinc-50/80 dark:bg-white/[.03]">
                <tr>
                  <th scope="col" className={thClass}>Empresa</th>
                  <th scope="col" className={thClass}>F. servicio</th>
                  <th scope="col" className={thClass}>Tipo unidad</th>
                  <th scope="col" className={thClass}>Placa</th>
                  <th scope="col" className={thClass}>F. facturación</th>
                  <th scope="col" className={thClass}>Área</th>
                  <th scope="col" className={thClass}>N° factura</th>
                  <th scope="col" className={`${thClass} text-right`}>Días transc.</th>
                  <th scope="col" className={`${thClass} text-right`}>S/ sin IGV</th>
                  <th scope="col" className={`${thClass} text-right`}>S/ + IGV</th>
                  <th scope="col" className={`${thClass} text-right`}>IGV a pagar</th>
                  <th scope="col" className={`${thClass} text-right`}>Detracción</th>
                  <th scope="col" className={thClass}>¿Se facturó?</th>
                  <th scope="col" className={thClass}>¿Ya pagó?</th>
                  <th scope="col" className={thClass}>Pago detracción</th>
                  <th scope="col" className={`${thClass} text-right`}>En dólares</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
                {data.map((f) => (
                  <tr key={f.equipoId} className="hover:bg-zinc-50 dark:hover:bg-white/[.03]">
                    <td className={`${tdClass} max-w-[14rem] truncate`} title={`${f.empresa} — ${f.ruc}`}>
                      {f.empresa}
                    </td>
                    <td className={`${tdClass} tabular-nums`}>{formatFecha(f.fechaServicio)}</td>
                    <td className={`${tdClass} max-w-[12rem] truncate`} title={f.tipoUnidad}>
                      {f.tipoUnidad}
                    </td>
                    <td className={tdClass}>
                      <Link
                        href={`/ot-equipos/${f.otId}`}
                        title={`${f.codigoEquipo} · OT ${f.otCodigo}`}
                        className="font-mono text-[#0b2a5b] hover:underline dark:text-blue-300"
                      >
                        {f.placa}
                      </Link>
                    </td>
                    <td className={`${tdClass} tabular-nums`}>{f.fechaFactura ? formatFecha(f.fechaFactura) : "—"}</td>
                    <td className={tdClass}>{TIPO_SERVICIO_LABELS[f.tipoServicio] ?? f.tipoServicio}</td>
                    <td className={tdClass}>
                      {f.facturaId ? (
                        <Link
                          href={`/facturas/${f.facturaId}`}
                          className="font-mono font-medium text-[#0b2a5b] hover:underline dark:text-blue-300"
                        >
                          {f.numeroFactura}
                        </Link>
                      ) : (
                        <span className="text-zinc-400">—</span>
                      )}
                    </td>
                    <td
                      className={`${tdClass} text-right tabular-nums`}
                      title={f.diasDesde === "factura" ? "Días desde la factura" : "Días desde el servicio (sin facturar)"}
                    >
                      {f.dias}
                    </td>
                    <td className={`${tdClass} text-right tabular-nums`}>{monto(f.sinIgv)}</td>
                    <td className={`${tdClass} text-right font-medium tabular-nums`}>{monto(f.total)}</td>
                    <td className={`${tdClass} text-right tabular-nums text-zinc-600 dark:text-zinc-400`}>{monto(f.igv)}</td>
                    <td className={`${tdClass} text-right tabular-nums`}>{monto(f.detraccion)}</td>
                    <td className={tdClass}>
                      <SiNo valor={f.facturado} />
                    </td>
                    <td className={tdClass}>
                      <SiNo valor={f.pagado} />
                    </td>
                    <td className={tdClass}>
                      <PagoDetraccion estado={f.estadoDetraccion} />
                    </td>
                    <td className={`${tdClass} text-right tabular-nums`}>
                      {f.totalDolares === null ? "—" : formatMonto(f.totalDolares, "USD")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ReportePaginacion
            ruta={RUTA}
            rangoQuery={`${rangoQuery}&estado=${estado}${busquedaQuery}`}
            page={page}
            totalPaginas={totalPaginas}
            total={total}
            unidad={["equipo", "equipos"]}
          />
        </>
      )}
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Días transcurridos: desde la factura o, si el equipo no está facturado, desde el servicio. Si una factura tiene
        varios equipos, su detracción se reparte entre ellos según el monto de cada uno.
      </p>
    </div>
  );
}
