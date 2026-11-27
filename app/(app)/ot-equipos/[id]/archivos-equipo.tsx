"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { secondaryButtonClass } from "@/app/components/ui";
import {
  type ArchivoResumen,
  type EquipoDetalle,
  formatFechaHora,
  formatTamano,
  LIMITES_ARCHIVOS,
  TIPO_ARCHIVO_LABELS,
  type TipoArchivo,
} from "@/app/lib/ot";

type Permisos = Record<TipoArchivo, boolean>;
const DOCUMENTOS: TipoArchivo[] = ["certificado", "informe_final", "informe_campo"];
const IMAGENES = ["image/jpeg", "image/png", "image/webp"];
const MB = 1024 * 1024;

/** Validación rápida en el navegador; el backend vuelve a validar el contenido real. */
function validar(tipo: TipoArchivo, file: File): string | null {
  const esPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  const esImagen = IMAGENES.includes(file.type);
  if (tipo !== "foto" && !esPdf) return `${file.name}: debe ser un PDF`;
  if (tipo === "foto" && !esPdf && !esImagen) return `${file.name}: debe ser JPG, PNG, WebP o PDF`;
  if (esImagen && file.size > LIMITES_ARCHIVOS.imagenMB * MB) {
    return `${file.name}: las fotos pueden pesar como máximo ${LIMITES_ARCHIVOS.imagenMB} MB`;
  }
  if (esPdf && file.size > LIMITES_ARCHIVOS.pdfMB * MB) {
    return `${file.name}: el PDF puede pesar como máximo ${LIMITES_ARCHIVOS.pdfMB} MB`;
  }
  return null;
}

/**
 * RF-11: resumen de archivos de un equipo y modal para verlos, subirlos,
 * reemplazarlos y eliminarlos. `puede` indica qué tipos puede modificar el rol
 * (y ya considera si la OT está abierta).
 */
export default function ArchivosEquipo({
  otId,
  equipo,
  puede,
}: {
  otId: string;
  equipo: EquipoDetalle;
  puede: Permisos;
}) {
  const [abierto, setAbierto] = useState(false);
  const fotos = equipo.archivos.filter((a) => a.tipo === "foto");
  const tiene = (tipo: TipoArchivo) => equipo.archivos.some((a) => a.tipo === tipo);

  return (
    <div className="flex items-center gap-2">
      <div className="flex gap-1" aria-label="Resumen de archivos">
        {DOCUMENTOS.map((tipo) => (
          <span
            key={tipo}
            title={`${TIPO_ARCHIVO_LABELS[tipo]}: ${tiene(tipo) ? "cargado" : "pendiente"}`}
            className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
              tiene(tipo)
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-950/50 dark:text-emerald-300"
                : "bg-zinc-100 text-zinc-400 dark:bg-white/[.06] dark:text-zinc-500"
            }`}
          >
            {tipo === "certificado" ? "CERT" : tipo === "informe_final" ? "IF" : "IC"}
          </span>
        ))}
        <span
          className="rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] font-semibold text-zinc-600 dark:bg-white/[.06] dark:text-zinc-300"
        >
          {fotos.length} {fotos.length === 1 ? "foto" : "fotos"}
        </span>
      </div>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#0b2a5b] hover:bg-black/[.05] dark:text-blue-300 dark:hover:bg-white/[.08]"
      >
        Archivos<span className="sr-only"> de {equipo.codigo}</span>
      </button>
      {abierto && <ArchivosModal otId={otId} equipo={equipo} puede={puede} onCerrar={() => setAbierto(false)} />}
    </div>
  );
}

function ArchivosModal({
  otId,
  equipo,
  puede,
  onCerrar,
}: {
  otId: string;
  equipo: EquipoDetalle;
  puede: Permisos;
  onCerrar: () => void;
}) {
  const router = useRouter();
  const [errores, setErrores] = useState<string[]>([]);
  const [progreso, setProgreso] = useState<string | null>(null);
  const ocupado = progreso !== null;
  const fotos = equipo.archivos.filter((a) => a.tipo === "foto");

  async function subir(tipo: TipoArchivo, files: File[]) {
    if (!files.length) return;
    const nuevosErrores: string[] = [];
    let lista = files;

    if (tipo === "foto") {
      const disponibles = LIMITES_ARCHIVOS.maxFotos - fotos.length;
      if (lista.length > disponibles) {
        nuevosErrores.push(
          `Solo puede agregar ${disponibles} foto(s) más (máximo ${LIMITES_ARCHIVOS.maxFotos} por equipo).`,
        );
        lista = lista.slice(0, Math.max(0, disponibles));
      }
    }

    const validos = lista.filter((file) => {
      const error = validar(tipo, file);
      if (error) nuevosErrores.push(error);
      return !error;
    });

    // Se suben de uno en uno: cada archivo es una petición (límite de tamaño por archivo)
    for (const [i, file] of validos.entries()) {
      setProgreso(validos.length > 1 ? `Subiendo ${i + 1} de ${validos.length}…` : `Subiendo ${file.name}…`);
      const form = new FormData();
      form.append("tipo", tipo);
      form.append("archivo", file);
      try {
        const res = await fetch(`/api/ot-equipos/${otId}/equipos/${equipo.id}/archivos`, {
          method: "POST",
          body: form,
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as { message?: string | string[] } | null;
          const msg = Array.isArray(data?.message) ? data.message.join(". ") : data?.message;
          nuevosErrores.push(`${file.name}: ${msg ?? "no se pudo subir"}`);
        }
      } catch {
        nuevosErrores.push(`${file.name}: no se pudo conectar con el servidor`);
      }
    }

    setProgreso(null);
    setErrores(nuevosErrores);
    router.refresh(); // vuelve a leer la OT para mostrar los archivos nuevos
  }

  async function eliminar(archivo: ArchivoResumen) {
    const que = archivo.tipo === "foto" ? `la foto "${archivo.nombreOriginal}"` : TIPO_ARCHIVO_LABELS[archivo.tipo];
    if (!window.confirm(`¿Eliminar ${que}? Esta acción no se puede deshacer.`)) return;
    setProgreso("Eliminando…");
    try {
      const res = await fetch(`/api/archivos/${archivo.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { message?: string } | null;
        setErrores([data?.message ?? "No se pudo eliminar el archivo"]);
      } else {
        setErrores([]);
      }
    } catch {
      setErrores(["No se pudo conectar con el servidor"]);
    }
    setProgreso(null);
    router.refresh();
  }

  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (!ocupado) onCerrar();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !ocupado) onCerrar();
      }}
      aria-labelledby={`archivos-${equipo.id}`}
      className="m-auto w-[min(100%-2rem,48rem)] max-h-[calc(100dvh-2rem)] overflow-hidden rounded-2xl border border-black/[.08] bg-white p-0 text-left text-black shadow-xl backdrop:bg-black/50 dark:border-white/[.145] dark:bg-zinc-950 dark:text-zinc-50"
    >
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
        <div className="flex items-start justify-between gap-3 border-b border-black/[.06] px-5 py-4 dark:border-white/[.08]">
          <div>
            <h2 id={`archivos-${equipo.id}`} className="text-base font-semibold">
              Archivos del equipo
            </h2>
            <p className="mt-0.5 font-mono text-xs text-zinc-500 dark:text-zinc-400">
              {equipo.codigo} · {equipo.placa}
            </p>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            disabled={ocupado}
            aria-label="Cerrar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-black/[.05] disabled:opacity-40 dark:hover:bg-white/[.08]"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto px-5 py-4">
          {(progreso || errores.length > 0) && (
            <div aria-live="polite">
              {progreso && (
                <p className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
                  {progreso}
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
            </div>
          )}

          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">Documentos (PDF)</h3>
            <ul className="divide-y divide-black/[.06] rounded-xl border border-black/[.08] dark:divide-white/[.08] dark:border-white/[.12]">
              {DOCUMENTOS.map((tipo) => (
                <DocumentoRow
                  key={tipo}
                  tipo={tipo}
                  archivo={equipo.archivos.find((a) => a.tipo === tipo)}
                  puede={puede[tipo]}
                  ocupado={ocupado}
                  onSubir={(file) => subir(tipo, [file])}
                  onEliminar={eliminar}
                />
              ))}
            </ul>
          </section>

          <section className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">
                Fotos{" "}
                <span className="font-normal text-zinc-500">
                  ({fotos.length}/{LIMITES_ARCHIVOS.maxFotos})
                </span>
              </h3>
              {puede.foto && fotos.length < LIMITES_ARCHIVOS.maxFotos && (
                <SelectorArchivos
                  etiqueta="Agregar fotos"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  multiple
                  disabled={ocupado}
                  onSeleccion={(files) => subir("foto", files)}
                />
              )}
            </div>
            {fotos.length === 0 ? (
              <p className="rounded-xl border border-dashed border-black/[.15] px-3 py-6 text-center text-sm text-zinc-500 dark:border-white/[.2]">
                Sin fotos. JPG, PNG o WebP hasta {LIMITES_ARCHIVOS.imagenMB} MB, o un PDF hasta {LIMITES_ARCHIVOS.pdfMB} MB.
              </p>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {fotos.map((foto) => (
                  <li key={foto.id} className="group relative">
                    <a
                      href={`/api/archivos/${foto.id}`}
                      target="_blank"
                      rel="noopener"
                      title={foto.nombreOriginal}
                      className="block aspect-square overflow-hidden rounded-lg border border-black/[.08] bg-zinc-50 dark:border-white/[.12] dark:bg-white/[.04]"
                    >
                      {foto.mimeType.startsWith("image/") ? (
                        // eslint-disable-next-line @next/next/no-img-element -- archivo privado servido por la API
                        <img
                          src={`/api/archivos/${foto.id}`}
                          alt={foto.nombreOriginal}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="flex h-full flex-col items-center justify-center gap-1 text-xs text-zinc-500">
                          <span className="text-lg font-bold text-red-600">PDF</span>
                          <span className="line-clamp-2 px-2 text-center">{foto.nombreOriginal}</span>
                        </span>
                      )}
                    </a>
                    {puede.foto && (
                      <button
                        type="button"
                        onClick={() => eliminar(foto)}
                        disabled={ocupado}
                        aria-label={`Eliminar ${foto.nombreOriginal}`}
                        className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-xs text-white opacity-90 hover:bg-red-600 disabled:opacity-40"
                      >
                        ✕
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="flex justify-end border-t border-black/[.06] px-5 py-3 dark:border-white/[.08]">
          <button type="button" onClick={onCerrar} disabled={ocupado} className={secondaryButtonClass}>
            Cerrar
          </button>
        </div>
      </div>
    </dialog>
  );
}

function DocumentoRow({
  tipo,
  archivo,
  puede,
  ocupado,
  onSubir,
  onEliminar,
}: {
  tipo: TipoArchivo;
  archivo?: ArchivoResumen;
  puede: boolean;
  ocupado: boolean;
  onSubir: (file: File) => void;
  onEliminar: (archivo: ArchivoResumen) => void;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-3 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium">{TIPO_ARCHIVO_LABELS[tipo]}</p>
        {archivo ? (
          <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
            <a
              href={`/api/archivos/${archivo.id}`}
              target="_blank"
              rel="noopener"
              className="font-medium text-[#0b2a5b] hover:underline dark:text-blue-300"
            >
              {archivo.nombreOriginal}
            </a>{" "}
            · {formatTamano(archivo.tamano)} · {formatFechaHora(archivo.createdAt)}
          </p>
        ) : (
          <p className="text-xs text-zinc-400">Sin archivo</p>
        )}
      </div>
      {puede && (
        <div className="flex gap-1">
          <SelectorArchivos
            etiqueta={archivo ? "Reemplazar" : "Subir PDF"}
            accept="application/pdf"
            disabled={ocupado}
            onSeleccion={(files) => files[0] && onSubir(files[0])}
          />
          {archivo && (
            <button
              type="button"
              onClick={() => onEliminar(archivo)}
              disabled={ocupado}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-40 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              Eliminar
            </button>
          )}
        </div>
      )}
    </li>
  );
}

/** Botón que abre el selector de archivos del sistema. */
function SelectorArchivos({
  etiqueta,
  accept,
  multiple,
  disabled,
  onSeleccion,
}: {
  etiqueta: string;
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  onSeleccion: (files: File[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={disabled}
        className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#0b2a5b] hover:bg-black/[.05] disabled:opacity-40 dark:text-blue-300 dark:hover:bg-white/[.08]"
      >
        {etiqueta}
      </button>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = ""; // permite volver a elegir el mismo archivo
          onSeleccion(files);
        }}
      />
    </>
  );
}
