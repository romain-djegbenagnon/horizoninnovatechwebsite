"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Info, Loader2 } from "lucide-react";
import { Field, Input } from "@/components/forms/fields";
import { PasswordChecklist } from "./PasswordChecklist";
import { validatePassword } from "@/lib/password-policy";

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success" };

/**
 * Formulaire de définition d'un nouveau mot de passe, atteint via le
 * bouton « Réinitialiser votre mot de passe » de l'e-mail reçu.
 * Le code est pré-rempli depuis le lien (?token=...) mais reste modifiable ;
 * il n'est affiché en champ que lorsque le lien n'en contient pas.
 * Présentation identique à l'écran de connexion du tableau de bord.
 */
export function ResetPasswordForm({ initialToken }: { initialToken: string }) {
  const [token, setToken] = useState(initialToken);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const pwError = validatePassword(password);
    if (pwError) {
      setState({ status: "error", message: pwError });
      return;
    }
    if (password !== confirm) {
      setState({ status: "error", message: "Les mots de passe ne correspondent pas." });
      return;
    }
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset", token, newPassword: password }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error ?? "Réinitialisation impossible.");
      setState({ status: "success" });
    } catch (err) {
      setState({
        status: "error",
        message: err instanceof Error ? err.message : "Réinitialisation impossible.",
      });
    }
  }

  if (state.status === "success") {
    return (
      <>
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald-600 text-white">
          <CheckCircle2 className="h-7 w-7" aria-hidden />
        </span>
        <h1 className="font-display mt-5 text-2xl font-extrabold text-[var(--color-navy-900)]">
          Mot de passe réinitialisé
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
          Votre nouveau mot de passe est actif. Vous pouvez maintenant vous connecter au tableau de bord.
        </p>
        <a
          href="/admin"
          className="btn-shine mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--color-brand-600)] px-6 py-3.5 font-semibold text-white transition hover:bg-[var(--color-brand-500)]"
        >
          Aller à la connexion
        </a>
      </>
    );
  }

  return (
    <>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {state.status === "error" && (
          <p className="flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {state.message}
          </p>
        )}

        {initialToken ? (
          <input type="hidden" value={token} readOnly aria-hidden tabIndex={-1} />
        ) : (
          <Field label="Code de réinitialisation reçu par e-mail" htmlFor="reset-token" required>
            <Input id="reset-token" value={token} onChange={(e) => setToken(e.target.value)} className="font-mono" autoComplete="off" required />
          </Field>
        )}
        <Field label="Nouveau mot de passe" htmlFor="reset-password" required>
          <Input id="reset-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
        </Field>
        <PasswordChecklist password={password} />
        <Field label="Confirmer le nouveau mot de passe" htmlFor="reset-confirm" required>
          <Input id="reset-confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
        </Field>

        <button
          type="submit"
          disabled={state.status === "loading"}
          className="btn-shine w-full rounded-lg bg-[var(--color-brand-600)] px-6 py-3.5 font-semibold text-white transition hover:bg-[var(--color-brand-500)] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {state.status === "loading" ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Changement en cours…
            </span>
          ) : (
            "Changer le mot de passe"
          )}
        </button>
      </form>

      <div className="mt-5 text-sm">
        <a href="/admin" className="font-semibold text-slate-600 transition hover:text-[var(--color-brand-600)]">
          ← Retour à la connexion
        </a>
      </div>

      <p className="mt-5 flex items-start gap-2 rounded-lg bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span>
          Le lien de réinitialisation est valable 15 minutes et à usage unique. Si vous n&apos;êtes pas à
          l&apos;origine de cette demande, ignorez l&apos;e-mail reçu : votre mot de passe reste inchangé.
        </span>
      </p>
    </>
  );
}
