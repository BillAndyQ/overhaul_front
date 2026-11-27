import type { Metadata } from "next";
import ModulePage from "../module-page";

export const metadata: Metadata = {
  title: "OT Personas",
};

export default function Page() {
  return <ModulePage modulo="ot_persona" />;
}
