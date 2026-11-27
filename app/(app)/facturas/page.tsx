import type { Metadata } from "next";
import Link from "next/link";
import { cardClass, inputClass, secondaryButtonClass, tdClass, thClass } from "@/app/components/ui";
import { api } from "@/app/lib/api";
import { type FacturaResumen, formatMonto, TIPO_OT_LABELS, type TipoOt } from "@/app/lib/facturas";
import { formatFecha, type Paginado } from "@/app/lib/ot";
import ModulePage from "../module-page";
import EstadoFactura from "./estado-factura";

export const metadata: Metadata = {
  title: "Facturas",
};

const POR_PAGINA = 20;

type SearchParams = Promise<{ page?: string; tipo?: string; q?: string }>;

export default function FacturasPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ModulePage modulo="factura" nuevo={{ href: "/facturas/nueva", label: "Nueva factura" }}>
      <Listado searchParams={searchParams} />
    </ModulePage>
  );
}

/** Enlace del listado conservando los filtros. */
function href(tipo: TipoOt | undefined, q: string, page = 1) {
  const sp = new URLSearchParams();
  if (tipo) sp.set("tipo", tipo);
  if (q) sp.set("q", q);
  if (page > 1) sp.set("page", String(page));
  const s = sp.toString();
  return s ? `/facturas?${s}` : "/facturas";
}

async function Listado({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const tipo = params.tipo === "equipos" || params.tipo === "personas" ? params.tipo : undefined;
  const q = (params.q ?? "").trim().slice(0, 50);

  const query = new URLSearchParams({ page: String(page), limit: String(POR_PAGINA) });
  if (tipo) query.set("tipo", tipo);
  if (q) query.set("q", q);
  const { data, total } = await api<Paginado<FacturaResumen>>(`/facturas?${query}`);
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  return (
    <div className="flex flex-col gap-4">
      {/* RF-29: filtro por tipo de OT · búsqueda por N° de factura, N° OT, empresa o RUC */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <nav aria-label="Tipo de OT" className="flex gap-1 rounded-xl bg-black/[.04] p-1 dark:bg-white/[.06]">
          {([undefined, "equipos", "personas"] as const).map((t) => (
            <Link
              key={t ?? "todas"}
              href={href(t, q)}
              aria-current={tipo === t ? "true" : undefined}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                tipo === t
                  ? "bg-white text-[#0b2a5b] shadow-sm dark:bg-zinc-800 dark:text-blue-200"
                  : "text-zinc-600 hover:bg-black/[.04] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[.06] dark:hover:text-zinc-100"
              }`}
            >
              {t ? `OT ${TIPO_OT_LABELS[t]}` : "Todas"}
            </Link>
          ))}
        </nav>
        <form action="/facturas" className="flex gap-2">
          {tipo && <input type="hidden" name="tipo" value={tipo} />}
          <label htmlFor="q" className="sr-only">
            Buscar facturas
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="N° factura, N° OT, empresa o RUC"
            className={`${inputClass.replace("h-10 w-full", "h-9 w-72")}`}
          />
          <button type="submit" className={secondaryButtonClass.replace("h-10", "h-9")}>
            Buscar
          </button>
        </form>
      </div>

      {total === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
            {q || tipo ? "No hay facturas que coincidan" : "Aún no hay facturas"}
          </p>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Las facturas registradas aparecerán aquí.</p>
        </div>
      ) : (
        <>
          <div className={`${cardClass} relative overflow-x-auto`}>
            <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
              <thead className="bg-zinc-50/80 dark:bg-white/[.03]">
                <tr>
                  <th scope="col" className={thClass}>N° factura</th>
                  <th scope="col" className={thClass}>Fecha</th>
                  <th scope="col" className={thClass}>N° OT</th>
                  <th scope="col" className={thClass}>Tipo</th>
                  <th scope="col" className={thClass}>Empresa</th>
                  <th scope="col" className={`${thClass} text-right`}>Ítems</th>
                  <th scope="col" className={`${thClass} text-right`}>Total</th>
                  <th scope="col" className={`${thClass} text-right`}>Detracción</th>
                  <th scope="col" className={thClass}>Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
                {data.map((f) => (
                  <tr key={f.id} className="transition-colors hover:bg-zinc-50 dark:hover:bg-white/[.03]">
                    <td className={tdClass}>
                      <Link
                        href={`/facturas/${f.id}`}
                        className="font-mono font-medium text-[#0b2a5b] hover:underline dark:text-blue-300"
                      >
                        {f.numero}
                      </Link>
                    </td>
                    <td className={`${tdClass} tabular-nums`}>{formatFecha(f.fecha)}</td>
                    {/* RF-28: N° OT relacionado */}
                    <td className={`${tdClass} font-mono text-xs`}>{f.ot.codigo}</td>
                    <td className={tdClass}>{TIPO_OT_LABELS[f.ot.tipo]}</td>
                    <td
                      className={`${tdClass} max-w-[16rem] truncate`}
                      title={`${f.ot.empresa?.razonSocial} — ${f.ot.empresa?.ruc}`}
                    >
                      {f.ot.empresa?.razonSocial}
                    </td>
                    <td className={`${tdClass} text-right tabular-nums`}>{f.cantidadItems}</td>
                    <td className={`${tdClass} text-right font-medium tabular-nums`}>{formatMonto(f.total, f.moneda)}</td>
                    <td className={`${tdClass} text-right tabular-nums text-zinc-600 dark:text-zinc-400`}>
                      {f.aplicaDetraccion && f.montoDetraccion !== null ? formatMonto(f.montoDetraccion, "PEN") : "—"}
                    </td>
                    <td className={tdClass}>
                      <EstadoFactura factura={f} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <nav aria-label="Paginación" className="flex items-center justify-between text-sm text-zinc-600 dark:text-zinc-400">
            <span>
              {total} {total === 1 ? "factura" : "facturas"} · página {page} de {totalPaginas}
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link href={href(tipo, q, page - 1)} className={secondaryButtonClass}>
                  Anterior
                </Link>
              )}
              {page < totalPaginas && (
                <Link href={href(tipo, q, page + 1)} className={secondaryButtonClass}>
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
