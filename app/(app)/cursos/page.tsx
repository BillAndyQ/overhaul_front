import type { Metadata } from "next";
import ModulePage from "../module-page";

export const metadata: Metadata = {
  title: "Cursos",
};

export default function Page() {
  return <ModulePage modulo="curso" />;
}
