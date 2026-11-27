import type { Metadata } from "next";
import ModulePage from "../module-page";

export const metadata: Metadata = {
  title: "Usuarios",
};

export default function Page() {
  return <ModulePage modulo="usuario" />;
}
