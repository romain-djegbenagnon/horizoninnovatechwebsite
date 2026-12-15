"use client";

import { useEffect } from "react";
import Link from "next/link";

/** Frontière d'erreur applicative (Phase E) : message sobre + reprise possible. */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[ui] erreur de page", error.message);
  }, [error]);

  return (
    <main className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--color-navy-900)]">
        Une erreur est survenue
      </h1>
      <p className="mx-auto mt-4 max-w-md text-[16px] leading-relaxed text-slate-600">
        Désolé, cette page n’a pas pu s’afficher. Réessayez, ou revenez à l’accueil — si le
        problème persiste, contactez-nous via la page Contact.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-lg bg-[var(--color-brand-600)] px-6 py-3 text-[15px] font-semibold text-white shadow-md transition hover:bg-[var(--color-brand-500)]"
        >
          Réessayer
        </button>
        <Link
          href="/"
          className="rounded-lg bg-white px-6 py-3 text-[15px] font-semibold text-[var(--color-navy-900)] ring-1 ring-slate-200 transition hover:ring-[var(--color-brand-500)]"
        >
          Retour à l’accueil
        </Link>
      </div>
    </main>
  );
}
