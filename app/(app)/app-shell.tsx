"use client";

import { useState } from "react";
import Icon from "@/app/components/svg-icon";

/**
 * Estructura de la app: sidebar fijo en escritorio y desplegable en móvil.
 * El contenido del sidebar y de la cabecera llega desde componentes de servidor.
 */
export default function AppShell({
  logo,
  sidebar,
  headerActions,
  children,
}: {
  logo: React.ReactNode;
  sidebar: React.ReactNode;
  headerActions: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  // Al tocar un enlace del menú se cierra en móvil.
  // (No se usa usePathname aquí: fuera de Suspense bloquearía el prerenderizado de rutas dinámicas.)
  function closeOnLinkClick(event: React.MouseEvent<HTMLElement>) {
    if ((event.target as HTMLElement).closest("a")) setOpen(false);
  }

  return (
    <div className="flex flex-1 bg-zinc-50 font-sans dark:bg-black">
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        id="sidebar"
        onClick={closeOnLinkClick}
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-black/[.08] bg-white transition-transform dark:border-white/[.145] dark:bg-zinc-950 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-2 border-b border-black/[.06] p-4 dark:border-white/[.08]">
          <div className="flex-1">{logo}</div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Cerrar menú"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-600 hover:bg-black/[.04] dark:text-zinc-300 dark:hover:bg-white/[.06] lg:hidden"
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{sidebar}</div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-black/[.08] bg-white/90 px-4 backdrop-blur dark:border-white/[.145] dark:bg-zinc-950/90 sm:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Abrir menú"
            aria-controls="sidebar"
            aria-expanded={open}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-700 hover:bg-black/[.04] dark:text-zinc-200 dark:hover:bg-white/[.06] lg:hidden"
          >
            <Icon name="menu" />
          </button>
          <div className="ml-auto flex items-center gap-3">{headerActions}</div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
