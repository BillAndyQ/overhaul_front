import Link from "next/link";
import { Suspense } from "react";
import Icon from "@/app/components/icon";
import { getPermissions } from "@/app/lib/dal";
import { can, type Modulo } from "@/app/lib/definitions";
import { findNavItem } from "@/app/lib/navigation";

/**
 * Página base de un módulo: verifica en el servidor que el rol pueda verlo (RF-02).
 * Mientras el módulo no esté construido, muestra un aviso con su requerimiento.
 */
export default function ModulePage({ modulo, children }: { modulo: Modulo; children?: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-black/[.04] dark:bg-white/[.06]" />}>
      <ModuleGate modulo={modulo}>{children}</ModuleGate>
    </Suspense>
  );
}

async function ModuleGate({ modulo, children }: { modulo: Modulo; children?: React.ReactNode }) {
  const permisos = await getPermissions();
  if (!can(permisos, modulo, "ver")) return <AccessDenied />;

  const item = findNavItem(modulo);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">{item?.label}</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{item?.description}</p>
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
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Su rol no tiene permiso para ver este módulo.</p>
      <Link
        href="/"
        className="mt-6 inline-flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-medium text-background hover:bg-[#383838] dark:hover:bg-[#ccc]"
      >
        Volver al panel
      </Link>
    </div>
  );
}
