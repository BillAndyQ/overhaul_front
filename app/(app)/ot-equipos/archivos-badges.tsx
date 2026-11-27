/** Resumen visual de archivos de un equipo: CERT · IF · IC (verde = cargado) y cantidad de fotos. */
export default function ArchivosBadges({
  certificado,
  informeFinal,
  informeCampo,
  fotos,
}: {
  certificado: boolean;
  informeFinal: boolean;
  informeCampo: boolean;
  fotos: number;
}) {
  const docs: Array<[string, string, boolean]> = [
    ["CERT", "Certificado", certificado],
    ["IF", "Informe final", informeFinal],
    ["IC", "Informe de campo", informeCampo],
  ];
  return (
    <div className="flex gap-1" aria-label="Resumen de archivos">
      {docs.map(([sigla, nombre, cargado]) => (
        <span
          key={sigla}
          title={`${nombre}: ${cargado ? "cargado" : "pendiente"}`}
          className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
            cargado
              ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-950/50 dark:text-emerald-300"
              : "bg-zinc-100 text-zinc-400 dark:bg-white/[.06] dark:text-zinc-500"
          }`}
        >
          {sigla}
          <span className="sr-only">: {cargado ? "cargado" : "pendiente"}</span>
        </span>
      ))}
      <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] font-semibold text-zinc-600 dark:bg-white/[.06] dark:text-zinc-300">
        {fotos} {fotos === 1 ? "foto" : "fotos"}
      </span>
    </div>
  );
}
