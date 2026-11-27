"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { formatFechaHora, formatTamano, LIMITES_ARCHIVOS, type PersonaDetalle } from "@/app/lib/ot";

const IMAGENES = ["image/jpeg", "image/png", "image/webp"];
const MB = 1024 * 1024;

/** Validación rápida en el navegador; el backend vuelve a validar el contenido real. */
function validar(file: File): string | null {
  const esPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  const esImagen = IMAGENES.includes(file.type);
  if (!esPdf && !esImagen) return "El certificado debe ser un PDF o una imagen JPG, PNG o WebP";
  if (esImagen && file.size > LIMITES_ARCHIVOS.imagenMB * MB) {
    return `La imagen puede pesar como máximo ${LIMITES_ARCHIVOS.imagenMB} MB`;
  }
  if (esPdf && file.size > LIMITES_ARCHIVOS.pdfMB * MB) {
    return `El PDF puede pesar como máximo ${LIMITES_ARCHIVOS.pdfMB} MB`;
  }
  return null;
}

const botonClass =
  "rounded-lg px-2 py-1 text-xs font-medium disabled:opacity-40 hover:bg-black/[.05] dark:hover:bg-white/[.08]";

/**
 * RF-18: certificado de un participante (PDF o imagen), en una celda de la tabla.
 * `puede` ya considera el permiso del rol y que la OT esté abierta.
 */
export default function CertificadoPersona({
  otId,
  persona,
  puede,
}: {
  otId: string;
  persona: PersonaDetalle;
  puede: boolean;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [estado, setEstado] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ocupado = estado !== null;
  const { certificado } = persona;

  function elegir() {
    // Pregunta 10 (por confirmar): se permite, pero se advierte si la persona no aprobó
    if (
      !persona.aprobo &&
      !window.confirm(`${persona.nombres} ${persona.apellidos} figura como NO aprobado. ¿Subir el certificado de todos modos?`)
    ) {
      return;
    }
    input.current?.click();
  }

  async function subir(file: File) {
    const invalido = validar(file);
    if (invalido) {
      setError(invalido);
      return;
    }
    setError(null);
    setEstado("Subiendo…");
    const form = new FormData();
    form.append("archivo", file);
    try {
      const res = await fetch(`/api/ot-personas/${otId}/personas/${persona.id}/certificado`, {
        method: "POST",
        body: form,
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { message?: string | string[] } | null;
        const msg = Array.isArray(data?.message) ? data.message.join(". ") : data?.message;
        setError(msg ?? "No se pudo subir el certificado");
      }
    } catch {
      setError("No se pudo conectar con el servidor");
    }
    setEstado(null);
    router.refresh(); // vuelve a leer la OT para mostrar el certificado
  }

  async function eliminar() {
    if (!certificado) return;
    if (!window.confirm(`¿Eliminar el certificado de ${persona.codigo}? Esta acción no se puede deshacer.`)) return;
    setError(null);
    setEstado("Eliminando…");
    try {
      const res = await fetch(`/api/ot-personas/archivos/${certificado.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { message?: string } | null;
        setError(data?.message ?? "No se pudo eliminar el certificado");
      }
    } catch {
      setError("No se pudo conectar con el servidor");
    }
    setEstado(null);
    router.refresh();
  }

  return (
    <div className="flex min-w-[12rem] flex-col gap-1">
      <div className="flex flex-wrap items-center gap-1">
        {certificado ? (
          <a
            href={`/api/ot-personas/archivos/${certificado.id}`}
            target="_blank"
            rel="noopener"
            title={`${certificado.nombreOriginal} · ${formatTamano(certificado.tamano)} · ${formatFechaHora(certificado.createdAt)}`}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20 hover:underline dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-400/20"
          >
            {certificado.mimeType === "application/pdf" ? "PDF" : "Imagen"}
            <span className="sr-only"> del certificado de {persona.codigo}: {certificado.nombreOriginal}</span>
          </a>
        ) : (
          <span className="text-xs text-zinc-400">Sin certificado</span>
        )}

        {puede && (
          <>
            <button
              type="button"
              onClick={elegir}
              disabled={ocupado}
              className={`${botonClass} text-[#0b2a5b] dark:text-blue-300`}
            >
              {certificado ? "Reemplazar" : "Subir"}
              <span className="sr-only"> certificado de {persona.codigo}</span>
            </button>
            {certificado && (
              <button
                type="button"
                onClick={eliminar}
                disabled={ocupado}
                className={`${botonClass} text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40`}
              >
                Eliminar<span className="sr-only"> certificado de {persona.codigo}</span>
              </button>
            )}
            <input
              ref={input}
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = ""; // permite volver a elegir el mismo archivo
                if (file) void subir(file);
              }}
            />
          </>
        )}
      </div>

      {certificado && !persona.aprobo && (
        <p className="text-xs text-amber-700 dark:text-amber-300">Tiene certificado pero figura como no aprobado.</p>
      )}
      <p aria-live="polite" className="text-xs">
        {estado && <span className="text-zinc-500">{estado}</span>}
        {error && <span className="text-red-600 dark:text-red-400">{error}</span>}
      </p>
    </div>
  );
}
