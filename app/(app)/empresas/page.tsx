import type { Metadata } from "next";
import Link from "next/link";
import { cardClass, inputClass, primaryButtonClass, secondaryButtonClass, tdClass, thClass } from "@/app/components/ui";
import { api } from "@/app/lib/api";
import { getPermissions } from "@/app/lib/dal";
import { can } from "@/app/lib/definitions";
import type { EmpresaGestion, Paginado } from "@/app/lib/ot";
import ModulePage from "../module-page";
import EmpresaBoton from "./empresa-modal";

export const metadata: Metadata = {
  title: "Empresas",
};

const POR_PAGINA = 20;
const ESTADOS = [
  { valor: "activas", texto: "Activas" },
  { valor: "inactivas", texto: "Desactivadas" },
  { valor: "todas", texto: "Todas" },
] as const;
type Estado = (typeof ESTADOS)[number]["valor"];

type SearchParams = Promise<{ q?: string; estado?: string; page?: string }>;

/** RF-31: catálogo de empresas (registrar, editar, desactivar). */
export default function EmpresasPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ModulePage modulo="empresa" title="Empresas" description="Empresas cliente de las órdenes de trabajo.">
      <Contenido searchParams={searchParams} />
    </ModulePage>
  );
}

async function Contenido({ searchParams }: { searchParams: SearchParams }) {
  const [params, permisos] = await Promise.all([searchParams, getPermissions()]);
  const q = (params.q ?? "").trim().slice(0, 100);
  const estado: Estado = ESTADOS.some((e) => e.valor === params.estado) ? (params.estado as Estado) : "activas";
  const page = Math.max(1, Number(params.page) || 1);
  const puedeCrear = can(permisos, "empresa", "crear");
  const puedeEditar = can(permisos, "empresa", "editar");

  const query = new URLSearchParams({ page: String(page), limit: String(POR_PAGINA), estado });
  if (q) query.set("q", q);
  const { data, total } = await api<Paginado<EmpresaGestion>>(`/empresas/lista?${query}`);
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  const enlacePagina = (p: number) => {
    const sp = new URLSearchParams({ page: String(p), estado });
    if (q) sp.set("q", q);
    return `/empresas?${sp}`;
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Formulario GET: los filtros quedan en la URL */}
        <form action="/empresas" role="search" className="flex flex-1 flex-wrap gap-2">
          <label htmlFor="q" className="sr-only">
            Buscar empresas
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            maxLength={100}
            placeholder="Razón social o RUC…"
            className={`${inputClass} min-w-0 flex-1 sm:max-w-sm`}
          />
          <label htmlFor="estado" className="sr-only">
            Estado
          </label>
          <select id="estado" name="estado" defaultValue={estado} className={`${inputClass} w-auto`}>
            {ESTADOS.map((e) => (
              <option key={e.valor} value={e.valor}>
                {e.texto}
              </option>
            ))}
          </select>
          <button type="submit" className={primaryButtonClass}>
            Buscar
          </button>
          {(q || estado !== "activas") && (
            <Link href="/empresas" className={secondaryButtonClass}>
              Limpiar
            </Link>
          )}
        </form>
        {puedeCrear && <EmpresaBoton />}
      </div>

      {total === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
            {q ? `No se encontraron empresas para "${q}"` : "No hay empresas en esta vista"}
          </p>
        </div>
      ) : (
        <>
          <div className={`${cardClass} relative overflow-x-auto`}>
            <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
              <thead className="bg-zinc-50/80 dark:bg-white/[.03]">
                <tr>
                  <th className={thClass}>Razón social</th>
                  <th className={thClass}>RUC</th>
                  <th className={thClass}>Estado</th>
                  <th className={`${thClass} text-right`}>OT Equipos</th>
                  <th className={`${thClass} text-right`}>OT Personas</th>
                  {puedeEditar && (
                    <th className={`${thClass} text-right`}>
                      <span className="sr-only">Acciones</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
                {data.map((e) => (
                  <tr key={e.id} className="transition-colors hover:bg-zinc-50 dark:hover:bg-white/[.03]">
                    <td className={`${tdClass} max-w-[22rem] truncate font-medium`} title={e.razonSocial}>
                      {e.razonSocial}
                    </td>
                    <td className={`${tdClass} font-mono`}>{e.ruc}</td>
                    <td className={tdClass}>
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
                          e.activa
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-400/20"
                            : "bg-zinc-100 text-zinc-600 ring-zinc-500/20 dark:bg-white/[.06] dark:text-zinc-300 dark:ring-white/10"
                        }`}
                      >
                        {e.activa ? "Activa" : "Desactivada"}
                      </span>
                    </td>
                    <td className={`${tdClass} text-right tabular-nums`}>{e.otEquipos}</td>
                    <td className={`${tdClass} text-right tabular-nums`}>{e.otPersonas}</td>
                    {puedeEditar && (
                      <td className={`${tdClass} text-right`}>
                        <EmpresaBoton empresa={e} />
                      </td>
                    )}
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
              {total} {total === 1 ? "empresa" : "empresas"}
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
