import type { Metadata } from "next";
import ModulePage from "../module-page";

export const metadata: Metadata = {
  title: "Reportes",
};

export default function Page() {
  return <ModulePage modulo="reporte" />;
}
