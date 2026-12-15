"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Send, Loader2, AlertCircle } from "lucide-react";
import { Field, Input, Select, Textarea } from "./fields";
import { isValidEmail, isValidPhone } from "@/lib/validation";
import { saveQuoteRequest } from "@/lib/requests";
import { SITE } from "@/lib/content";

const PROJECT_TYPES = [
  "Construction d'un bâtiment",
  "Construction / réhabilitation de route",
  "Génie civil (pont, ouvrage d'art…)",
  "Terrassement / aménagement",
  "Rénovation / extension",
  "Autre projet",
];

const BUDGETS = [
  "Moins de 10 millions FCFA",
  "10 à 50 millions FCFA",
  "50 à 200 millions FCFA",
  "Plus de 200 millions FCFA",
  "À définir selon l'étude",
];

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; reference: string };

export function QuoteForm({ phoneDisplay = SITE.phoneDisplay }: { phoneDisplay?: string }) {
  const [state, setState] = useState<State>({ status: "idle" });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data = {
      name: String(form.get("name") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      projectType: String(form.get("projectType") ?? ""),
      location: String(form.get("location") ?? "").trim(),
      budget: String(form.get("budget") ?? ""),
      deadline: String(form.get("deadline") ?? "").trim(),
      description: String(form.get("description") ?? "").trim(),
      website: String(form.get("website") ?? ""),
    };

    if (data.name.length < 2) return setState({ status: "error", message: "Merci d'indiquer votre nom complet." });
    if (!isValidPhone(data.phone))
      return setState({ status: "error", message: "Numéro de téléphone invalide (8 à 15 chiffres)." });
    if (data.email && !isValidEmail(data.email))
      return setState({ status: "error", message: "Adresse e-mail invalide." });
    if (!data.location) return setState({ status: "error", message: "Indiquez le lieu du projet." });
    if (data.description.length < 20)
      return setState({ status: "error", message: "Décrivez votre projet en quelques phrases (20 caractères minimum)." });

    setState({ status: "loading" });
    try {
      // Pièces jointes (Phase D) : téléversement préalable, URLs jointes à la demande.
      const files = form
        .getAll("pieces")
        .filter((f): f is File => f instanceof File && f.size > 0)
        .slice(0, 5);
      const attachments: string[] = [];
      for (const file of files) {
        const up = await fetch("/api/pieces-jointes", {
          method: "POST",
          headers: { "Content-Type": file.type || "application/octet-stream" },
          body: file,
        });
        const uj = (await up.json().catch(() => ({}))) as { url?: string; error?: string };
        if (!up.ok || !uj.url) throw new Error(uj.error ?? "L'envoi d'une pièce jointe a échoué.");
        attachments.push(uj.url);
      }
      if (attachments.length > 0) Object.assign(data, { attachments });

      const res = await fetch("/api/devis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; reference?: string; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error ?? "L'envoi a échoué. Réessayez ou contactez-nous par téléphone.");

      const reference = json.reference ?? `DEV-${new Date().getFullYear()}-LOCAL`;
      saveQuoteRequest({
        reference,
        createdAt: new Date().toISOString(),
        name: data.name,
        phone: data.phone,
        email: data.email || undefined,
        projectType: data.projectType,
        location: data.location,
        budget: data.budget || undefined,
        deadline: data.deadline || undefined,
        description: data.description,
        status: "Nouvelle",
      });
      setState({ status: "success", reference });
    } catch (err) {
      setState({
        status: "error",
        message: err instanceof Error ? err.message : "L'envoi a échoué. Réessayez dans un instant.",
      });
    }
  }

  if (state.status === "success") {
    return (
      <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-8 text-center sm:p-12" role="status">
        <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-600" aria-hidden />
        <h2 className="font-display mt-5 text-2xl font-extrabold text-[var(--color-navy-900)]">
          Demande envoyée avec succès !
        </h2>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-slate-600">
          Merci pour votre confiance. Un conseiller Horizon Innovatech vous recontactera sous{" "}
          <strong>48 h ouvrées</strong> pour étudier votre projet.
        </p>
        <p className="mt-5 inline-block rounded-lg bg-white px-4 py-2 font-mono text-sm font-bold tracking-wide text-[var(--color-navy-900)] ring-1 ring-emerald-200">
          Référence : {state.reference}
        </p>
        <p className="mt-5 text-sm text-slate-500">
          Une urgence ? Appelez-nous au{" "}
          <a href={SITE.phoneHref} className="font-semibold text-[var(--color-brand-600)] underline">
            {phoneDisplay}
          </a>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      {/* Honeypot anti-spam (Phase C) : champ invisible, ignore par les humains. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <Field
        label="Pièces jointes (optionnel)"
        htmlFor="q-files"
        hint="Plans, photos du terrain ou du projet existant — JPG, PNG, WebP ou PDF, 5 Mo maximum par fichier (5 fichiers)."
      >
        <Input id="q-files" name="pieces" type="file" multiple accept="image/png,image/jpeg,image/webp,application/pdf" />
      </Field>
      {state.status === "error" && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[15px] text-red-800" role="alert">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          {state.message}
        </div>
      )}

      <fieldset>
        <legend className="font-display text-lg font-bold text-[var(--color-navy-900)]">1. Vos coordonnées</legend>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <Field label="Nom complet" htmlFor="name" required>
            <Input id="name" name="name" autoComplete="name" placeholder="Ex : Awa DOSSOU" required />
          </Field>
          <Field label="Téléphone (WhatsApp de préférence)" htmlFor="phone" required>
            <Input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="Ex : +229 01 XX XX XX XX" required />
          </Field>
          <Field label="Adresse e-mail" htmlFor="email">
            <Input id="email" name="email" type="email" autoComplete="email" placeholder="vous@exemple.com" />
          </Field>
          <Field label="Lieu du projet" htmlFor="location" required>
            <Input id="location" name="location" placeholder="Ex : Cotonou, quartier Akpakpa" required />
          </Field>
        </div>
      </fieldset>

      <fieldset>
        <legend className="font-display text-lg font-bold text-[var(--color-navy-900)]">2. Votre projet</legend>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <Field label="Type de projet" htmlFor="projectType" required>
            <Select id="projectType" name="projectType" defaultValue={PROJECT_TYPES[0]} required>
              {PROJECT_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
          </Field>
          <Field label="Budget estimé" htmlFor="budget">
            <Select id="budget" name="budget" defaultValue="">
              <option value="">Sélectionner (optionnel)</option>
              {BUDGETS.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </Select>
          </Field>
          <Field label="Délai souhaité" htmlFor="deadline">
            <Input id="deadline" name="deadline" placeholder="Ex : démarrage sous 3 mois" />
          </Field>
        </div>
        <div className="mt-5">
          <Field
            label="Description du projet"
            htmlFor="description"
            required
          >
            <Textarea
              id="description"
              name="description"
              rows={6}
              required
              placeholder="Ex : Construction d'une villa R+1 de 180 m² sur une parcelle de 600 m² à Fidjrossè. Fondations et gros œuvre souhaités, avec finitions complètes…"
            />
          </Field>
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={state.status === "loading"}
        className="btn-shine inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--color-brand-600)] px-8 py-4 text-base font-semibold text-white shadow-md transition hover:bg-[var(--color-brand-500)] disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
      >
        {state.status === "loading" ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Envoi en cours…
          </>
        ) : (
          <>
            <Send className="h-5 w-5" aria-hidden /> Envoyer ma demande de devis
          </>
        )}
      </button>
    </form>
  );
}
