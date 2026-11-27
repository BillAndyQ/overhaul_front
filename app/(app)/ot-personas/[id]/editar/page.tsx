import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cardClass, secondaryButtonClass } from "@/app/components/ui";
import { api, ApiError } from "@/app/lib/api";
import type { OtPersonasDetalle } from "@/app/lib/ot";
import ModulePage from "../../../module-page";
import { cargarDatosFormulario } from "../../cargar-catalogos";
import OtPersonasForm from "../../ot-personas-form";

export const metadata: Metadata = {
  title: "Editar OT de Personas",
};

type Props = { params: Promise<{ id: string }> };

export default function EditarOtPersonasPage({ params }: Props) {
  return (
    <ModulePage
      modulo="ot_persona"
      accion="editar"
      title="Editar OT de Personas"
      description="Modifique los datos del curso y sus participantes."
    >
      <EditLoader params={params} />
    </ModulePage>
  );
}

async function EditLoader({ params }: Props) {
  const { id } = await params;

  let ot: OtPersonasDetalle;
  try {
    ot = await api<OtPersonasDetalle>(`/ot-personas/${encodeURIComponent(id)}`);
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
        <Link href={`/ot-personas/${ot.id}`} className={`${secondaryButtonClass} mt-4`}>
          Volver al detalle
        </Link>
      </div>
    );
  }

  const datos = await cargarDatosFormulario();
  return <OtPersonasForm {...datos} ot={ot} />;
}
