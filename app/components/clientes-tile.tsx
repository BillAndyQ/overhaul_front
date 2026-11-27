import Link from "next/link";
import { cardClass, tdClass, thClass } from "@/app/components/ui";

const numero = new Intl.NumberFormat("es-PE");

export type ClienteDashboard = {
  empresaId: number;
  razonSocial: string;
  ruc: string;
  ordenes: number;
  equipos: number;
};

/** Cuántos clientes se muestran con barra; el resto queda en "Ver todos". */
const TOP = 5;

/** Mismo azul que la primera serie de la paleta categórica (`partes-tile.tsx`): una sola serie. */
const COLOR_BARRA = "bg-[#2a78d6] dark:bg-[#3987e5]";

const enlaceClass = "font-medium text-[#0b2a5b] hover:underline dark:text-blue-300";

/** Busca los equipos de la empresa por RUC (pestaña "Equipos" de OT Equipos, RF-13). */
const hrefEquipos = (ruc: string) => `/ot-equipos/equipos?q=${encodeURIComponent(ruc)}`;

/**
 * RF-DE-05: clientes con OT de Equipos en el periodo. La cifra grande es la cantidad de clientes
 * activos (con OT en el periodo, pregunta 27); debajo, los 5 con más órdenes con una barra
 * proporcional, y la lista completa (con RUC y equipos) en un desplegable.
 */
export default function ClientesTile({
  activos,
  lista,
  rango,
}: {
  activos: number;
  lista: ClienteDashboard[];
  rango: string;
}) {
  const top = lista.slice(0, TOP);
  const maximo = top[0]?.ordenes ?? 0;

  return (
    <section aria-labelledby="titulo-clientes" className={`${cardClass} flex flex-col gap-3 p-5 sm:col-span-2`}>
      <div>
        <h2 id="titulo-clientes" className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
          Clientes activos
        </h2>
        <p className="text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">{numero.format(activos)}</p>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">Empresas con OT de Equipos · {rango}</p>
      </div>

      {lista.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">No hay órdenes en el periodo.</p>
      ) : (
        <>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            {lista.length > TOP ? `Los ${TOP} con más órdenes` : "Órdenes por cliente"}
          </h3>
          <ol className="flex flex-col gap-2">
            {top.map((c) => (
              <li key={c.empresaId} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-sm">
                <span className="truncate text-zinc-700 dark:text-zinc-300" title={c.razonSocial}>
                  {c.razonSocial}
                </span>
                <span className="font-semibold tabular-nums text-black dark:text-zinc-50">
                  {numero.format(c.ordenes)} <span className="sr-only">{c.ordenes === 1 ? "orden" : "órdenes"}</span>
                </span>
                {/* La cifra ya está al lado: la barra es solo visual */}
                <span aria-hidden="true" className="col-span-2 h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/[.08]">
                  <span
                    className={`block h-full rounded-full ${COLOR_BARRA}`}
                    style={{ width: `${maximo ? (c.ordenes / maximo) * 100 : 0}%` }}
                  />
                </span>
              </li>
            ))}
          </ol>

          <details className="group text-sm">
            <summary className={`cursor-pointer select-none ${enlaceClass}`}>
              <span className="group-open:hidden">Ver {lista.length === 1 ? "el detalle" : `los ${numero.format(lista.length)} clientes`}</span>
              <span className="hidden group-open:inline">Ocultar detalle</span>
            </summary>
            <div className="relative mt-3 max-h-80 overflow-auto rounded-lg border border-black/[.06] dark:border-white/[.08]">
              <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
                <caption className="sr-only">Clientes con OT de Equipos, {rango}</caption>
                <thead className="sticky top-0 bg-zinc-50 dark:bg-zinc-900">
                  <tr>
                    <th scope="col" className={thClass}>Razón social</th>
                    <th scope="col" className={thClass}>RUC</th>
                    <th scope="col" className={`${thClass} text-right`}>OT</th>
                    <th scope="col" className={`${thClass} text-right`}>Equipos</th>
                    <th scope="col" className={thClass}><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
                  {lista.map((c) => (
                    <tr key={c.empresaId}>
                      <td className={tdClass}>{c.razonSocial}</td>
                      <td className={`${tdClass} tabular-nums`}>{c.ruc}</td>
                      <td className={`${tdClass} text-right tabular-nums`}>{numero.format(c.ordenes)}</td>
                      <td className={`${tdClass} text-right tabular-nums`}>{numero.format(c.equipos)}</td>
                      <td className={tdClass}>
                        <Link href={hrefEquipos(c.ruc)} className={enlaceClass}>
                          Ver equipos<span className="sr-only"> de {c.razonSocial}</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
