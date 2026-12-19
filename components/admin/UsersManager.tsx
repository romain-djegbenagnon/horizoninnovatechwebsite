"use client";

import { Info, Trash2 } from "lucide-react";
import { formatDateFr, saveUsers, useUsers, type AdminUser } from "@/lib/admin-store";

/**
 * Compte unique du tableau de bord.
 *
 * Le système fonctionne avec UN seul compte : celui du propriétaire,
 * créé lors de la toute première inscription (aucun compte par défaut).
 * Toute inscription ultérieure est refusée côté serveur
 * (« Un compte existe déjà »). Supprimer ce compte réouvre l'inscription.
 */
export function UsersManager() {
  const users = useUsers();

  function remove(user: AdminUser) {
    if (
      window.confirm(
        `Supprimer le compte de ${user.name} (${user.email}) ?\n\n` +
          "C'est l'unique compte du système : après suppression, vous pourrez en créer un nouveau à la prochaine visite.",
      )
    ) {
      saveUsers(users.filter((u) => u.id !== user.id));
    }
  }

  return (
    <div>
      <h2 className="font-display text-2xl font-extrabold text-[var(--color-navy-900)]">
        Utilisateurs <span className="text-base font-semibold text-slate-400">({users.length})</span>
      </h2>

      <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span>
          Compte unique du propriétaire : le système n&apos;accepte qu&apos;un seul compte, créé lors de la première
          inscription (aucun compte par défaut). Si un compte existe déjà, toute nouvelle inscription est refusée
          avec le message « Un compte existe déjà ». Mots de passe hachés côté serveur (scrypt), jamais en clair.
        </span>
      </p>

      <ul className="mt-6 space-y-3">
        {users.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 sm:gap-4">
            <span className="font-display grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[var(--color-navy-900)] text-base font-bold text-white" aria-hidden>
              {u.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="font-display block truncate font-bold text-[var(--color-navy-900)]">{u.name}</span>
              <span className="block truncate text-sm text-slate-500">{u.email} · depuis le {formatDateFr(u.createdAt)}</span>
            </span>
            <span className="shrink-0 rounded-full bg-[var(--color-brand-600)]/10 px-3 py-1 text-xs font-bold text-[var(--color-brand-600)]">
              {u.role}
            </span>
            <button
              type="button"
              onClick={() => remove(u)}
              aria-label={`Supprimer ${u.name}`}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-red-50 text-red-600 transition hover:bg-red-600 hover:text-white"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
            </button>
          </li>
        ))}
        {users.length === 0 && (
          <li className="rounded-2xl bg-white p-8 text-center text-[15px] text-slate-500 ring-1 ring-slate-200/70">
            Aucun compte. Connectez-vous puis créez le compte du propriétaire via l&apos;écran de connexion.
          </li>
        )}
      </ul>
    </div>
  );
}
