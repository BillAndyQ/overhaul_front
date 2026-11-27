import type { Metadata } from "next";
import Link from "next/link";
import { cardClass, inputClass, primaryButtonClass, secondaryButtonClass, tdClass, thClass } from "@/app/components/ui";
import { api } from "@/app/lib/api";
import { type EquipoBusqueda, formatFecha, type Paginado, TIPO_SERVICIO_LABELS } from "@/app/lib/ot";
import ModulePage from "../../module-page";
import ArchivosBadges from "../archivos-badges";
import EstadoBadge from "../estado-badge";
import OtEquiposTabs from "../ot-equipos-tabs";

export const metadata: Metadata = {
  title: "Buscar equipos",
};

const POR_PAGINA = 20;

type SearchParams = Promise<{ q?: string; page?: string }>;

/** RF-13: búsqueda de equipos por placa, empresa, RUC o N° OT. */
export default function BuscarEquiposPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ModulePage modulo="ot_equipo" nuevo={{ href: "/ot-equipos/nueva", label: "Nueva OT" }}>
      <div className="flex flex-col gap-4">
        <OtEquiposTabs activo="equipos" />
        <Resultados searchParams={searchParams} />
      </div>
    </ModulePage>
  );
}

async function Resultados({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 100);
  const page = Math.max(1, Number(params.page) || 1);

  const query = new URLSearchParams({ page: String(page), limit: String(POR_PAGINA) });
  if (q) query.set("q", q);
  const { data, total } = await api<Paginado<EquipoBusqueda>>(`/ot-equipos/equipos?${query}`);
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  const enlacePagina = (p: number) => {
    const sp = new URLSearchParams({ page: String(p) });
    if (q) sp.set("q", q);
    return `/ot-equipos/equipos?${sp}`;
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Formulario GET: la búsqueda queda en la URL (se puede compartir o recargar) y funciona sin JavaScript */}
      <form action="/ot-equipos/equipos" role="search" className="flex flex-wrap gap-2">
        <label htmlFor="q" className="sr-only">
          Buscar equipos
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={100}
          placeholder="Placa, empresa, RUC o N° OT…"
          className={`${inputClass} min-w-0 flex-1 sm:max-w-md`}
        />
        <button type="submit" className={primaryButtonClass}>
          Buscar
        </button>
        {q && (
          <Link href="/ot-equipos/equipos" className={secondaryButtonClass}>
            Limpiar
          </Link>
        )}
      </form>

      {total === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
            {q ? `No se encontraron equipos para "${q}"` : "Aún no hay equipos registrados"}
          </p>
          {q && (
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Pruebe con parte de la placa, el nombre de la empresa, el RUC o el N° OT.
            </p>
          )}
        </div>
      ) : (
        <>
          <div className={`${cardClass} relative overflow-x-auto`}>
            <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
              <thead className="bg-zinc-50/80 dark:bg-white/[.03]">
                <tr>
                  <th className={thClass}>Placa</th>
                  <th className={thClass}>Código</th>
                  <th className={thClass}>Archivos</th>
                  <th className={thClass}>Empresa</th>
                  <th className={thClass}>RUC</th>
                  <th className={thClass}>N° OT</th>
                  <th className={thClass}>Tipo de servicio</th>
                  <th className={thClass}>Fecha servicio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
                {data.map((e) => (
                  <tr key={e.id} className="transition-colors hover:bg-zinc-50 dark:hover:bg-white/[.03]">
                    <td className={`${tdClass} font-mono font-medium`}>{e.placa}</td>
                    <td className={`${tdClass} font-mono text-xs`}>{e.codigo}</td>
                    <td className={tdClass}>
                      <ArchivosBadges {...e.archivos} />
                    </td>
                    <td className={`${tdClass} max-w-[16rem] truncate`} title={e.empresa.razonSocial}>
                      {e.empresa.razonSocial}
                    </td>
                    <td className={`${tdClass} font-mono`}>{e.empresa.ruc}</td>
                    <td className={tdClass}>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/ot-equipos/${e.ot.id}`}
                          className="font-mono font-medium text-[#0b2a5b] hover:underline dark:text-blue-300"
                        >
                          {e.ot.codigo}
                        </Link>
                        <EstadoBadge estado={e.ot.estado} />
                      </div>
                    </td>
                    <td className={tdClass}>{TIPO_SERVICIO_LABELS[e.tipoServicio]}</td>
                    <td className={`${tdClass} tabular-nums`}>{formatFecha(e.fechaServicio)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <nav
            aria-label="Paginación"
            className="flex items-center justify-between text-sm text-zinc-600 dark:text-zinc-400"
          >
            <span>
              {total} {total === 1 ? "equipo" : "equipos"}
              {q && ` para "${q}"`} · página {page} de {totalPaginas}
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link href={enlacePagina(page - 1)} className={secondaryButtonClass}>
                  Anterior
                </Link>
              )}
              {page < totalPaginas && (
                <Link href={enlacePagina(page + 1)} className={secondaryButtonClass}>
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
