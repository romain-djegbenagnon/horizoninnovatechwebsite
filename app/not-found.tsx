import Link from "next/link";
import { ArrowRight, Home } from "lucide-react";

export default function NotFound() {
  return (
    <section className="blueprint-grid flex items-center bg-[var(--color-navy-950)] pb-24 pt-44">
      <div className="mx-auto max-w-2xl px-4 text-center sm:px-6">
        <p className="font-display text-[110px] font-black leading-none text-white/10 sm:text-[150px]" aria-hidden>
          404
        </p>
        <h1 className="font-display -mt-6 text-3xl font-extrabold text-white sm:text-4xl">
          Cette page s&apos;est perdue sur le chantier
        </h1>
        <p className="mx-auto mt-4 max-w-md text-[17px] leading-relaxed text-white/70">
          La page que vous cherchez n&apos;existe plus ou a été déplacée. Revenez à l&apos;accueil ou parcourez nos
          réalisations.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-shine inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand-600)] px-6 py-3.5 font-semibold text-white transition hover:bg-[var(--color-brand-500)]">
            <Home className="h-5 w-5" aria-hidden />
            Retour à l&apos;accueil
          </Link>
          <Link href="/realisations" className="inline-flex items-center gap-2 rounded-lg border-2 border-white/30 px-6 py-3.5 font-semibold text-white transition hover:border-white hover:bg-white/10">
            Nos réalisations
            <ArrowRight className="h-5 w-5" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
