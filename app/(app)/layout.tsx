import { Suspense } from "react";
import ThemeToggle from "@/app/components/theme-toggle";
import AppShell from "./app-shell";
import Sidebar, { SidebarLogo, SidebarSkeleton } from "./sidebar";
import UserMenu from "./user-menu";

// Layout de las pantallas que requieren sesión.
// Ojo: el layout no protege nada por sí solo; cada página valida sus permisos.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell
      logo={<SidebarLogo />}
      sidebar={
        <Suspense fallback={<SidebarSkeleton />}>
          <Sidebar />
        </Suspense>
      }
      headerActions={
        <>
          <Suspense
            fallback={<div className="h-10 w-32 animate-pulse rounded-full bg-black/[.06] dark:bg-white/[.08]" />}
          >
            <UserMenu />
          </Suspense>
          <ThemeToggle />
        </>
      }
    >
      {children}
    </AppShell>
  );
}
