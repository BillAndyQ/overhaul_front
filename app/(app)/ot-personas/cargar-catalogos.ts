import { api } from "@/app/lib/api";
import type { Empresa, ItemCatalogo, OpcionesOtPersonas } from "@/app/lib/ot";
import type { Catalogos } from "./ot-personas-form";

/** Empresas, catálogos y listas fijas que necesita el formulario de OT Personas. */
export async function cargarDatosFormulario() {
  const [empresas, proyecto, curso, instructor, opciones] = await Promise.all([
    api<Empresa[]>("/empresas"),
    api<ItemCatalogo[]>("/proyectos"),
    api<ItemCatalogo[]>("/cursos"),
    api<ItemCatalogo[]>("/instructores"),
    api<OpcionesOtPersonas>("/ot-personas/opciones"),
  ]);
  const catalogos: Catalogos = { proyecto, curso, instructor };
  return { empresas, catalogos, opciones };
}
