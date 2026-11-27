import type { Metadata } from "next";
import ModulePage from "../module-page";

export const metadata: Metadata = {
  title: "Empresas y proyectos",
};

export default function Page() {
  return <ModulePage modulo="empresa" />;
}
