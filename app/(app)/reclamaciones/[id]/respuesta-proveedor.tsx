"use client";

import { useState, useTransition } from "react";
import { responderReclamacion } from "@/app/actions/reclamaciones";
import { cardClass, primaryButtonClass, secondaryButtonClass, textareaClass } from "@/app/components/ui";

const MAXIMO = 5000;

/**
 * RF-REC-016 a 020 y 028: observaciones y acciones adoptadas por el proveedor. Si ya hay respuesta,
 * se muestra con quién y cuándo respondió; admin y contador la pueden corregir (sobrescribe el texto).
 */
export default function RespuestaProveedor({
  id,
  version,
  observaciones,
  respondidaPor,
  fechaRespuesta,
  puedeResponder,
}: {
  id: string;
  version: number;
  observaciones: string | null;
  respondidaPor: string | null;
  fechaRespuesta: string | null;
  puedeResponder: boolean;
}) {
  const [editando, setEditando] = useState(observaciones === null);
  const [texto, setTexto] = useState(observaciones ?? "");
  const [errores, setErrores] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  function guardar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!texto.trim()) {
      setErrores(["Escriba las observaciones y acciones adoptadas"]);
      return;
    }
    setErrores([]);
    startTransition(async () => {
      const result = await responderReclamacion(id, version, texto);
      if (!result.ok) setErrores(result.errors);
    });
  }

  return (
    <section className={`${cardClass} p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="text-base font-semibold text-black dark:text-zinc-50">
          4. Observaciones y acciones adoptadas por el proveedor
        </h2>
        {observaciones !== null && puedeResponder && !editando && (
          <button type="button" onClick={() => setEditando(true)} className={secondaryButtonClass}>
            Corregir respuesta
          </button>
        )}
      </div>

      {observaciones !== null && !editando && (
        <>
          <p className="mt-4 whitespace-pre-line break-words text-sm text-zinc-900 dark:text-zinc-100">{observaciones}</p>
          <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
            Respondida por {respondidaPor ?? "—"} el {fechaRespuesta}
          </p>
        </>
      )}

      {observaciones === null && !puedeResponder && (
        <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400">
          Aún sin respuesta. Solo el administrador y el contador pueden registrarla.
        </p>
      )}

      {puedeResponder && editando && (
        <form onSubmit={guardar} noValidate className="mt-4 flex flex-col gap-3">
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
          <label htmlFor="observaciones" className="sr-only">
            Observaciones y acciones adoptadas por el proveedor
          </label>
          <textarea
            id="observaciones"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            maxLength={MAXIMO}
            rows={6}
            aria-invalid={errores.length > 0 || undefined}
            aria-describedby="observaciones-ayuda"
            placeholder="Describa la respuesta al consumidor y las acciones adoptadas"
            className={textareaClass}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p id="observaciones-ayuda" className="text-xs text-zinc-500 dark:text-zinc-400">
              {observaciones === null
                ? "Al guardar, la reclamación pasa a Respondido."
                : "La corrección reemplaza el texto anterior y queda a su nombre."}{" "}
              {texto.length}/{MAXIMO}
            </p>
            <div className="flex gap-2">
              {observaciones !== null && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    setTexto(observaciones);
                    setErrores([]);
                    setEditando(false);
                  }}
                  className={secondaryButtonClass}
                >
                  Cancelar
                </button>
              )}
              <button type="submit" disabled={pending} className={primaryButtonClass}>
                {pending ? "Guardando…" : observaciones === null ? "Registrar respuesta" : "Guardar corrección"}
              </button>
            </div>
          </div>
        </form>
      )}
    </section>
  );
}
