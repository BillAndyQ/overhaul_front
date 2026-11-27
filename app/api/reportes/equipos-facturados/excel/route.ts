import type { NextRequest } from "next/server";
import { reenviarDescarga } from "@/app/lib/proxy-archivos";

/** RF-37: descarga el Excel de equipos facturados (?desde&hasta). Solo se reenvían las fechas. */
export async function GET(request: NextRequest) {
  const entrada = request.nextUrl.searchParams;
  const query = new URLSearchParams();
  for (const clave of ["desde", "hasta"]) {
    const valor = entrada.get(clave);
    if (valor && /^\d{4}-\d{2}-\d{2}$/.test(valor)) query.set(clave, valor);
  }
  return reenviarDescarga(`/reportes/equipos-facturados/excel?${query}`, { sinCache: true });
}
