import Image from "next/image";
import Link from "next/link";
import { getPermissions } from "@/app/lib/dal";
import { can } from "@/app/lib/definitions";
import { NAV_SECTIONS } from "@/app/lib/navigation";
import SidebarNav from "./sidebar-nav";

/** Menú lateral: solo muestra los módulos que el rol puede ver (RF-02). */
export default async function Sidebar() {
  const permisos = await getPermissions();

  const sections = NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => can(permisos, item.modulo, "ver")),
  })).filter((section) => section.items.length > 0);

  return <SidebarNav sections={sections} />;
}

/** Logo sobre fondo blanco: la imagen es JPEG y no tiene transparencia. */
export function SidebarLogo() {
  return (
    <Link
      href="/"
      className="block rounded-xl bg-white px-3 py-2.5 ring-1 ring-black/[.06] dark:ring-white/[.1]"
    >
      <Image
        src="/logo_app.jpeg"
        alt="OVERSITE by Overhaul Mining"
        width={1600}
        height={628}
        priority
        sizes="208px"
        className="h-auto w-full"
      />
    </Link>
  );
}

export function SidebarSkeleton() {
  return (
    <div className="flex flex-col gap-2 px-3 py-4" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="h-9 animate-pulse rounded-lg bg-black/[.05] dark:bg-white/[.06]" />
      ))}
    </div>
  );
}
