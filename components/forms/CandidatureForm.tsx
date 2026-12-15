"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Loader2, Send } from "lucide-react";
import { Field, Input, Select, Textarea } from "./fields";
import { JOBS } from "@/lib/content";
import { isValidEmail, isValidPhone } from "@/lib/validation";

type State =
  | { status: "idle" | "loading" }
  | { status: "error"; message: string }
  | { status: "success"; reference: string };

/** Formulaire de candidature (Phase D) : offre + message + CV optionnel. */
export function CandidatureForm({ initialJobSlug }: { initialJobSlug?: string }) {
  const [state, setState] = useState<State>({ status: "idle" });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data = {
      name: String(form.get("name") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      jobSlug: String(form.get("jobSlug") ?? ""),
      message: String(form.get("message") ?? "").trim(),
      website: String(form.get("website") ?? ""),
    };

    if (data.name.length < 2) return setState({ status: "error", message: "Merci d'indiquer votre nom." });
    if (!isValidPhone(data.phone))
      return setState({ status: "error", message: "Numéro de téléphone invalide." });
    if (data.email && !isValidEmail(data.email))
      return setState({ status: "error", message: "Adresse e-mail invalide." });
    if (data.message.length < 20)
      return setState({ status: "error", message: "Présentez-vous en quelques phrases (20 caractères minimum)." });

    setState({ status: "loading" });
    try {
      // CV optionnel : téléversement préalable via l'endpoint public limite.
      const cv = form.get("cv");
      let cvUrl: string | undefined;
      if (cv instanceof File && cv.size > 0) {
        const up = await fetch("/api/pieces-jointes", {
          method: "POST",
          headers: { "Content-Type": cv.type || "application/octet-stream" },
          body: cv,
        });
        const uj = (await up.json().catch(() => ({}))) as { url?: string; error?: string };
        if (!up.ok || !uj.url) throw new Error(uj.error ?? "L'envoi du CV a échoué.");
        cvUrl = uj.url;
      }

      const res = await fetch("/api/candidatures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, cvUrl }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        reference?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) throw new Error(json.error ?? "L'envoi a échoué. Réessayez dans un instant.");
      setState({ status: "success", reference: json.reference ?? "CAND-LOCAL" });
    } catch (err) {
      setState({
        status: "error",
        message: err instanceof Error ? err.message : "L'envoi a échoué. Réessayez dans un instant.",
      });
    }
  }

  if (state.status === "success") {
    return (
      <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-8 text-center" role="status">
        <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" aria-hidden />
        <h2 className="font-display mt-4 text-2xl font-extrabold text-[var(--color-navy-900)]">
          Candidature envoyée !
        </h2>
        <p className="mx-auto mt-2 max-w-md text-[15px] text-slate-600">
          Merci pour votre intérêt. Référence :{" "}
          <strong className="font-mono text-[var(--color-navy-900)]">{state.reference}</strong>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      {state.status === "error" && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[15px] text-red-800" role="alert">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          {state.message}
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nom complet" htmlFor="cand-name" required>
          <Input id="cand-name" name="name" autoComplete="name" placeholder="Votre nom" required />
        </Field>
        <Field label="Téléphone" htmlFor="cand-phone" required>
          <Input id="cand-phone" name="phone" type="tel" autoComplete="tel" placeholder="+229 01 XX XX XX XX" required />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Adresse e-mail" htmlFor="cand-email">
          <Input id="cand-email" name="email" type="email" autoComplete="email" placeholder="vous@exemple.com" />
        </Field>
        <Field label="Offre visée" htmlFor="cand-job" required>
          <Select id="cand-job" name="jobSlug" defaultValue={initialJobSlug ?? JOBS[0]?.slug} required>
            {JOBS.map((j) => (
              <option key={j.slug} value={j.slug}>
                {j.title}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Votre présentation" htmlFor="cand-message" required hint="Parcours, compétences, motivations…">
        <Textarea id="cand-message" name="message" rows={6} required placeholder="Écrivez votre message…" />
      </Field>
      <Field label="CV (optionnel)" htmlFor="cand-cv" hint="PDF ou image, 5 Mo maximum.">
        <Input id="cand-cv" name="cv" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" />
      </Field>
      <button
        type="submit"
        disabled={state.status === "loading"}
        className="btn-shine inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand-600)] px-7 py-3.5 text-base font-semibold text-white shadow-md transition hover:bg-[var(--color-brand-500)] disabled:opacity-70"
      >
        {state.status === "loading" ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Envoi…
          </>
        ) : (
          <>
            <Send className="h-5 w-5" aria-hidden /> Envoyer ma candidature
          </>
        )}
      </button>
    </form>
  );
}
