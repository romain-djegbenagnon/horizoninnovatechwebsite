import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { PageHero } from "@/components/shared/PageHero";
import { Reveal } from "@/components/shared/Reveal";
import { CTASection } from "@/components/shared/CTASection";
import { ServicesTimeline } from "@/components/services/ServicesTimeline";
import { SERVICES_PER_PAGE } from "@/lib/content";
import { readContent } from "@/lib/server-content";

export const metadata: Metadata = {
  title: "Nos services",
  description:
    "Construction de bâtiments, construction de routes, génie civil et terrassement : découvrez les services de construction d'Horizon Innovatech.",
};

type SearchParams = Promise<{ page?: string }>;

/**
 * Liste paginée des services (4 par page).
 * La lecture de `searchParams` est isolée dans ce composant enveloppé
 * dans <Suspense> : le reste de la page reste prérendu statiquement
 * (exigence Cache Components de Next.js 16).
 */
async function ServicesList({ searchParams }: { searchParams: SearchParams }) {
  const { page: pageParam } = await searchParams;
  const { services: SERVICES } = await readContent();

  const totalPages = Math.max(1, Math.ceil(SERVICES.length / SERVICES_PER_PAGE));
  const requested = Number.parseInt(pageParam ?? "1", 10);
  const currentPage = Number.isNaN(requested)
    ? 1
    : Math.min(Math.max(requested, 1), totalPages);

  const start = (currentPage - 1) * SERVICES_PER_PAGE;
  const visible = SERVICES.slice(start, start + SERVICES_PER_PAGE);

  const pageHref = (p: number) => `/services?page=${p}#services-list`;

  return (
    <>
      <ServicesTimeline>
      {visible.map((s, i) => {
        const globalIndex = start + i;
        const reversed = globalIndex % 2 === 1;
        return (
          <section key={s.slug} id={s.slug} data-timeline-item className="scroll-mt-28 pl-12 lg:pl-0">
            <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <Reveal className={reversed ? "lg:order-2" : ""}>
                <div className="relative overflow-hidden rounded-3xl shadow-xl">
                  <Image
                    src={s.image}
                    alt={s.imageAlt}
                    width={1400}
                    height={1000}
                    className="aspect-[7/5] w-full object-cover"
                  />
                  <span className="font-display absolute bottom-5 left-5 rounded-xl bg-[var(--color-navy-950)]/85 px-4 py-2 text-2xl font-black text-white backdrop-blur">
                    {String(globalIndex + 1).padStart(2, "0")}
                  </span>
                </div>
              </Reveal>
              <Reveal delay={120} className={reversed ? "lg:order-1" : ""}>
                <p className="flex items-center gap-3 text-[13px] font-bold uppercase tracking-[0.22em] text-[var(--color-brand-600)]">
                  <span className="hazard h-2.5 w-8 rounded-sm" aria-hidden />
                  Service {String(globalIndex + 1).padStart(2, "0")}
                </p>
                <h2 className="font-display mt-4 text-3xl font-extrabold tracking-tight text-[var(--color-navy-900)] sm:text-4xl">
                  {s.title}
                </h2>
                <p className="mt-4 text-[17px] leading-relaxed text-slate-600">{s.description}</p>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {s.points.map((p) => (
                    <li key={p} className="flex items-start gap-2.5 text-[15px] font-medium text-[var(--color-navy-900)]">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-brand-600)]" aria-hidden />
                      {p}
                    </li>
                  ))}
                </ul>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href="/devis"
                    className="btn-shine inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand-600)] px-6 py-3.5 text-[15px] font-semibold text-white shadow-md transition hover:bg-[var(--color-brand-500)]"
                  >
                    Demander un devis pour ce service
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                  <Link
                    href={`/services/${s.slug}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3.5 text-[15px] font-semibold text-[var(--color-navy-900)] ring-1 ring-slate-200 transition hover:ring-[var(--color-brand-500)]"
                  >
                    Fiche détaillée
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </div>
              </Reveal>
            </div>
          </section>
        );
      })}
      </ServicesTimeline>

      {/* Pagination : 4 services par page */}
      <nav aria-label="Pagination des services" className="mt-24 flex flex-wrap items-center justify-center gap-3">
        {currentPage > 1 ? (
          <Link
            href={pageHref(currentPage - 1)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-5 py-3 text-[15px] font-semibold text-[var(--color-navy-900)] shadow-sm ring-1 ring-slate-200 transition hover:ring-[var(--color-brand-500)]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
            Précédent
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg bg-white/60 px-5 py-3 text-[15px] font-semibold text-slate-400 ring-1 ring-slate-200"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
            Précédent
          </span>
        )}

        {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) =>
          p === currentPage ? (
            <span
              key={p}
              aria-current="page"
              className="grid h-11 w-11 place-items-center rounded-lg bg-[var(--color-brand-600)] text-[15px] font-bold text-white shadow-md"
            >
              {p}
            </span>
          ) : (
            <Link
              key={p}
              href={pageHref(p)}
              aria-label={`Page ${p}`}
              className="grid h-11 w-11 place-items-center rounded-lg bg-white text-[15px] font-semibold text-[var(--color-navy-900)] shadow-sm ring-1 ring-slate-200 transition hover:ring-[var(--color-brand-500)]"
            >
              {p}
            </Link>
          ),
        )}

        {currentPage < totalPages ? (
          <Link
            href={pageHref(currentPage + 1)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-5 py-3 text-[15px] font-semibold text-[var(--color-navy-900)] shadow-sm ring-1 ring-slate-200 transition hover:ring-[var(--color-brand-500)]"
          >
            Suivant
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg bg-white/60 px-5 py-3 text-[15px] font-semibold text-slate-400 ring-1 ring-slate-200"
          >
            Suivant
            <ChevronRight className="h-4 w-4" aria-hidden />
          </span>
        )}
      </nav>

    </>
  );
}

function ServicesFallback() {
  return (
    <div aria-hidden className="space-y-10">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="aspect-[7/5] animate-pulse rounded-3xl bg-slate-200" />
        <div className="space-y-4">
          <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
          <div className="h-10 w-3/4 animate-pulse rounded bg-slate-200" />
          <div className="h-24 w-full animate-pulse rounded bg-slate-200" />
          <div className="h-12 w-56 animate-pulse rounded-lg bg-slate-200" />
        </div>
      </div>
      <p className="sr-only" role="status">
        Chargement des services…
      </p>
    </div>
  );
}

export default function ServicesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHero
        eyebrow="Nos services"
        title="De la fondation à la livraison, nous construisons tout"
        text="Quatre pôles d'expertise complémentaires pour vos projets de bâtiments, de routes et de génie civil — un seul interlocuteur responsable, du devis à la réception."
      />

      <div id="services-list" className="scroll-mt-24 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="space-y-24">
            <Suspense fallback={<ServicesFallback />}>
              <ServicesList searchParams={searchParams} />
            </Suspense>
          </div>
        </div>
      </div>

      <CTASection />
    </>
  );
}
