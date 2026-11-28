import type { Metadata } from "next";
import Link from "next/link";
import { cardClass, inputClass, secondaryButtonClass, tdClass, thClass } from "@/app/components/ui";
import { api } from "@/app/lib/api";
import { formatFecha, type Paginado } from "@/app/lib/ot";
import { fechaLima } from "@/app/lib/periodo";
import {
  ESTADOS_RECLAMACION,
  type EstadoReclamacion,
  formatSoles,
  type OrdenReclamaciones,
  type ReclamacionResumen,
  type Sentido,
  TIPOS_RECLAMO,
  type TipoReclamo,
} from "@/app/lib/reclamaciones";
import ModulePage from "../module-page";
import EstadoAtencion from "./estado-atencion";

export const metadata: Metadata = {
  title: "Libro de Reclamaciones",
};

const POR_PAGINA = 20;
const compacto = inputClass.replace("h-10 w-full", "h-9 w-auto");
const etiqueta = "text-xs font-medium text-zinc-600 dark:text-zinc-400";

type Params = {
  page?: string;
  q?: string;
  tipo?: string;
  estado?: string;
  desde?: string;
  hasta?: string;
  orden?: string;
  sentido?: string;
};
type SearchParams = Promise<Params>;

type Filtros = {
  q: string;
  tipo?: TipoReclamo;
  estado?: EstadoReclamacion;
  desde?: string;
  hasta?: string;
  orden: OrdenReclamaciones;
  sentido: Sentido;
};

export default function ReclamacionesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ModulePage modulo="reclamacion">
      <Listado searchParams={searchParams} />
    </ModulePage>
  );
}

const esFecha = (v: string | undefined): v is string =>
  !!v && /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v);

/** Lee los filtros de la URL; lo que no es válido se ignora (y se avisa si eran fechas). */
function leerFiltros(p: Params): { filtros: Filtros; aviso?: string } {
  let desde = esFecha(p.desde) ? p.desde : undefined;
  let hasta = esFecha(p.hasta) ? p.hasta : undefined;
  let aviso: string | undefined;
  if ((p.desde && !desde) || (p.hasta && !hasta) || (desde && hasta && desde > hasta)) {
    desde = hasta = undefined;
    aviso = "El rango de fechas no era válido; se muestran todas las fechas.";
  }
  return {
    filtros: {
      q: (p.q ?? "").trim().slice(0, 100),
      tipo: TIPOS_RECLAMO.find((t) => t === p.tipo),
      estado: ESTADOS_RECLAMACION.find((e) => e === p.estado),
      desde,
      hasta,
      orden: p.orden === "numeroHoja" ? "numeroHoja" : "fechaEmision",
      sentido: p.sentido === "asc" ? "asc" : "desc",
    },
    aviso,
  };
}

/** Query de la página (y del backend) con los filtros; los valores por defecto no se escriben. */
function query(f: Filtros, page = 1) {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  if (f.tipo) sp.set("tipo", f.tipo);
  if (f.estado) sp.set("estado", f.estado);
  if (f.desde) sp.set("desde", f.desde);
  if (f.hasta) sp.set("hasta", f.hasta);
  if (f.orden !== "fechaEmision") sp.set("orden", f.orden);
  if (f.sentido !== "desc") sp.set("sentido", f.sentido);
  if (page > 1) sp.set("page", String(page));
  return sp;
}

function href(f: Filtros, page = 1) {
  const s = query(f, page).toString();
  return s ? `/reclamaciones?${s}` : "/reclamaciones";
}

async function Listado({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const { filtros: f, aviso } = leerFiltros(params);
  const page = Math.max(1, Number(params.page) || 1);

  const q = query(f);
  q.delete("q");
  if (f.q) q.set("search", f.q);
  q.set("orden", f.orden);
  q.set("sentido", f.sentido);
  q.set("page", String(page));
  q.set("limit", String(POR_PAGINA));
  const { data, total } = await api<Paginado<ReclamacionResumen>>(`/reclamaciones?${q}`);
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const hayFiltros = Boolean(f.q || f.tipo || f.estado || f.desde || f.hasta);

  return (
    <div className="flex flex-col gap-4">
      {/* RF-REC-023 a 026: búsqueda y filtros (formulario GET, funciona sin JavaScript) */}
      <form action="/reclamaciones" className={`${cardClass} flex flex-wrap items-end gap-3 p-4`}>
        {f.orden !== "fechaEmision" && <input type="hidden" name="orden" value={f.orden} />}
        {f.sentido !== "desc" && <input type="hidden" name="sentido" value={f.sentido} />}
        <div className="flex min-w-[16rem] flex-1 flex-col gap-1">
          <label htmlFor="q" className={etiqueta}>
            Buscar
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={f.q}
            maxLength={100}
            placeholder="N° de hoja, consumidor o N° de documento"
            className={inputClass.replace("h-10", "h-9")}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="tipo" className={etiqueta}>
            Tipo
          </label>
          <select id="tipo" name="tipo" defaultValue={f.tipo ?? ""} className={compacto}>
            <option value="">Todos</option>
            {TIPOS_RECLAMO.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="estado" className={etiqueta}>
            Estado
          </label>
          <select id="estado" name="estado" defaultValue={f.estado ?? ""} className={compacto}>
            <option value="">Todos</option>
            {ESTADOS_RECLAMACION.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="desde" className={etiqueta}>
            Emitida desde
          </label>
          <input id="desde" name="desde" type="date" defaultValue={f.desde ?? ""} max={fechaLima()} className={compacto} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="hasta" className={etiqueta}>
            Hasta
          </label>
          <input id="hasta" name="hasta" type="date" defaultValue={f.hasta ?? ""} className={compacto} />
        </div>
        <div className="flex gap-2">
          <button type="submit" className={secondaryButtonClass.replace("h-10", "h-9")}>
            Filtrar
          </button>
          {hayFiltros && (
            <Link
              href={href({ q: "", orden: f.orden, sentido: f.sentido })}
              className={secondaryButtonClass.replace("h-10", "h-9")}
            >
              Limpiar
            </Link>
          )}
        </div>
      </form>

      {aviso && (
        <p
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {aviso}
        </p>
      )}

      {total === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
            {hayFiltros ? "No hay reclamaciones que coincidan" : "Aún no hay reclamaciones"}
          </p>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Los reclamos y quejas registrados en la web aparecerán aquí.
          </p>
        </div>
      ) : (
        <>
          <div className={`${cardClass} relative overflow-x-auto`}>
            <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
              <thead className="bg-zinc-50/80 dark:bg-white/[.03]">
                <tr>
                  <ColumnaOrdenable filtros={f} columna="numeroHoja" texto="N° de hoja" />
                  <ColumnaOrdenable filtros={f} columna="fechaEmision" texto="Fecha" />
                  <th scope="col" className={thClass}>Consumidor</th>
                  <th scope="col" className={thClass}>Documento</th>
                  <th scope="col" className={thClass}>Tipo</th>
                  <th scope="col" className={`${thClass} text-right`}>Monto</th>
                  <th scope="col" className={thClass}>Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
                {data.map((r) => (
                  <tr key={r.id} className="transition-colors hover:bg-zinc-50 dark:hover:bg-white/[.03]">
                    <td className={tdClass}>
                      <Link
                        href={`/reclamaciones/${r.id}`}
                        className="font-mono font-medium text-[#0b2a5b] hover:underline dark:text-blue-300"
                      >
                        {r.numeroHoja}
                      </Link>
                    </td>
                    <td className={`${tdClass} tabular-nums`}>{formatFecha(fechaLima(new Date(r.fechaEmision)))}</td>
                    <td className={`${tdClass} max-w-[16rem] truncate`} title={r.consumidor}>
                      {r.consumidor}
                    </td>
                    <td className={`${tdClass} text-zinc-600 dark:text-zinc-400`}>
                      {r.tipoDocumento} {r.numeroDocumento}
                    </td>
                    <td className={tdClass}>{r.tipoReclamo}</td>
                    <td className={`${tdClass} text-right tabular-nums`}>{formatSoles(r.monto)}</td>
                    <td className={tdClass}>
                      <EstadoAtencion reclamacion={r} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* RF-REC-030 */}
          <nav aria-label="Paginación" className="flex items-center justify-between text-sm text-zinc-600 dark:text-zinc-400">
            <span>
              {total} {total === 1 ? "reclamación" : "reclamaciones"} · página {page} de {totalPaginas}
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link href={href(f, page - 1)} className={secondaryButtonClass}>
                  Anterior
                </Link>
              )}
              {page < totalPaginas && (
                <Link href={href(f, page + 1)} className={secondaryButtonClass}>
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

/** RF-REC-029: encabezado que ordena por la columna; un segundo clic invierte el sentido. */
function ColumnaOrdenable({ filtros, columna, texto }: { filtros: Filtros; columna: OrdenReclamaciones; texto: string }) {
  const activa = filtros.orden === columna;
  const siguiente: Sentido = activa && filtros.sentido === "desc" ? "asc" : "desc";
  return (
    <th
      scope="col"
      className={thClass}
      aria-sort={activa ? (filtros.sentido === "asc" ? "ascending" : "descending") : undefined}
    >
      <Link
        href={href({ ...filtros, orden: columna, sentido: siguiente })}
        className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-100"
      >
        {texto}
        <span aria-hidden="true" className={activa ? "text-[#0b2a5b] dark:text-blue-300" : "opacity-30"}>
          {activa && filtros.sentido === "asc" ? "▲" : "▼"}
        </span>
        <span className="sr-only">
          {activa ? `, orden ${filtros.sentido === "asc" ? "ascendente" : "descendente"}` : ""}. Ordenar
        </span>
      </Link>
    </th>
  );
}
