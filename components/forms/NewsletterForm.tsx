"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Mail, Send } from "lucide-react";

/** Mini-formulaire d'inscription newsletter (double opt-in, Phase D). */
export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const website = String(new FormData(e.currentTarget).get("website") ?? "");
    setState("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website }),
      });
      if (!res.ok) throw new Error("Inscription impossible pour le moment.");
      setState("done");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <p role="status" className="mt-4 flex items-start gap-2 text-sm text-emerald-300">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        Merci ! Vérifiez votre boîte e-mail pour confirmer votre inscription.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-4" noValidate>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <label htmlFor="newsletter-email" className="sr-only">
        Votre adresse e-mail pour la newsletter
      </label>
      <div className="flex overflow-hidden rounded-lg bg-white/10 ring-1 ring-white/15 focus-within:ring-[var(--color-brand-400)]">
        <span className="grid place-items-center pl-3 text-white/50" aria-hidden>
          <Mail className="h-4 w-4" />
        </span>
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Votre e-mail"
          className="w-full bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-white/40 focus:outline-none"
        />
        <button
          type="submit"
          disabled={state === "loading"}
          className="shrink-0 bg-[var(--color-brand-600)] px-4 text-sm font-semibold text-white transition hover:bg-[var(--color-brand-500)] disabled:opacity-60"
        >
          <Send className="h-4 w-4" aria-hidden /> <span className="sr-only">S’inscrire</span>
        </button>
      </div>
      {state === "error" && (
        <p role="alert" className="mt-2 text-sm text-red-300">
          Adresse invalide ou inscription impossible. Réessayez dans un instant.
        </p>
      )}
      <p className="mt-2 text-xs text-white/45">
        Confirmation par e-mail requise. Désinscription en un clic, à tout moment.
      </p>
    </form>
  );
}
