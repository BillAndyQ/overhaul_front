import { logout } from "@/app/actions/auth";
import { getCurrentUser } from "@/app/lib/dal";
import { ROLE_LABELS } from "@/app/lib/definitions";

export default async function UserMenu() {
  const user = await getCurrentUser();

  return (
    <div className="flex items-center gap-3">
      <div className="hidden text-right sm:block">
        <p className="text-sm font-medium leading-tight text-black dark:text-zinc-50">{user.username}</p>
        <p className="text-xs leading-tight text-zinc-500 dark:text-zinc-400">{ROLE_LABELS[user.role]}</p>
      </div>
      <form action={logout}>
        <button
          type="submit"
          className="h-10 rounded-full border border-black/[.08] px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-black/[.04] dark:border-white/[.145] dark:text-zinc-200 dark:hover:bg-[#1a1a1a]"
        >
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}
