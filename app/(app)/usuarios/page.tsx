import type { Metadata } from "next";
import Link from "next/link";
import { cardClass, inputClass, primaryButtonClass, secondaryButtonClass, tdClass, thClass } from "@/app/components/ui";
import { api } from "@/app/lib/api";
import { getPermissions } from "@/app/lib/dal";
import { can, ROLE_LABELS, type UsuarioGestion } from "@/app/lib/definitions";
import { formatFechaHora, type Paginado } from "@/app/lib/ot";
import ModulePage from "../module-page";
import { AccionesUsuario, NuevoUsuario } from "./usuario-acciones";

export const metadata: Metadata = {
  title: "Usuarios",
};

const POR_PAGINA = 20;
const ESTADOS = [
  { valor: "activos", texto: "Activos" },
  { valor: "inactivos", texto: "Desactivados" },
  { valor: "todos", texto: "Todos" },
] as const;
type Estado = (typeof ESTADOS)[number]["valor"];

type SearchParams = Promise<{ q?: string; estado?: string; page?: string }>;

/** RF-36: gestión de usuarios (hoy solo el superadmin, según permisos.config.ts). */
export default function UsuariosPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ModulePage modulo="usuario" title="Usuarios" description="Cuentas del sistema y sus roles.">
      <Contenido searchParams={searchParams} />
    </ModulePage>
  );
}

async function Contenido({ searchParams }: { searchParams: SearchParams }) {
  const [params, permisos] = await Promise.all([searchParams, getPermissions()]);
  const q = (params.q ?? "").trim().slice(0, 50);
  const estado: Estado = ESTADOS.some((e) => e.valor === params.estado) ? (params.estado as Estado) : "activos";
  const page = Math.max(1, Number(params.page) || 1);
  const puedeCrear = can(permisos, "usuario", "crear");
  const puedeEditar = can(permisos, "usuario", "editar");

  const query = new URLSearchParams({ page: String(page), limit: String(POR_PAGINA), estado });
  if (q) query.set("q", q);
  const { data, total } = await api<Paginado<UsuarioGestion>>(`/usuarios?${query}`);
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  const enlacePagina = (p: number) => {
    const sp = new URLSearchParams({ page: String(p), estado });
    if (q) sp.set("q", q);
    return `/usuarios?${sp}`;
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <form action="/usuarios" role="search" className="flex flex-1 flex-wrap gap-2">
          <label htmlFor="q" className="sr-only">
            Buscar usuarios
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            maxLength={50}
            placeholder="Nombre de usuario…"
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
          {(q || estado !== "activos") && (
            <Link href="/usuarios" className={secondaryButtonClass}>
              Limpiar
            </Link>
          )}
        </form>
        {puedeCrear && <NuevoUsuario />}
      </div>

      {total === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
            {q ? `No se encontraron usuarios para "${q}"` : "No hay usuarios en esta vista"}
          </p>
        </div>
      ) : (
        <>
          <div className={`${cardClass} relative overflow-x-auto`}>
            <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
              <thead className="bg-zinc-50/80 dark:bg-white/[.03]">
                <tr>
                  <th className={thClass}>Usuario</th>
                  <th className={thClass}>Rol</th>
                  <th className={thClass}>Estado</th>
                  <th className={thClass}>Creado</th>
                  {puedeEditar && (
                    <th className={`${thClass} text-right`}>
                      <span className="sr-only">Acciones</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
                {data.map((u) => (
                  <tr key={u.id} className="transition-colors hover:bg-zinc-50 dark:hover:bg-white/[.03]">
                    <td className={`${tdClass} font-medium`}>{u.username}</td>
                    <td className={tdClass}>{ROLE_LABELS[u.role]}</td>
                    <td className={tdClass}>
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
                          u.activo
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-400/20"
                            : "bg-zinc-100 text-zinc-600 ring-zinc-500/20 dark:bg-white/[.06] dark:text-zinc-300 dark:ring-white/10"
                        }`}
                      >
                        {u.activo ? "Activo" : "Desactivado"}
                      </span>
                    </td>
                    <td className={`${tdClass} text-zinc-500 dark:text-zinc-400`}>{formatFechaHora(u.createdAt)}</td>
                    {puedeEditar && (
                      <td className={`${tdClass} text-right`}>
                        <AccionesUsuario usuario={u} />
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
              {total} {total === 1 ? "usuario" : "usuarios"}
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
