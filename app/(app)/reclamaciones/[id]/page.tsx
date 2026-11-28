import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cardClass, secondaryButtonClass } from "@/app/components/ui";
import { api, ApiError } from "@/app/lib/api";
import { getPermissions } from "@/app/lib/dal";
import { can } from "@/app/lib/definitions";
import { formatFecha, formatFechaHora } from "@/app/lib/ot";
import { formatSoles, type ReclamacionDetalle } from "@/app/lib/reclamaciones";
import ModulePage from "../../module-page";
import EstadoAtencion from "../estado-atencion";
import RespuestaProveedor from "./respuesta-proveedor";

export const metadata: Metadata = {
  title: "Hoja de reclamación",
};

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ respondida?: string }>;
};

export default function ReclamacionDetallePage({ params, searchParams }: Props) {
  return (
    <ModulePage
      modulo="reclamacion"
      title="Hoja de reclamación"
      description="Datos del consumidor, del bien contratado, la reclamación y la respuesta del proveedor."
    >
      <Detalle params={params} searchParams={searchParams} />
    </ModulePage>
  );
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function Detalle({ params, searchParams }: Props) {
  const [{ id }, { respondida }, permisos] = await Promise.all([params, searchParams, getPermissions()]);
  if (!UUID.test(id)) notFound();

  let r: ReclamacionDetalle;
  try {
    r = await api<ReclamacionDetalle>(`/reclamaciones/${id}`);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }

  return (
    <div className="flex flex-col gap-6">
      {respondida && (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          Respuesta guardada.
        </p>
      )}

      <section className={`${cardClass} p-5`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-mono text-lg font-semibold text-black dark:text-zinc-50">{r.numeroHoja}</h2>
            <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
              {r.tipoReclamo} · emitida el {formatFechaHora(r.fechaEmision)}
            </p>
            <div className="mt-2">
              <EstadoAtencion reclamacion={r} />
            </div>
          </div>
          <Link href="/reclamaciones" className={secondaryButtonClass}>
            Volver
          </Link>
        </div>
        <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
          Plazo de respuesta: 15 días calendario, hasta el {formatFecha(r.venceEl)}.
        </p>
      </section>

      <Seccion titulo="1. Identificación del consumidor reclamante">
        <Dato termino="Nombres y apellidos">
          {r.nombres} {r.apellidos}
        </Dato>
        <Dato termino="Documento">
          {r.tipoDocumento} {r.numeroDocumento}
        </Dato>
        <Dato termino="Celular">{r.celular}</Dato>
        <Dato termino="Correo electrónico">
          <a href={`mailto:${r.correo}`} className="text-[#0b2a5b] hover:underline dark:text-blue-300">
            {r.correo}
          </a>
        </Dato>
        <Dato termino="Domicilio" ancho>
          {r.direccion} — {r.distrito}, {r.provincia}, {r.departamento}
          {r.referencia && <span className="text-zinc-500"> · Ref.: {r.referencia}</span>}
        </Dato>
        <Dato termino="Menor de edad">{r.menorEdad ? "Sí" : "No"}</Dato>
        {r.menorEdad && (
          <Dato termino="Padre, madre o apoderado">
            {r.apoderadoNombre} <span className="text-zinc-500">· {r.apoderadoDocumento}</span>
          </Dato>
        )}
      </Seccion>

      <Seccion titulo="2. Identificación del bien contratado">
        <Dato termino="Tipo">{r.tipoConsumo}</Dato>
        <Dato termino="N° de pedido / orden">{r.numeroPedido}</Dato>
        <Dato termino="Fecha del incidente">{formatFecha(r.fechaIncidente)}</Dato>
        <Dato termino="Monto reclamado">{formatSoles(r.monto)}</Dato>
        <Dato termino="Descripción" ancho>
          <Texto>{r.descripcionBien}</Texto>
        </Dato>
      </Seccion>

      <Seccion titulo={`3. Detalle de la reclamación (${r.tipoReclamo})`}>
        <Dato termino="Detalle" ancho>
          <Texto>{r.detalle}</Texto>
        </Dato>
        <Dato termino="Pedido del consumidor" ancho>
          <Texto>{r.pedido}</Texto>
        </Dato>
        <Dato termino="Declaración de conformidad" ancho>
          {r.conformidad ? "El consumidor declaró que los datos son verdaderos." : "—"}
        </Dato>
      </Seccion>

      {/* RF-REC-016 a 020 y 028 */}
      {/* key: tras guardar llega una versión nueva y el formulario vuelve a su estado inicial */}
      <RespuestaProveedor
        key={r.version}
        id={r.id}
        version={r.version}
        observaciones={r.observacionesProveedor}
        respondidaPor={r.respondidoPor?.username ?? null}
        fechaRespuesta={r.fechaRespuesta ? formatFechaHora(r.fechaRespuesta) : null}
        puedeResponder={can(permisos, "reclamacion", "editar")}
      />
    </div>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className={`${cardClass} p-5`}>
      <h2 className="text-base font-semibold text-black dark:text-zinc-50">{titulo}</h2>
      <dl className="mt-4 grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2 lg:grid-cols-4">{children}</dl>
    </section>
  );
}

function Dato({ termino, ancho, children }: { termino: string; ancho?: boolean; children: React.ReactNode }) {
  return (
    <div className={ancho ? "sm:col-span-2 lg:col-span-4" : undefined}>
      <dt className="text-xs text-zinc-500 dark:text-zinc-400">{termino}</dt>
      <dd className="mt-0.5 break-words text-zinc-900 dark:text-zinc-100">{children}</dd>
    </div>
  );
}

/** Texto largo escrito por el consumidor: respeta sus saltos de línea. */
function Texto({ children }: { children: string }) {
  return <span className="whitespace-pre-line">{children}</span>;
}
