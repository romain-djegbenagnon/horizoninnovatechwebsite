"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Send, Loader2, AlertCircle } from "lucide-react";
import { Field, Input, Select, Textarea } from "./fields";
import { isValidEmail, isValidPhone } from "@/lib/validation";
import { saveContactMessage } from "@/lib/requests";

const SUBJECTS = [
  "Demande d'information",
  "Devis / étude de projet",
  "Suivi de chantier",
  "Recrutement",
  "Partenariat",
  "Autre sujet",
];

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; reference: string };

export function ContactForm() {
  const [state, setState] = useState<State>({ status: "idle" });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data = {
      name: String(form.get("name") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      subject: String(form.get("subject") ?? SUBJECTS[0]),
      message: String(form.get("message") ?? "").trim(),
      website: String(form.get("website") ?? ""),
    };

    if (data.name.length < 2) return setState({ status: "error", message: "Merci d'indiquer votre nom." });
    if (data.phone && !isValidPhone(data.phone))
      return setState({ status: "error", message: "Numéro de téléphone invalide." });
    if (!data.phone && !data.email)
      return setState({ status: "error", message: "Indiquez un téléphone ou un e-mail pour être recontacté." });
    if (data.email && !isValidEmail(data.email))
      return setState({ status: "error", message: "Adresse e-mail invalide." });
    if (data.message.length < 10)
      return setState({ status: "error", message: "Votre message est trop court (10 caractères minimum)." });

    setState({ status: "loading" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; reference?: string; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error ?? "L'envoi a échoué. Réessayez dans un instant.");

      const reference = json.reference ?? "MSG-LOCAL";
      saveContactMessage({
        reference,
        createdAt: new Date().toISOString(),
        name: data.name,
        phone: data.phone,
        email: data.email || undefined,
        subject: data.subject,
        message: data.message,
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
      <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-8 text-center" role="status">
        <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" aria-hidden />
        <h2 className="font-display mt-4 text-2xl font-extrabold text-[var(--color-navy-900)]">Message envoyé !</h2>
        <p className="mx-auto mt-2 max-w-md text-[15px] text-slate-600">
          Nous vous répondrons rapidement. Référence :{" "}
          <strong className="font-mono text-[var(--color-navy-900)]">{state.reference}</strong>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {/* Honeypot anti-spam (Phase C) : champ invisible, ignore par les humains. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      {state.status === "error" && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[15px] text-red-800" role="alert">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          {state.message}
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nom complet" htmlFor="c-name" required>
          <Input id="c-name" name="name" autoComplete="name" placeholder="Votre nom" required />
        </Field>
        <Field label="Téléphone" htmlFor="c-phone">
          <Input id="c-phone" name="phone" type="tel" autoComplete="tel" placeholder="+229 01 XX XX XX XX" />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Adresse e-mail" htmlFor="c-email">
          <Input id="c-email" name="email" type="email" autoComplete="email" placeholder="vous@exemple.com" />
        </Field>
        <Field label="Sujet" htmlFor="c-subject" required>
          <Select id="c-subject" name="subject" defaultValue={SUBJECTS[0]}>
            {SUBJECTS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Votre message" htmlFor="c-message" required hint="Téléphone ou e-mail requis pour vous recontacter.">
        <Textarea id="c-message" name="message" rows={6} required placeholder="Écrivez votre message…" />
      </Field>
      <button
        type="submit"
        disabled={state.status === "loading"}
        className="btn-shine inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand-600)] px-7 py-3.5 text-base font-semibold text-white shadow-md transition hover:bg-[var(--color-brand-500)] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {state.status === "loading" ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Envoi…
          </>
        ) : (
          <>
            <Send className="h-5 w-5" aria-hidden /> Envoyer le message
          </>
        )}
      </button>
    </form>
  );
}
