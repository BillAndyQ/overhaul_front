import Link from "next/link";
import { Suspense } from "react";
import Icon from "@/app/components/svg-icon";
import { getPermissions } from "@/app/lib/dal";
import { type Accion, can, type Modulo } from "@/app/lib/definitions";
import { findNavItem } from "@/app/lib/navigation";

type ModulePageProps = {
  modulo: Modulo;
  /** Permiso necesario para ver la página (por defecto "ver"). */
  accion?: Accion;
  title?: string;
  description?: string;
  /** Botón de creación; solo se muestra si el rol puede "crear" en el módulo. */
  nuevo?: { href: string; label: string };
  children?: React.ReactNode;
};

/**
 * Página base de un módulo: verifica en el servidor que el rol tenga el permiso (RF-02).
 * Sin contenido propio, muestra un aviso de "en construcción".
 */
export default function ModulePage(props: ModulePageProps) {
  return (
    <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-black/[.04] dark:bg-white/[.06]" />}>
      <ModuleGate {...props} />
    </Suspense>
  );
}

async function ModuleGate({ modulo, accion = "ver", title, description, nuevo, children }: ModulePageProps) {
  const permisos = await getPermissions();
  if (!can(permisos, modulo, accion)) return <AccessDenied />;

  const item = findNavItem(modulo);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">{title ?? item?.label}</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{description ?? item?.description}</p>
        </div>
        {nuevo && can(permisos, modulo, "crear") && (
          <Link
            href={nuevo.href}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0b2a5b] px-5 text-sm font-medium text-white transition-colors hover:bg-[#123a7a] dark:bg-[#1e4fa3] dark:hover:bg-[#2a5fbd]"
          >
            <span aria-hidden="true" className="text-base leading-none">+</span>
            {nuevo.label}
          </Link>
        )}
      </div>
      {children ?? (
        <div className="rounded-2xl border border-dashed border-black/[.15] bg-white p-8 text-center dark:border-white/[.2] dark:bg-zinc-950">
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">Módulo en construcción</p>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Se implementará en {item?.rf}.</p>
          <p className="mt-4 text-xs text-zinc-400 dark:text-zinc-500">
            Acciones permitidas para su rol: {permisos.modulos[modulo]?.join(", ")}
          </p>
        </div>
      )}
    </div>
  );
}

export function AccessDenied() {
  return (
    <div className="mx-auto mt-10 max-w-md rounded-2xl border border-black/[.08] bg-white p-8 text-center dark:border-white/[.145] dark:bg-zinc-950">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-600 dark:bg-white/[.06] dark:text-zinc-300">
        <Icon name="lock" />
      </div>
      <h1 className="mt-4 text-lg font-semibold text-black dark:text-zinc-50">Acceso denegado</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Su rol no tiene permiso para esta acción.</p>
      <Link
        href="/"
        className="mt-6 inline-flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-medium text-background hover:bg-[#383838] dark:hover:bg-[#ccc]"
      >
        Volver al panel
      </Link>
    </div>
  );
}
