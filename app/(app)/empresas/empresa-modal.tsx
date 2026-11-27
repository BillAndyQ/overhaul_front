"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { actualizarEmpresa, crearEmpresa } from "@/app/actions/catalogos";
import { Field } from "@/app/components/form-fields";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "@/app/components/ui";
import type { EmpresaGestion } from "@/app/lib/ot";

/**
 * RF-31: botón que abre el modal para registrar una empresa (sin `empresa`)
 * o editarla (con `empresa`).
 */
export default function EmpresaBoton({ empresa }: { empresa?: EmpresaGestion }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      {empresa ? (
        <button
          type="button"
          onClick={() => setAbierto(true)}
          className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#0b2a5b] hover:bg-black/[.05] dark:text-blue-300 dark:hover:bg-white/[.08]"
        >
          Editar<span className="sr-only"> {empresa.razonSocial}</span>
        </button>
      ) : (
        <button type="button" onClick={() => setAbierto(true)} className={primaryButtonClass}>
          <span aria-hidden="true" className="text-base leading-none">
            +
          </span>
          Nueva empresa
        </button>
      )}
      {abierto && <EmpresaModal empresa={empresa} onCerrar={() => setAbierto(false)} />}
    </>
  );
}

function EmpresaModal({ empresa, onCerrar }: { empresa?: EmpresaGestion; onCerrar: () => void }) {
  const router = useRouter();
  const [razonSocial, setRazonSocial] = useState(empresa?.razonSocial ?? "");
  const [ruc, setRuc] = useState(empresa?.ruc ?? "");
  const [activa, setActiva] = useState(empresa?.activa ?? true);
  const [errores, setErrores] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const totalOt = (empresa?.otEquipos ?? 0) + (empresa?.otPersonas ?? 0);

  function guardar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const encontrados: string[] = [];
    if (!razonSocial.trim()) encontrados.push("Ingrese la razón social");
    if (!/^\d{11}$/.test(ruc)) encontrados.push("El RUC debe tener 11 dígitos");
    setErrores(encontrados);
    if (encontrados.length) return;

    startTransition(async () => {
      const result = empresa
        ? await actualizarEmpresa(empresa.id, {
            // Solo lo que cambió
            ...(razonSocial.trim() !== empresa.razonSocial ? { razonSocial } : {}),
            ...(ruc !== empresa.ruc ? { ruc } : {}),
            ...(activa !== empresa.activa ? { activa } : {}),
          })
        : await crearEmpresa({ razonSocial, ruc });
      if (!result.ok) {
        setErrores(result.errors);
        return;
      }
      onCerrar();
      router.refresh();
    });
  }

  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) {
          el.showModal();
          el.querySelector<HTMLInputElement>("#empresa-razonSocial")?.focus();
        }
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) onCerrar();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !pending) onCerrar();
      }}
      aria-labelledby="empresa-modal-titulo"
      className="m-auto whitespace-normal w-[min(100%-2rem,32rem)] max-h-[calc(100dvh-2rem)] overflow-hidden rounded-2xl border border-black/[.08] bg-white p-0 text-left text-black shadow-xl backdrop:bg-black/50 dark:border-white/[.145] dark:bg-zinc-950 dark:text-zinc-50"
    >
      <form noValidate onSubmit={guardar} className="flex max-h-[calc(100dvh-2rem)] flex-col">
        <div className="flex items-center justify-between border-b border-black/[.06] px-5 py-4 dark:border-white/[.08]">
          <h2 id="empresa-modal-titulo" className="text-base font-semibold">
            {empresa ? "Editar empresa" : "Nueva empresa"}
          </h2>
          <button
            type="button"
            onClick={onCerrar}
            disabled={pending}
            aria-label="Cerrar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-black/[.05] disabled:opacity-40 dark:hover:bg-white/[.08]"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto px-5 py-4">
          {errores.length > 0 && (
            <ul
              role="alert"
              className="list-disc rounded-lg border border-red-200 bg-red-50 py-2 pl-8 pr-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              {errores.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
          <Field label="Razón social" htmlFor="empresa-razonSocial">
            <input
              id="empresa-razonSocial"
              value={razonSocial}
              onChange={(e) => setRazonSocial(e.target.value)}
              maxLength={200}
              className={inputClass}
            />
          </Field>
          <Field label="RUC" htmlFor="empresa-ruc">
            <input
              id="empresa-ruc"
              value={ruc}
              onChange={(e) => setRuc(e.target.value.replace(/\D/g, "").slice(0, 11))}
              inputMode="numeric"
              maxLength={11}
              placeholder="11 dígitos"
              className={`${inputClass} font-mono`}
            />
          </Field>
          {empresa && (
            <label className="flex items-start gap-3 rounded-xl border border-black/[.08] p-3 text-sm dark:border-white/[.12]">
              <input
                type="checkbox"
                checked={activa}
                onChange={(e) => setActiva(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#0b2a5b]"
              />
              <span>
                <span className="font-medium">Empresa activa</span>
                <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                  Si se desactiva, no se podrá elegir en OT nuevas.
                  {totalOt === 1 && " Su OT existente no cambia."}
                  {totalOt > 1 && ` Sus ${totalOt} OT existentes no cambian.`}
                </span>
              </span>
            </label>
          )}
          {empresa && totalOt > 0 && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Los cambios de razón social o RUC se verán en {totalOt === 1 ? "su OT" : `sus ${totalOt} OT`}.
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-black/[.06] px-5 py-3 dark:border-white/[.08]">
          <button type="button" onClick={onCerrar} disabled={pending} className={secondaryButtonClass}>
            Cancelar
          </button>
          <button type="submit" disabled={pending} className={primaryButtonClass}>
            {pending ? "Guardando…" : empresa ? "Guardar cambios" : "Registrar empresa"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
