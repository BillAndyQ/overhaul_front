"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { actualizarOtPersonas, crearOtPersonas } from "@/app/actions/ot-personas";
import { CatalogoField, EmpresaField, Field, NombreConSugerencias } from "@/app/components/form-fields";
import { cardClass, inputClass, primaryButtonClass, secondaryButtonClass, tdClass, thClass } from "@/app/components/ui";
import {
  type Certificadora,
  type Empresa,
  type ItemCatalogo,
  MODALIDAD_LABELS,
  type Modalidad,
  NUMERO_VECES_LABELS,
  type OpcionesOtPersonas,
  type OtPersonasDetalle,
  type PersonaInput,
  type TipoCatalogo,
  empresasParaOt,
} from "@/app/lib/ot";
import AproboBadge from "./aprobo-badge";
import PersonaModal from "./persona-modal";

/** Fila de la tabla. Los participantes ya guardados (edición) traen su `id` y su código. */
type PersonaRow = PersonaInput & { key: number; id?: string; codigo?: string; tieneCertificado?: boolean };

type ModalState = { modo: "agregar"; id: number } | { modo: "editar"; key: number } | null;

export type Catalogos = Record<TipoCatalogo, ItemCatalogo[]>;

const hoyEnLima = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());

const personaVacia = (): PersonaInput => ({
  dni: "",
  nombres: "",
  apellidos: "",
  numeroVeces: null,
  aprobo: null,
  comentarios: "",
});

let nextKey = 1;
let nextModalId = 1;

const ordenarPorNombre = (items: ItemCatalogo[]) => [...items].sort((a, b) => a.nombre.localeCompare(b.nombre));

/**
 * Formulario de OT de Personas: cabecera (curso) y participantes.
 * Sin `ot`: registra una OT nueva (RF-15). Con `ot`: edita esa OT.
 */
export default function OtPersonasForm({
  empresas: empresasIniciales,
  catalogos: catalogosIniciales,
  opciones,
  ot,
}: {
  empresas: Empresa[];
  catalogos: Catalogos;
  opciones: OpcionesOtPersonas;
  ot?: OtPersonasDetalle;
}) {
  const [empresas, setEmpresas] = useState(() => empresasParaOt(empresasIniciales, ot?.empresa));
  const [catalogos, setCatalogos] = useState(catalogosIniciales);
  const [empresaId, setEmpresaId] = useState<number | null>(ot?.empresa.id ?? null);
  const [proyectoId, setProyectoId] = useState<number | null>(ot?.proyecto.id ?? null);
  const [modalidad, setModalidad] = useState<Modalidad | "">(ot?.modalidad ?? "");
  const [cursoId, setCursoId] = useState<number | null>(ot?.curso.id ?? null);
  const [fechaCurso, setFechaCurso] = useState(ot?.fechaCurso ?? hoyEnLima());
  const [instructor, setInstructor] = useState(ot?.instructor.nombre ?? "");
  const [certificadora, setCertificadora] = useState<Certificadora | "">(ot?.certificadora ?? "");
  const [personas, setPersonas] = useState<PersonaRow[]>(
    () =>
      ot?.personas.map((p) => ({
        key: nextKey++,
        id: p.id,
        codigo: p.codigo,
        dni: p.dni,
        nombres: p.nombres,
        apellidos: p.apellidos,
        numeroVeces: p.numeroVeces,
        aprobo: p.aprobo,
        comentarios: p.comentarios ?? "",
        tieneCertificado: p.certificado !== null,
      })) ?? [],
  );
  const [modal, setModal] = useState<ModalState>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  // En la edición, los catálogos activos podrían no incluir un ítem ya asignado: se agrega
  const conActual = (tipo: TipoCatalogo, actual?: ItemCatalogo) =>
    actual && !catalogos[tipo].some((i) => i.id === actual.id)
      ? ordenarPorNombre([...catalogos[tipo], actual])
      : catalogos[tipo];

  const agregarAlCatalogo = (tipo: TipoCatalogo, item: ItemCatalogo) =>
    setCatalogos((prev) => ({ ...prev, [tipo]: ordenarPorNombre([...prev[tipo], item]) }));

  const editando = modal?.modo === "editar" ? personas.find((p) => p.key === modal.key) : undefined;
  const aprobados = personas.filter((p) => p.aprobo).length;

  function guardarPersona(persona: PersonaInput, agregarOtra: boolean) {
    if (modal?.modo === "editar") {
      setPersonas((prev) =>
        prev.map((p) =>
          p.key === modal.key
            ? { ...persona, key: p.key, id: p.id, codigo: p.codigo, tieneCertificado: p.tieneCertificado }
            : p,
        ),
      );
      setModal(null);
      return;
    }
    setPersonas((prev) => [...prev, { ...persona, key: nextKey++ }]);
    if (!agregarOtra) setModal(null);
  }

  function quitar(row: PersonaRow) {
    // RF-18: el backend tampoco permite quitar a quien tiene certificado
    if (row.tieneCertificado) {
      window.alert(`${row.codigo} tiene certificado. Elimínelo primero desde el detalle de la OT.`);
      return;
    }
    if (
      row.codigo &&
      !window.confirm(`El participante ${row.codigo} se eliminará al guardar los cambios. ¿Continuar?`)
    ) {
      return;
    }
    setPersonas((prev) => prev.filter((p) => p.key !== row.key));
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors([]);
    const datos = {
      empresaId,
      proyectoId,
      modalidad,
      cursoId,
      fechaCurso,
      instructor,
      certificadora,
      personas: personas.map((p) => ({
        ...(p.id ? { id: p.id } : {}),
        dni: p.dni,
        nombres: p.nombres,
        apellidos: p.apellidos,
        numeroVeces: p.numeroVeces,
        aprobo: p.aprobo,
        comentarios: p.comentarios,
      })),
    };
    startTransition(async () => {
      const result = ot
        ? await actualizarOtPersonas(ot.id, { ...datos, version: ot.version })
        : await crearOtPersonas(datos);
      if (result && !result.ok) setErrors(result.errors);
    });
  }

  return (
    <>
      <form onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
        {errors.length > 0 && (
          <div
            role="alert"
            ref={(el) => el?.scrollIntoView({ behavior: "smooth", block: "center" })}
            className="scroll-mt-24 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
          >
            <p className="font-medium">{ot ? "No se pudieron guardar los cambios:" : "No se pudo registrar la OT:"}</p>
            <ul className="mt-1 list-disc pl-5">
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
        )}

        <section className={`${cardClass} p-5`}>
          <h2 className="text-base font-semibold text-black dark:text-zinc-50">Datos del curso</h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            {ot ? (
              <>
                N° OT <span className="font-mono font-medium">{ot.codigo}</span> (no se modifica).
              </>
            ) : (
              "El N° OT se genera automáticamente al registrar."
            )}
          </p>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <EmpresaField
              empresas={empresas}
              value={empresaId}
              onChange={setEmpresaId}
              onCreated={(empresa) => {
                setEmpresas((prev) => [...prev, empresa].sort((a, b) => a.razonSocial.localeCompare(b.razonSocial)));
                setEmpresaId(empresa.id);
              }}
            />
            <CatalogoField
              tipo="proyecto"
              items={conActual("proyecto", ot?.proyecto)}
              value={proyectoId}
              onChange={setProyectoId}
              onCreated={(item) => {
                agregarAlCatalogo("proyecto", item);
                setProyectoId(item.id);
              }}
            />
            <CatalogoField
              tipo="curso"
              items={conActual("curso", ot?.curso)}
              value={cursoId}
              onChange={setCursoId}
              onCreated={(item) => {
                agregarAlCatalogo("curso", item);
                setCursoId(item.id);
              }}
            />
            <Field label="Modalidad" htmlFor="modalidad">
              <select
                id="modalidad"
                value={modalidad}
                onChange={(e) => setModalidad(e.target.value as Modalidad | "")}
                className={inputClass}
              >
                <option value="">Seleccione…</option>
                {opciones.modalidades.map((m) => (
                  <option key={m} value={m}>
                    {MODALIDAD_LABELS[m]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Fecha del curso" htmlFor="fechaCurso">
              <input
                id="fechaCurso"
                type="date"
                value={fechaCurso}
                onChange={(e) => setFechaCurso(e.target.value)}
                className={inputClass}
              />
            </Field>
            {/* Instructor: uno del catálogo o un nombre escrito (se sugieren también los ya usados) */}
            <NombreConSugerencias
              id="instructor"
              label="Instructor"
              value={instructor}
              onChange={setInstructor}
              sugerencias={[...catalogos.instructor.map((i) => i.nombre), ...opciones.instructoresEscritos]}
              maxLength={200}
            />
            <Field label="Certificadora" htmlFor="certificadora">
              <select
                id="certificadora"
                value={certificadora}
                onChange={(e) => setCertificadora(e.target.value as Certificadora | "")}
                className={inputClass}
              >
                <option value="">Seleccione…</option>
                {opciones.certificadoras.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </section>

        <section className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-4">
            <div>
              <h2 className="text-base font-semibold text-black dark:text-zinc-50">
                Participantes{" "}
                <span className="text-sm font-normal text-zinc-500">
                  ({personas.length}
                  {personas.length > 0 && ` · ${aprobados} ${aprobados === 1 ? "aprobado" : "aprobados"}`})
                </span>
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                {ot
                  ? "Los participantes nuevos recibirán su código de certificado al guardar."
                  : "Cada participante recibirá su código de certificado al registrar la OT."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModal({ modo: "agregar", id: nextModalId++ })}
              className={primaryButtonClass}
            >
              <span aria-hidden="true" className="text-base leading-none">
                +
              </span>
              Agregar participante
            </button>
          </div>

          {personas.length === 0 ? (
            <div className="border-t border-black/[.06] px-5 py-10 text-center dark:border-white/[.08]">
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Aún no hay participantes</p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Use &quot;Agregar participante&quot; para registrar al menos uno.
              </p>
            </div>
          ) : (
            <div className="relative overflow-x-auto border-t border-black/[.06] dark:border-white/[.08]">
              <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
                <thead className="bg-zinc-50/80 dark:bg-white/[.03]">
                  <tr>
                    <th className={`${thClass} w-10`}>#</th>
                    {ot && <th className={thClass}>Código</th>}
                    <th className={thClass}>DNI</th>
                    <th className={thClass}>Apellidos y nombres</th>
                    <th className={thClass}>N° de veces</th>
                    <th className={thClass}>Aprobó</th>
                    <th className={thClass}>Comentarios</th>
                    <th className={`${thClass} text-right`}>
                      <span className="sr-only">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
                  {personas.map((p, index) => (
                    <tr key={p.key} className="hover:bg-zinc-50 dark:hover:bg-white/[.03]">
                      <td className={`${tdClass} tabular-nums text-zinc-500`}>{index + 1}</td>
                      {ot && (
                        <td className={`${tdClass} font-mono text-xs`}>
                          {p.codigo ?? (
                            <span className="rounded-full bg-blue-50 px-2 py-0.5 font-sans font-medium text-blue-700 ring-1 ring-inset ring-blue-600/20 dark:bg-blue-950/50 dark:text-blue-300">
                              Nuevo
                            </span>
                          )}
                        </td>
                      )}
                      <td className={`${tdClass} font-mono`}>{p.dni}</td>
                      <td className={tdClass}>
                        {p.apellidos}, {p.nombres}
                      </td>
                      <td className={tdClass}>{p.numeroVeces ? NUMERO_VECES_LABELS[p.numeroVeces] : "—"}</td>
                      <td className={tdClass}>
                        <AproboBadge aprobo={p.aprobo} />
                      </td>
                      <td className={`${tdClass} max-w-[14rem] truncate text-zinc-500`} title={p.comentarios}>
                        {p.comentarios || "—"}
                      </td>
                      <td className={`${tdClass} text-right`}>
                        <div className="flex justify-end gap-1">
                          <RowButton onClick={() => setModal({ modo: "editar", key: p.key })}>
                            Editar<span className="sr-only"> participante {index + 1}</span>
                          </RowButton>
                          <RowButton danger onClick={() => quitar(p)}>
                            Quitar<span className="sr-only"> participante {index + 1}</span>
                          </RowButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="sticky bottom-0 -mx-4 flex justify-end gap-3 border-t border-black/[.08] bg-zinc-50/95 px-4 py-3 backdrop-blur dark:border-white/[.145] dark:bg-black/90 sm:-mx-6 sm:px-6">
          <Link href={ot ? `/ot-personas/${ot.id}` : "/ot-personas"} className={secondaryButtonClass}>
            Cancelar
          </Link>
          <button type="submit" disabled={pending} className={primaryButtonClass}>
            {ot ? (pending ? "Guardando…" : "Guardar cambios") : pending ? "Registrando…" : "Registrar OT"}
          </button>
        </div>
      </form>

      {/* El modal va fuera del <form> principal: los formularios no pueden anidarse */}
      {modal && (
        <PersonaModal
          key={modal.modo === "editar" ? `editar-${modal.key}` : `agregar-${modal.id}`}
          titulo={
            modal.modo === "editar"
              ? `Editar participante ${personas.findIndex((p) => p.key === modal.key) + 1}`
              : "Agregar participante"
          }
          inicial={modal.modo === "editar" ? (editando ?? personaVacia()) : personaVacia()}
          cursoId={cursoId}
          otId={ot?.id}
          dnisOcupados={personas.filter((p) => modal.modo !== "editar" || p.key !== modal.key).map((p) => p.dni)}
          permitirOtro={modal.modo === "agregar"}
          onGuardar={guardarPersona}
          onCerrar={() => setModal(null)}
        />
      )}
    </>
  );
}

function RowButton({
  danger,
  onClick,
  children,
}: {
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
        danger
          ? "text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
          : "text-zinc-600 hover:bg-black/[.05] dark:text-zinc-300 dark:hover:bg-white/[.08]"
      }`}
    >
      {children}
    </button>
  );
}
