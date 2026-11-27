import type { Metadata } from "next";
import { api } from "@/app/lib/api";
import type { Empresa, OpcionesOtEquipos } from "@/app/lib/ot";
import ModulePage from "../../module-page";
import OtEquiposForm from "../ot-equipos-form";

export const metadata: Metadata = {
  title: "Nueva OT de Equipos",
};

export default function NuevaOtEquiposPage() {
  return (
    <ModulePage
      modulo="ot_equipo"
      accion="crear"
      title="Nueva OT de Equipos"
      description="Registre la orden con uno o más equipos."
    >
      <FormLoader />
    </ModulePage>
  );
}

async function FormLoader() {
  const [empresas, opciones] = await Promise.all([
    api<Empresa[]>("/empresas"),
    api<OpcionesOtEquipos>("/ot-equipos/opciones"),
  ]);
  return <OtEquiposForm empresas={empresas} opciones={opciones} />;
}
