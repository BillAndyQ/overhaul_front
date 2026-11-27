"use client";

import { useState, useTransition } from "react";
import { cambiarPassword } from "@/app/actions/auth";
import { Field } from "@/app/components/form-fields";
import { cardClass, inputClass, primaryButtonClass } from "@/app/components/ui";

/** RF-36: el usuario cambia su propia contraseña. */
export default function CambiarPasswordForm() {
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [errores, setErrores] = useState<string[]>([]);
  const [listo, setListo] = useState(false);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setListo(false);
    const encontrados: string[] = [];
    if (!actual) encontrados.push("Ingrese su contraseña actual");
    if (nueva.length < 8) encontrados.push("La contraseña nueva debe tener al menos 8 caracteres");
    else if (nueva !== confirmacion) encontrados.push("Las contraseñas nuevas no coinciden");
    setErrores(encontrados);
    if (encontrados.length) return;

    startTransition(async () => {
      const result = await cambiarPassword({ actual, nueva });
      if (!result.ok) {
        setErrores(result.errors);
        return;
      }
      setActual("");
      setNueva("");
      setConfirmacion("");
      setListo(true);
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className={`${cardClass} flex max-w-md flex-col gap-4 p-5`}>
      <h2 className="text-base font-semibold text-black dark:text-zinc-50">Cambiar contraseña</h2>

      {listo && (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          Contraseña cambiada. Sus sesiones en otros equipos se cerraron.
        </p>
      )}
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

      <Field label="Contraseña actual" htmlFor="actual">
        <input
          id="actual"
          type="password"
          value={actual}
          onChange={(e) => setActual(e.target.value)}
          autoComplete="current-password"
          maxLength={72}
          className={inputClass}
        />
      </Field>
      <Field label="Contraseña nueva" htmlFor="nueva">
        <input
          id="nueva"
          type="password"
          value={nueva}
          onChange={(e) => setNueva(e.target.value)}
          autoComplete="new-password"
          maxLength={72}
          className={inputClass}
        />
      </Field>
      <Field label="Repita la contraseña nueva" htmlFor="confirmacion">
        <input
          id="confirmacion"
          type="password"
          value={confirmacion}
          onChange={(e) => setConfirmacion(e.target.value)}
          autoComplete="new-password"
          maxLength={72}
          className={inputClass}
        />
      </Field>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Mínimo 8 caracteres. Al cambiarla se cierran sus sesiones abiertas en otros equipos.
      </p>
      <div className="flex justify-end">
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? "Guardando…" : "Cambiar contraseña"}
        </button>
      </div>
    </form>
  );
}
