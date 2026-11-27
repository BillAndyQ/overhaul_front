import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cardClass, primaryButtonClass, secondaryButtonClass, tdClass, thClass } from "@/app/components/ui";
import { api, ApiError } from "@/app/lib/api";
import { getPermissions } from "@/app/lib/dal";
import { can, canField } from "@/app/lib/definitions";
import { formatFecha, formatFechaHora, MODALIDAD_LABELS, NUMERO_VECES_LABELS, type OtPersonasDetalle } from "@/app/lib/ot";
import EstadoBadge from "../../ot-equipos/estado-badge";
import ModulePage from "../../module-page";
import AproboBadge from "../aprobo-badge";
import CertificadoPersona from "./certificado-persona";

export const metadata: Metadata = {
  title: "Detalle de OT",
};

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ creada?: string; actualizada?: string }>;
};

export default function OtPersonasDetallePage({ params, searchParams }: Props) {
  return (
    <ModulePage
      modulo="ot_persona"
      title="Orden de trabajo de personas"
      description="Datos del curso y sus participantes."
    >
      <Detalle params={params} searchParams={searchParams} />
    </ModulePage>
  );
}

async function Detalle({ params, searchParams }: Props) {
  const [{ id }, { creada, actualizada }, permisos] = await Promise.all([params, searchParams, getPermissions()]);

  let ot: OtPersonasDetalle;
  try {
    ot = await api<OtPersonasDetalle>(`/ot-personas/${encodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }

  const abierta = ot.estado === "abierta";
  const puedeEditar = can(permisos, "ot_persona", "editar") && abierta;
  // RF-18: subir o eliminar el certificado (permiso por campo + OT abierta)
  const puedeCertificado = abierta && canField(permisos, "ot_persona", "certificado", "editar");
  const conCertificado = ot.personas.filter((p) => p.certificado).length;
  const aprobados = ot.personas.filter((p) => p.aprobo).length;

  return (
    <div className="flex flex-col gap-6">
      {creada && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          OT <span className="font-mono font-semibold">{ot.codigo}</span> registrada con {ot.personas.length}{" "}
          {ot.personas.length === 1 ? "participante" : "participantes"}.
        </div>
      )}
      {actualizada && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          Cambios guardados.
        </div>
      )}

      <section className={`${cardClass} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="font-mono text-xl font-semibold text-black dark:text-zinc-50">{ot.codigo}</h2>
            <EstadoBadge estado={ot.estado} />
          </div>
          <div className="flex items-center gap-4">
            <Link href="/ot-personas" className="text-sm font-medium text-[#0b2a5b] hover:underline dark:text-blue-300">
              ← Volver a la lista
            </Link>
            {/* RF-24: facturar esta OT (abierta o cerrada, pregunta 15) */}
            {can(permisos, "factura", "crear") && (
              <Link
                href={`/facturas/nueva?${new URLSearchParams({ ot: ot.codigo })}`}
                className={secondaryButtonClass}
              >
                Facturar
              </Link>
            )}
            {puedeEditar && (
              <Link href={`/ot-personas/${ot.id}/editar`} className={primaryButtonClass}>
                Editar
              </Link>
            )}
          </div>
        </div>

        <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          <Dato label="Curso">{ot.curso.nombre}</Dato>
          <Dato label="Fecha del curso">{formatFecha(ot.fechaCurso)}</Dato>
          <Dato label="Modalidad">{MODALIDAD_LABELS[ot.modalidad]}</Dato>
          <Dato label="Instructor">{ot.instructor.nombre}</Dato>
          <Dato label="Empresa">{ot.empresa.razonSocial}</Dato>
          <Dato label="RUC">
            <span className="font-mono">{ot.empresa.ruc}</span>
          </Dato>
          <Dato label="Proyecto">{ot.proyecto.nombre}</Dato>
          <Dato label="Certificadora">{ot.certificadora}</Dato>
          <Dato label="Registrada" className="sm:col-span-2">
            {formatFechaHora(ot.createdAt)} por {ot.creadoPor.username}
          </Dato>
        </dl>
      </section>

      <section>
        <h2 className="mb-3 text-base font-semibold text-black dark:text-zinc-50">
          Participantes{" "}
          <span className="text-sm font-normal text-zinc-500">
            ({ot.personas.length} · {aprobados} {aprobados === 1 ? "aprobado" : "aprobados"} · {conCertificado} con
            certificado)
          </span>
        </h2>
        <div className={`${cardClass} relative overflow-x-auto`}>
          <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
            <thead className="bg-zinc-50/80 dark:bg-white/[.03]">
              <tr>
                <th className={thClass}>Código de certificado</th>
                <th className={thClass}>DNI</th>
                <th className={thClass}>Apellidos</th>
                <th className={thClass}>Nombres</th>
                <th className={thClass}>Aprobó</th>
                <th className={thClass}>Certificado</th>
                <th className={thClass}>N° de veces</th>
                <th className={thClass}>Comentarios</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
              {ot.personas.map((p) => (
                <tr key={p.id}>
                  <td className={`${tdClass} font-mono`}>{p.codigo}</td>
                  <td className={`${tdClass} font-mono`}>{p.dni}</td>
                  <td className={tdClass}>{p.apellidos}</td>
                  <td className={tdClass}>{p.nombres}</td>
                  <td className={tdClass}>
                    <AproboBadge aprobo={p.aprobo} />
                  </td>
                  <td className={tdClass}>
                    <CertificadoPersona otId={ot.id} persona={p} puede={puedeCertificado} />
                  </td>
                  <td className={tdClass}>{NUMERO_VECES_LABELS[p.numeroVeces]}</td>
                  <td className={`${tdClass} max-w-[18rem] truncate text-zinc-500`} title={p.comentarios ?? ""}>
                    {p.comentarios ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Dato({ label, className = "", children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">{label}</dt>
      <dd className="mt-1 text-sm text-zinc-900 dark:text-zinc-100">{children}</dd>
    </div>
  );
}
