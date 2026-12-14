"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Info, KeyRound, RotateCcw, Trash2 } from "lucide-react";
import { Field, Input } from "@/components/forms/fields";
import {
  ADMIN_PASSWORD_KEY,
  ADMIN_SESSION_KEY,
  SETTINGS_SEED,
  notifyAdminStore,
  reloadAdminDB,
  saveSettings,
  useSettings,
  useUsers,
  type SiteSettings,
} from "@/lib/admin-store";

/**
 * Paramètres généraux du site (phase frontend, stockage local).
 * Phase 2 : ces valeurs alimenteront le pied de page, la carte et les
 * métadonnées SEO depuis la base de données.
 */
type SessionInfo = { sub: string; email: string; role: string };

/** Charge utile du jeton de session (affichage uniquement ; le serveur revérifie la signature). */
function readSessionInfo(): SessionInfo | null {
  try {
    const token = sessionStorage.getItem(ADMIN_PASSWORD_KEY) ?? "";
    const [body] = token.split(".");
    if (!body) return null;
    const b64 = body.replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64.padEnd(Math.ceil(b64.length / 4) * 4, "=");
    return JSON.parse(atob(padded)) as SessionInfo;
  } catch {
    return null;
  }
}

export function SettingsManager() {
  const settings = useSettings();
  const [draft, setDraft] = useState<SiteSettings | null>(null);
  const [saved, setSaved] = useState(false);
  const current = draft ?? settings;

  /* Mon compte : changement de mot de passe et suppression du compte connecté */
  const users = useUsers();
  const sessionInfo = readSessionInfo();
  const currentUser =
    users.find((u) => u.id === sessionInfo?.sub) ??
    users.find((u) => u.email.toLowerCase() === sessionInfo?.email?.toLowerCase());
  const isLastAdmin =
    currentUser?.role === "Administrateur" &&
    users.filter((u) => u.role === "Administrateur").length <= 1;

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwdError, setPwdError] = useState("");
  const [pwdSuccess, setPwdSuccess] = useState("");
  const [pwdBusy, setPwdBusy] = useState(false);

  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);

  function set(patch: Partial<SiteSettings>) {
    setDraft({ ...current, ...patch });
    setSaved(false);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    saveSettings({
      ...current,
      latitude: Number.isFinite(current.latitude) ? current.latitude : SETTINGS_SEED.latitude,
      longitude: Number.isFinite(current.longitude) ? current.longitude : SETTINGS_SEED.longitude,
      facebookUrl: current.facebookUrl.trim(),
      linkedinUrl: current.linkedinUrl.trim(),
      tiktokUrl: current.tiktokUrl.trim(),
    });
    setSaved(true);
  }

  function reset() {
    if (window.confirm("Restaurer les paramètres par défaut ? Vos modifications seront perdues.")) {
      saveSettings(SETTINGS_SEED);
      setDraft(null);
      setSaved(false);
    }
  }

  async function postAccountAuth(body: Record<string, unknown>) {
    const token = sessionStorage.getItem(ADMIN_PASSWORD_KEY) ?? "";
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token.includes(".")) headers.Authorization = `Bearer ${token}`;
    else headers["x-admin-password"] = token;
    const res = await fetch("/api/admin/auth", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
    const json = (await res.json().catch(() => ({}))) as { ok?: boolean; token?: string; error?: string };
    return { res, json };
  }

  async function onChangePassword(e: FormEvent) {
    e.preventDefault();
    setPwdError("");
    setPwdSuccess("");
    if (newPassword !== confirmPassword) return setPwdError("Les nouveaux mots de passe ne correspondent pas.");
    if (newPassword.length < 8) return setPwdError("Mot de passe trop court (8 caractères minimum).");
    setPwdBusy(true);
    try {
      const { res, json } = await postAccountAuth({ action: "change-password", currentPassword, newPassword });
      if (!res.ok || !json.ok) throw new Error(json.error ?? "Changement de mot de passe impossible.");
      if (json.token) sessionStorage.setItem(ADMIN_PASSWORD_KEY, json.token);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwdSuccess("Mot de passe modifié avec succès.");
      reloadAdminDB();
    } catch (err) {
      setPwdError(err instanceof Error ? err.message : "Changement de mot de passe impossible.");
    } finally {
      setPwdBusy(false);
    }
  }

  async function onDeleteAccount(e: FormEvent) {
    e.preventDefault();
    setDeleteError("");
    if (isLastAdmin)
      return setDeleteError(
        "Impossible de supprimer le dernier compte administrateur. Créez un autre administrateur depuis « Utilisateurs » avant de supprimer ce compte.",
      );
    const label = currentUser ? `${currentUser.name} (${currentUser.email})` : (sessionInfo?.email ?? "votre compte");
    if (!window.confirm(`Supprimer définitivement le compte ${label} ? Cette action est irréversible.`)) return;
    setDeleteBusy(true);
    try {
      const { res, json } = await postAccountAuth({ action: "delete-account", password: deletePassword });
      if (!res.ok || !json.ok) throw new Error(json.error ?? "Suppression du compte impossible.");
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
      sessionStorage.removeItem(ADMIN_PASSWORD_KEY);
      reloadAdminDB();
      notifyAdminStore();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Suppression du compte impossible.");
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="space-y-6">
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-extrabold text-[var(--color-navy-900)]">Paramètres</h2>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 transition hover:text-[var(--color-brand-600)] hover:ring-[var(--color-brand-500)]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden /> Réinitialiser
        </button>
      </div>

      <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        Ces paramètres sont enregistrés sur le serveur et appliqués au site public (pied de page, coordonnées,
        carte). Le jeton Mapbox reste une variable d&apos;environnement, jamais stocké ici.
      </p>

      {saved && (
        <p className="flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-[15px] font-medium text-emerald-800" role="status">
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden /> Paramètres enregistrés.
        </p>
      )}

      <div className="space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 sm:p-8">
        <h3 className="font-display text-lg font-bold text-[var(--color-navy-900)]">Identité du site</h3>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nom de l'entreprise" htmlFor="set-name">
            <Input id="set-name" value={current.siteName} onChange={(e) => set({ siteName: e.target.value })} />
          </Field>
          <Field label="Slogan / activité" htmlFor="set-tagline">
            <Input id="set-tagline" value={current.tagline} onChange={(e) => set({ tagline: e.target.value })} />
          </Field>
        </div>
      </div>

      <div className="space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 sm:p-8">
        <h3 className="font-display text-lg font-bold text-[var(--color-navy-900)]">Coordonnées publiques</h3>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Téléphone affiché" htmlFor="set-phone">
            <Input id="set-phone" value={current.phoneDisplay} onChange={(e) => set({ phoneDisplay: e.target.value })} />
          </Field>
          <Field label="Numéro WhatsApp (international, sans +)" htmlFor="set-whatsapp" hint="Ex : 2290100000000">
            <Input id="set-whatsapp" value={current.whatsappNumber} onChange={(e) => set({ whatsappNumber: e.target.value })} />
          </Field>
          <Field label="Adresse e-mail" htmlFor="set-email">
            <Input id="set-email" type="email" value={current.email} onChange={(e) => set({ email: e.target.value })} />
          </Field>
          <Field label="Horaires d'ouverture" htmlFor="set-hours">
            <Input id="set-hours" value={current.hours} onChange={(e) => set({ hours: e.target.value })} />
          </Field>
          <Field label="Adresse" htmlFor="set-address">
            <Input id="set-address" value={current.address} onChange={(e) => set({ address: e.target.value })} />
          </Field>
          <Field label="Précision d'adresse" htmlFor="set-address-detail">
            <Input id="set-address-detail" value={current.addressDetail} onChange={(e) => set({ addressDetail: e.target.value })} />
          </Field>
        </div>
      </div>

      <div className="space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 sm:p-8">
        <h3 className="font-display text-lg font-bold text-[var(--color-navy-900)]">Réseaux sociaux</h3>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="URL Facebook" htmlFor="set-facebook" hint="Page officielle de l'entreprise">
            <Input id="set-facebook" type="url" value={current.facebookUrl} onChange={(e) => set({ facebookUrl: e.target.value })} placeholder="https://www.facebook.com/…" />
          </Field>
          <Field label="URL LinkedIn" htmlFor="set-linkedin" hint="Page entreprise officielle">
            <Input id="set-linkedin" type="url" value={current.linkedinUrl} onChange={(e) => set({ linkedinUrl: e.target.value })} placeholder="https://www.linkedin.com/company/…" />
          </Field>
          <Field label="URL TikTok" htmlFor="set-tiktok" hint="Compte officiel de l'entreprise">
            <Input id="set-tiktok" type="url" value={current.tiktokUrl} onChange={(e) => set({ tiktokUrl: e.target.value })} placeholder="https://www.tiktok.com/@…" />
          </Field>
        </div>
        <p className="text-[13px] text-slate-500">
          Ces URL alimentent les icônes Facebook, LinkedIn et TikTok du pied de page et de la bannière
          de consentement aux cookies. Laissez un champ vide pour garder le lien « # » sur ce réseau.
        </p>
      </div>

      <div className="space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 sm:p-8">
        <h3 className="font-display text-lg font-bold text-[var(--color-navy-900)]">Carte (page Contact)</h3>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Latitude du bureau" htmlFor="set-lat">
            <Input
              id="set-lat"
              type="number"
              step="any"
              value={current.latitude}
              onChange={(e) => set({ latitude: Number.parseFloat(e.target.value) })}
            />
          </Field>
          <Field label="Longitude du bureau" htmlFor="set-lng">
            <Input
              id="set-lng"
              type="number"
              step="any"
              value={current.longitude}
              onChange={(e) => set({ longitude: Number.parseFloat(e.target.value) })}
            />
          </Field>
        </div>
        <p className="text-[13px] text-slate-500">
          Le jeton Mapbox se configure par variable d&apos;environnement (<code className="font-mono">NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN</code>),
          jamais dans cette page.
        </p>
      </div>

      <button
        type="submit"
        className="btn-shine rounded-lg bg-[var(--color-brand-600)] px-7 py-3.5 text-[15px] font-semibold text-white shadow-sm transition hover:bg-[var(--color-brand-500)]"
      >
        Enregistrer les paramètres
      </button>
    </form>

    {/* Mon compte : changer le mot de passe du compte connecté */}
    <section className="space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 sm:p-8" aria-label="Changer le mot de passe">
      <h3 className="font-display flex items-center gap-2.5 text-lg font-bold text-[var(--color-navy-900)]">
        <KeyRound className="h-5 w-5 text-[var(--color-brand-600)]" aria-hidden />
        Mon compte — changer le mot de passe
      </h3>
      <p className="text-[15px] text-slate-600">
        Connecté en tant que{" "}
        <strong>
          {currentUser ? `${currentUser.name} (${currentUser.email})` : (sessionInfo?.email ?? "…")}
        </strong>
        . Saisissez votre mot de passe actuel puis choisissez-en un nouveau.
      </p>
      {pwdError && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{pwdError}</p>}
      {pwdSuccess && (
        <p className="flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-[15px] font-medium text-emerald-800" role="status">
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden /> {pwdSuccess}
        </p>
      )}
      <form onSubmit={onChangePassword} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Mot de passe actuel" htmlFor="acc-current-password" required>
            <Input id="acc-current-password" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" required />
          </Field>
          <Field label="Nouveau mot de passe" htmlFor="acc-new-password" required hint="8 caractères minimum">
            <Input id="acc-new-password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" required />
          </Field>
          <Field label="Confirmer le nouveau mot de passe" htmlFor="acc-confirm-password" required>
            <Input id="acc-confirm-password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" required />
          </Field>
        </div>
        <button
          type="submit"
          disabled={pwdBusy}
          className="btn-shine rounded-lg bg-[var(--color-brand-600)] px-6 py-3 text-[15px] font-semibold text-white shadow-sm transition hover:bg-[var(--color-brand-500)] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pwdBusy ? "Modification en cours…" : "Modifier le mot de passe"}
        </button>
      </form>
    </section>

    {/* Mon compte : supprimer le compte connecté */}
    <section className="space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-red-200 sm:p-8" aria-label="Supprimer mon compte">
      <h3 className="font-display flex items-center gap-2.5 text-lg font-bold text-red-700">
        <Trash2 className="h-5 w-5" aria-hidden />
        Supprimer mon compte
      </h3>
      <p className="text-[15px] leading-relaxed text-slate-600">
        Supprime définitivement votre propre compte administrateur et vous déconnecte immédiatement.
        Cette action est irréversible : saisissez votre mot de passe pour confirmer.
      </p>
      {isLastAdmin && (
        <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-800" role="alert">
          Vous êtes le dernier compte administrateur : la suppression est bloquée pour ne pas verrouiller
          l&apos;accès au site. Créez ou promouvez un autre administrateur depuis « Utilisateurs », puis
          reconnectez-vous avec ce compte pour supprimer celui-ci.
        </p>
      )}
      {deleteError && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{deleteError}</p>}
      <form onSubmit={onDeleteAccount} className="flex flex-wrap items-end gap-4">
        <div className="min-w-0 flex-1 basis-52">
          <Field label="Votre mot de passe pour confirmer" htmlFor="acc-delete-password" required>
            <Input id="acc-delete-password" type="password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} autoComplete="current-password" required />
          </Field>
        </div>
        <button
          type="submit"
          disabled={deleteBusy || isLastAdmin}
          className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-6 py-3 text-[15px] font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Trash2 className="h-4 w-4" aria-hidden />
          {deleteBusy ? "Suppression en cours…" : "Supprimer mon compte"}
        </button>
      </form>
    </section>
    </div>
  );
}
