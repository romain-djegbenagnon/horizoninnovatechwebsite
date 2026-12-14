"use client";

import { useState, type FormEvent } from "react";
import { Info, Plus, Trash2, X } from "lucide-react";
import { Field, Input, Select } from "@/components/forms/fields";
import { ADMIN_PASSWORD_KEY, formatDateFr, reloadAdminDB, saveUsers, useUsers, type AdminUser } from "@/lib/admin-store";

/**
 * Comptes utilisateurs de démonstration (phase frontend).
 * Phase 2 : ces comptes seront gérés par Auth.js + table `User` PostgreSQL,
 * avec mots de passe hachés et rôles vérifiés côté serveur.
 */
export function UsersManager() {
  const users = useUsers();
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<AdminUser["role"]>("Éditeur");
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return setError("Le nom est requis.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return setError("Adresse e-mail invalide.");
    if (password.length < 8) return setError("Mot de passe trop court (8 caractères minimum).");

    try {
      const token = sessionStorage.getItem(ADMIN_PASSWORD_KEY) ?? "";
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token.includes(".")) headers.Authorization = `Bearer ${token}`;
      else headers["x-admin-password"] = token;
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers,
        body: JSON.stringify({ action: "register", name: name.trim(), email: email.trim(), password, role }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error ?? "Création impossible.");
      reloadAdminDB();
      setName("");
      setEmail("");
      setPassword("");
      setRole("Éditeur");
      setError("");
      setFormOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Création impossible.");
    }
  }

  function remove(user: AdminUser) {
    const admins = users.filter((u) => u.role === "Administrateur");
    if (user.role === "Administrateur" && admins.length <= 1) {
      window.alert("Impossible de supprimer le dernier compte administrateur.");
      return;
    }
    if (window.confirm(`Supprimer le compte de ${user.name} (${user.email}) ?`)) {
      saveUsers(users.filter((u) => u.id !== user.id));
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-extrabold text-[var(--color-navy-900)]">
          Utilisateurs <span className="text-base font-semibold text-slate-400">({users.length})</span>
        </h2>
        <button
          type="button"
          onClick={() => { setFormOpen((v) => !v); setError(""); }}
          className="btn-shine inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-brand-600)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--color-brand-500)]"
        >
          <Plus className="h-4 w-4" aria-hidden /> Nouvel utilisateur
        </button>
      </div>

      <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        Comptes de démonstration : les mots de passe sont hachés côté serveur (scrypt), jamais en clair.
        La phase base de données les remplacera par de vrais comptes Auth.js.
      </p>

      {formOpen && (
        <form onSubmit={onSubmit} className="mt-5 space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 sm:p-8">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[var(--color-navy-900)]">Nouvel utilisateur</h3>
            <button type="button" onClick={() => setFormOpen(false)} aria-label="Fermer le formulaire" className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Nom complet" htmlFor="usr-name" required>
              <Input id="usr-name" value={name} onChange={(e) => setName(e.target.value)} required />
            </Field>
            <Field label="Adresse e-mail" htmlFor="usr-email" required>
              <Input id="usr-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </Field>
            <Field label="Mot de passe" htmlFor="usr-password" required hint="8 caractères minimum, haché côté serveur">
              <Input id="usr-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
            </Field>
            <Field label="Rôle" htmlFor="usr-role" required>
              <Select id="usr-role" value={role} onChange={(e) => setRole(e.target.value as AdminUser["role"])}>
                <option>Éditeur</option>
                <option>Administrateur</option>
              </Select>
            </Field>
          </div>
          <button type="submit" className="btn-shine rounded-lg bg-[var(--color-brand-600)] px-6 py-3 text-[15px] font-semibold text-white transition hover:bg-[var(--color-brand-500)]">
            Créer le compte
          </button>
        </form>
      )}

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
            <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${u.role === "Administrateur" ? "bg-[var(--color-brand-600)]/10 text-[var(--color-brand-600)]" : "bg-slate-100 text-slate-600"}`}>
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
      </ul>
    </div>
  );
}
