import type { Metadata } from "next";
import ModulePage from "../../module-page";
import { cargarDatosFormulario } from "../cargar-catalogos";
import OtPersonasForm from "../ot-personas-form";

export const metadata: Metadata = {
  title: "Nueva OT de Personas",
};

export default function NuevaOtPersonasPage() {
  return (
    <ModulePage
      modulo="ot_persona"
      accion="crear"
      title="Nueva OT de Personas"
      description="Registre el curso con uno o más participantes."
    >
      <FormLoader />
    </ModulePage>
  );
}

async function FormLoader() {
  const datos = await cargarDatosFormulario();
  return <OtPersonasForm {...datos} />;
}
