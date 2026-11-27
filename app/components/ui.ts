// Clases compartidas de formularios y tablas

export const labelClass = "text-sm font-medium text-zinc-800 dark:text-zinc-200";

export const inputClass =
  "h-10 w-full rounded-lg border border-black/[.12] bg-white px-3 text-sm text-black outline-none transition-colors placeholder:text-zinc-400 focus:border-[#0b2a5b] focus:ring-2 focus:ring-[#0b2a5b]/15 aria-invalid:border-red-500 disabled:opacity-60 dark:border-white/[.18] dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-blue-300 dark:focus:ring-blue-300/20";

export const textareaClass = inputClass.replace("h-10", "min-h-[72px] py-2");

export const cardClass =
  "rounded-2xl border border-black/[.08] bg-white dark:border-white/[.145] dark:bg-zinc-950";

export const primaryButtonClass =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#0b2a5b] px-5 text-sm font-medium text-white transition-colors hover:bg-[#123a7a] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#1e4fa3] dark:hover:bg-[#2a5fbd]";

export const secondaryButtonClass =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-black/[.12] px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-black/[.04] disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/[.18] dark:text-zinc-200 dark:hover:bg-white/[.06]";

export const thClass =
  "whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400";

export const tdClass = "whitespace-nowrap px-4 py-3 text-sm text-zinc-800 dark:text-zinc-200";
