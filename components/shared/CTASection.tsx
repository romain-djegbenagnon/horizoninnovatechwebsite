import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";
import { SITE } from "@/lib/content";

export function CTASection() {
  return (
    <section className="relative overflow-hidden bg-[var(--color-navy-900)]">
      <div className="blueprint-grid absolute inset-0" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl">
              Un projet de construction ou de voirie ?
            </h2>
            <p className="mt-3 text-[17px] leading-relaxed text-white/70">
              Étude et devis, détaillés et sans engagement. Réponse sous 48 h ouvrées.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/devis"
              className="btn-shine inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand-600)] px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-orange-950/40 transition hover:bg-[var(--color-brand-500)]"
            >
              Demander un devis
              <ArrowRight className="h-5 w-5" aria-hidden />
            </Link>
            <a
              href={SITE.phoneHref}
              className="inline-flex items-center gap-2 rounded-lg border-2 border-white/30 px-7 py-3.5 text-base font-semibold text-white transition hover:border-white hover:bg-white/10"
            >
              <Phone className="h-5 w-5" aria-hidden />
              {SITE.phoneDisplay}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
