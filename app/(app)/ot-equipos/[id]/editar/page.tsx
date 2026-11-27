import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cardClass, secondaryButtonClass } from "@/app/components/ui";
import { api, ApiError } from "@/app/lib/api";
import type { Empresa, OpcionesOtEquipos, OtEquiposDetalle } from "@/app/lib/ot";
import ModulePage from "../../../module-page";
import OtEquiposForm from "../../ot-equipos-form";

export const metadata: Metadata = {
  title: "Editar OT de Equipos",
};

type Props = { params: Promise<{ id: string }> };

export default function EditarOtEquiposPage({ params }: Props) {
  return (
    <ModulePage
      modulo="ot_equipo"
      accion="editar"
      title="Editar OT de Equipos"
      description="Modifique los datos de la orden y sus equipos."
    >
      <EditLoader params={params} />
    </ModulePage>
  );
}

async function EditLoader({ params }: Props) {
  const { id } = await params;

  let ot: OtEquiposDetalle;
  try {
    ot = await api<OtEquiposDetalle>(`/ot-equipos/${encodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }

  // RN-03: una OT cerrada no se modifica (el backend también lo impide)
  if (ot.estado === "cerrada") {
    return (
      <div className={`${cardClass} p-8 text-center`}>
        <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
          La OT <span className="font-mono">{ot.codigo}</span> está cerrada y no se puede modificar.
        </p>
        <Link href={`/ot-equipos/${ot.id}`} className={`${secondaryButtonClass} mt-4`}>
          Volver al detalle
        </Link>
      </div>
    );
  }

  const [empresas, opciones] = await Promise.all([
    api<Empresa[]>("/empresas"),
    api<OpcionesOtEquipos>("/ot-equipos/opciones"),
  ]);
  return <OtEquiposForm empresas={empresas} opciones={opciones} ot={ot} />;
}
