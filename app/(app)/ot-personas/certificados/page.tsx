import type { Metadata } from "next";
import Link from "next/link";
import { cardClass, inputClass, primaryButtonClass, secondaryButtonClass, tdClass, thClass } from "@/app/components/ui";
import { api } from "@/app/lib/api";
import { type CertificadoBusqueda, formatFecha, NUMERO_VECES_LABELS, type Paginado } from "@/app/lib/ot";
import ModulePage from "../../module-page";
import EstadoBadge from "../../ot-equipos/estado-badge";
import AproboBadge from "../aprobo-badge";
import OtPersonasTabs from "../ot-personas-tabs";

export const metadata: Metadata = {
  title: "Buscar certificados",
};

const POR_PAGINA = 20;

type SearchParams = Promise<{ q?: string; page?: string }>;

/** RF-21: búsqueda de certificados de personas por DNI, nombre, empresa, RUC o N° OT. */
export default function BuscarCertificadosPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ModulePage modulo="ot_persona" nuevo={{ href: "/ot-personas/nueva", label: "Nueva OT" }}>
      <div className="flex flex-col gap-4">
        <OtPersonasTabs activo="certificados" />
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
  const { data, total } = await api<Paginado<CertificadoBusqueda>>(`/ot-personas/certificados?${query}`);
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  const enlacePagina = (p: number) => {
    const sp = new URLSearchParams({ page: String(p) });
    if (q) sp.set("q", q);
    return `/ot-personas/certificados?${sp}`;
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Formulario GET: la búsqueda queda en la URL (se puede compartir o recargar) y funciona sin JavaScript */}
      <form action="/ot-personas/certificados" role="search" className="flex flex-wrap gap-2">
        <label htmlFor="q" className="sr-only">
          Buscar certificados
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={100}
          placeholder="DNI, nombre, empresa, RUC o N° OT…"
          className={`${inputClass} min-w-0 flex-1 sm:max-w-md`}
        />
        <button type="submit" className={primaryButtonClass}>
          Buscar
        </button>
        {q && (
          <Link href="/ot-personas/certificados" className={secondaryButtonClass}>
            Limpiar
          </Link>
        )}
      </form>

      {total === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
            {q ? `No se encontraron certificados para "${q}"` : "Aún no hay participantes registrados"}
          </p>
          {q && (
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Pruebe con el DNI, parte del nombre o apellido, la empresa, el RUC o el N° OT.
            </p>
          )}
        </div>
      ) : (
        <>
          <div className={`${cardClass} relative overflow-x-auto`}>
            <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
              <thead className="bg-zinc-50/80 dark:bg-white/[.03]">
                <tr>
                  <th className={thClass}>DNI</th>
                  <th className={thClass}>Apellidos y nombres</th>
                  <th className={thClass}>Código de certificado</th>
                  <th className={thClass}>Certificado</th>
                  <th className={thClass}>Aprobó</th>
                  <th className={thClass}>Curso</th>
                  <th className={thClass}>Fecha del curso</th>
                  <th className={thClass}>Empresa</th>
                  <th className={thClass}>RUC</th>
                  <th className={thClass}>N° OT</th>
                  <th className={thClass}>N° de veces</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
                {data.map((p) => (
                  <tr key={p.id} className="transition-colors hover:bg-zinc-50 dark:hover:bg-white/[.03]">
                    <td className={`${tdClass} font-mono font-medium`}>{p.dni}</td>
                    <td className={tdClass}>
                      {p.apellidos}, {p.nombres}
                    </td>
                    <td className={`${tdClass} font-mono text-xs`}>{p.codigo}</td>
                    <td className={tdClass}>
                      {p.certificado ? (
                        <a
                          href={`/api/ot-personas/archivos/${p.certificado.id}`}
                          target="_blank"
                          rel="noopener"
                          title={p.certificado.nombreOriginal}
                          className="inline-flex rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20 hover:underline dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-400/20"
                        >
                          {p.certificado.mimeType === "application/pdf" ? "Ver PDF" : "Ver imagen"}
                          <span className="sr-only"> del certificado {p.codigo}</span>
                        </a>
                      ) : (
                        <span className="text-xs text-zinc-400">Sin certificado</span>
                      )}
                    </td>
                    <td className={tdClass}>
                      <AproboBadge aprobo={p.aprobo} />
                    </td>
                    <td className={`${tdClass} max-w-[14rem] truncate`} title={p.ot.curso.nombre}>
                      {p.ot.curso.nombre}
                    </td>
                    <td className={`${tdClass} tabular-nums`}>{formatFecha(p.ot.fechaCurso)}</td>
                    <td className={`${tdClass} max-w-[16rem] truncate`} title={p.empresa.razonSocial}>
                      {p.empresa.razonSocial}
                    </td>
                    <td className={`${tdClass} font-mono`}>{p.empresa.ruc}</td>
                    <td className={tdClass}>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/ot-personas/${p.ot.id}`}
                          className="font-mono font-medium text-[#0b2a5b] hover:underline dark:text-blue-300"
                        >
                          {p.ot.codigo}
                        </Link>
                        <EstadoBadge estado={p.ot.estado} />
                      </div>
                    </td>
                    <td className={tdClass}>{NUMERO_VECES_LABELS[p.numeroVeces]}</td>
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
              {total} {total === 1 ? "resultado" : "resultados"}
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
