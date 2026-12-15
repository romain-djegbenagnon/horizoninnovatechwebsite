"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Loader2, Search } from "lucide-react";
import { Field, Input } from "@/components/forms/fields";
import type { QuotePublicStatus } from "@/lib/requests";

const STEPS = ["Nouvelle", "En cours", "Traitée"] as const;

/** Suivi public d'une demande de devis par référence (Phase D). */
export default function SuiviPage() {
  const [reference, setReference] = useState("");
  const [state, setState] = useState<
    | { status: "idle" | "loading" }
    | { status: "error"; message: string }
    | { status: "found"; quote: QuotePublicStatus }
  >({ status: "idle" });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState({ status: "loading" });
    try {
      const res = await fetch(
        `/api/suivi?reference=${encodeURIComponent(reference.trim())}`,
      );
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        reference?: string;
        status?: QuotePublicStatus["status"];
        projectType?: string;
        createdAt?: string;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.reference || !json.status) {
        throw new Error(json.error ?? "Recherche impossible pour le moment.");
      }
      setState({
        status: "found",
        quote: {
          reference: json.reference,
          status: json.status,
          projectType: json.projectType ?? "",
          createdAt: json.createdAt ?? "",
        },
      });
    } catch (err) {
      setState({
        status: "error",
        message: err instanceof Error ? err.message : "Recherche impossible pour le moment.",
      });
    }
  }

  const found = state.status === "found" ? state.quote : null;
  const stepIndex = found ? STEPS.indexOf(found.status) : -1;

  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-[13px] font-bold uppercase tracking-[0.22em] text-[var(--color-brand-600)]">
        Suivi de demande
      </p>
      <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-[var(--color-navy-900)] sm:text-4xl">
        Où en est mon devis ?
      </h1>
      <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-slate-600">
        Saisissez la référence reçue lors de votre demande (format{" "}
        <span className="font-mono font-semibold text-[var(--color-navy-900)]">DEV-2026-XXXXX</span>)
        pour connaître son statut d’avancement.
      </p>

      <form onSubmit={onSubmit} className="mt-8 flex flex-wrap items-end gap-3" noValidate>
        <div className="min-w-[260px] flex-1">
          <Field label="Référence de suivi" htmlFor="suivi-ref" required>
            <Input
              id="suivi-ref"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="DEV-2026-XXXXX"
              className="font-mono uppercase"
              required
            />
          </Field>
        </div>
        <button
          type="submit"
          disabled={state.status === "loading"}
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand-600)] px-6 py-3 text-[15px] font-semibold text-white shadow-md transition hover:bg-[var(--color-brand-500)] disabled:opacity-60"
        >
          {state.status === "loading" ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Recherche…
            </>
          ) : (
            <>
              <Search className="h-5 w-5" aria-hidden /> Suivre ma demande
            </>
          )}
        </button>
      </form>

      {state.status === "error" && (
        <p role="alert" className="mt-6 flex items-center gap-2 rounded-xl bg-red-50 px-5 py-4 text-[15px] text-red-800">
          <AlertCircle className="h-5 w-5 shrink-0" aria-hidden /> {state.message}
        </p>
      )}

      {found && (
        <section aria-label="Résultat du suivi" className="mt-10 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-lg font-bold text-[var(--color-navy-900)]">{found.reference}</p>
            <span className="rounded-full bg-[var(--color-brand-600)]/10 px-3 py-1 text-sm font-semibold text-[var(--color-brand-600)]">
              {found.status}
            </span>
          </div>
          <p className="mt-2 text-[15px] text-slate-600">
            {found.projectType} — demande reçue le{" "}
            {new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(
              new Date(found.createdAt),
            )}
          </p>

          <ol className="mt-8 grid grid-cols-3 gap-2" aria-label="Avancement">
            {STEPS.map((step, i) => (
              <li key={step} className="text-center">
                <span
                  aria-hidden
                  className={`mx-auto grid h-9 w-9 place-items-center rounded-full text-white ${
                    i <= stepIndex ? "bg-[var(--color-brand-600)]" : "bg-slate-300"
                  }`}
                >
                  {i <= stepIndex ? (
                    <CheckCircle2 className="h-5 w-5" aria-hidden />
                  ) : (
                    <span className="text-sm font-bold">{i + 1}</span>
                  )}
                </span>
                <span className={`mt-2 block text-sm font-medium ${i <= stepIndex ? "text-[var(--color-navy-900)]" : "text-slate-400"}`}>
                  {step}
                </span>
              </li>
            ))}
          </ol>

          <p className="mt-8 text-sm text-slate-500">
            Une question sur votre projet ? Mentionnez cette référence auprès de notre équipe
            (téléphone ou e-mail sur la page Contact) pour un suivi plus rapide.
          </p>
        </section>
      )}
    </main>
  );
}
