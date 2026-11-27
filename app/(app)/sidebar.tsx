import Image from "next/image";
import Link from "next/link";
import { getCurrentUser, getPermissions } from "@/app/lib/dal";
import { can } from "@/app/lib/definitions";
import { NAV_SECTIONS } from "@/app/lib/navigation";
import { findNavMismatches, type NavMismatches } from "@/app/lib/navigation-sync";
import SidebarNav from "./sidebar-nav";

/** Menú lateral: solo muestra los módulos que el rol puede ver (RF-02). */
export default async function Sidebar() {
  const [permisos, user] = await Promise.all([getPermissions(), getCurrentUser()]);

  const sections = NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => can(permisos, item.modulo, "ver")),
  })).filter((section) => section.items.length > 0);

  // Solo en desarrollo: avisa si el menú y permisos.config.ts del backend no coinciden
  let mismatches: NavMismatches | null = null;
  if (process.env.NODE_ENV !== "production") {
    const found = findNavMismatches(permisos, user.role === "superadmin");
    if (found.sinMenu.length || found.sinBackend.length) {
      mismatches = found;
      console.warn("[OVERSITE] El menú y los permisos del backend no coinciden:", found);
    }
  }

  return (
    <>
      <SidebarNav sections={sections} />
      {mismatches && <NavSyncWarning mismatches={mismatches} />}
    </>
  );
}

/** Aviso visible solo en desarrollo, para que el desfase no pase desapercibido. */
function NavSyncWarning({ mismatches }: { mismatches: NavMismatches }) {
  return (
    <div
      role="alert"
      className="mx-3 mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
    >
      <p className="font-semibold">Solo desarrollo: menú desincronizado</p>
      {mismatches.sinMenu.length > 0 && (
        <p className="mt-1">
          Módulos del backend sin ítem en <code>navigation.ts</code>: {mismatches.sinMenu.join(", ")}
        </p>
      )}
      {mismatches.sinBackend.length > 0 && (
        <p className="mt-1">
          Ítems del menú que no existen en <code>permisos.config.ts</code>: {mismatches.sinBackend.join(", ")}
        </p>
      )}
    </div>
  );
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
