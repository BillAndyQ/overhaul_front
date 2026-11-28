import type { NextRequest } from "next/server";
import { reenviarExcelReporte } from "@/app/lib/proxy-archivos";

/** Descarga el Excel del seguimiento de facturación (?desde&hasta&estado&q). */
export function GET(request: NextRequest) {
  return reenviarExcelReporte(
    request,
    "/seguimiento-facturacion",
    { estado: ["todas", "pendientes", "sin-facturar", "por-cobrar", "detraccion"] },
    ["q"],
  );
}
