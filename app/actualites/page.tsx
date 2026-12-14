import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { PageHero } from "@/components/shared/PageHero";
import { CTASection } from "@/components/shared/CTASection";
import { Reveal } from "@/components/shared/Reveal";
import { articleDate, type Article } from "@/lib/content";
import { readContent } from "@/lib/server-content";

export const metadata: Metadata = {
  title: "Actualités",
  description:
    "Les actualités d'Horizon Innovatech : livraisons de chantiers, engagements sécurité, bilans de projets et vie de l'entreprise.",
};

/** Nombre d'articles affichés par page. */
const ARTICLES_PER_PAGE = 4;

type SearchParams = Promise<{ page?: string }>;

function ArticleCard({ article }: { article: Article }) {
  return (
    <Link
      href={`/actualites/${article.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70 transition hover:-translate-y-1 hover:shadow-xl"
    >
      <span className="relative block aspect-[16/9] overflow-hidden">
        <Image
          src={article.image}
          alt={article.imageAlt}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition duration-500 group-hover:scale-105"
        />
      </span>
      <span className="flex flex-1 flex-col p-6">
        <span className="text-[13px] font-semibold uppercase tracking-wide text-[var(--color-brand-600)]">
          {article.tag} · {articleDate(article.date)}
        </span>
        <span className="font-display mt-2.5 text-lg font-bold leading-snug text-[var(--color-navy-900)]">
          {article.title}
        </span>
        <span className="mt-2 line-clamp-3 flex-1 text-[15px] leading-relaxed text-slate-600">
          {article.excerpt}
        </span>
        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-brand-600)]">
          Lire l&apos;article
          <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden />
        </span>
      </span>
    </Link>
  );
}

/**
 * Liste paginée des articles (4 par page).
 * La lecture de `searchParams` est isolée dans ce composant enveloppé
 * dans <Suspense> (exigence Cache Components de Next.js 16).
 */
async function ArticlesList({ searchParams }: { searchParams: SearchParams }) {
  const { page: pageParam } = await searchParams;
  const { articles: ARTICLES } = await readContent();

  const totalPages = Math.max(1, Math.ceil(ARTICLES.length / ARTICLES_PER_PAGE));
  const requested = Number.parseInt(pageParam ?? "1", 10);
  const currentPage = Number.isNaN(requested)
    ? 1
    : Math.min(Math.max(requested, 1), totalPages);

  const start = (currentPage - 1) * ARTICLES_PER_PAGE;
  const visible = ARTICLES.slice(start, start + ARTICLES_PER_PAGE);
  const [first, ...rest] = visible;

  const pageHref = (p: number) => `/actualites?page=${p}#actualites-list`;

  return (
    <>
      {first && (
        <Reveal>
          <Link
            href={`/actualites/${first.slug}`}
            className="group grid overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200/70 transition hover:shadow-xl lg:grid-cols-2"
          >
            <span className="relative block aspect-[16/10] overflow-hidden lg:aspect-auto lg:h-full">
              <Image
                src={first.image}
                alt={first.imageAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
            </span>
            <span className="flex flex-col justify-center p-8 sm:p-10">
              <span className="inline-flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-[var(--color-brand-600)]">
                À la une · {first.tag}
              </span>
              <span className="font-display mt-3 text-2xl font-extrabold leading-snug text-[var(--color-navy-900)] sm:text-3xl">
                {first.title}
              </span>
              <span className="mt-3 text-[16px] leading-relaxed text-slate-600">{first.excerpt}</span>
              <span className="mt-5 flex items-center gap-2 text-sm text-slate-500">
                <CalendarDays className="h-4 w-4" aria-hidden />
                {articleDate(first.date)}
              </span>
              <span className="mt-5 inline-flex items-center gap-1.5 font-semibold text-[var(--color-brand-600)]">
                Lire l&apos;article
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden />
              </span>
            </span>
          </Link>
        </Reveal>
      )}

      {rest.length > 0 && (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((a, i) => (
            <Reveal key={a.slug} delay={(i % 3) * 100}>
              <ArticleCard article={a} />
            </Reveal>
          ))}
        </div>
      )}

      {/* Pagination : 4 articles par page */}
      <nav
        aria-label="Pagination des actualités"
        className="mt-14 flex flex-wrap items-center justify-center gap-3"
      >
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

function ArticlesFallback() {
  return (
    <div aria-hidden className="space-y-10">
      <div className="grid overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200/70 lg:grid-cols-2">
        <div className="aspect-[16/10] animate-pulse bg-slate-200 lg:aspect-auto lg:min-h-[320px]" />
        <div className="space-y-4 p-8 sm:p-10">
          <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
          <div className="h-9 w-3/4 animate-pulse rounded bg-slate-200" />
          <div className="h-20 w-full animate-pulse rounded bg-slate-200" />
          <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />
        </div>
      </div>
      <p className="sr-only" role="status">
        Chargement des actualités…
      </p>
    </div>
  );
}

export default function NewsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHero
        eyebrow="Actualités"
        title="La vie de l'entreprise et de nos chantiers"
        text="Livraisons, engagements, coulisses de chantier : suivez l'activité d'Horizon Innovatech au fil des projets."
      />
      <section id="actualites-list" className="scroll-mt-24 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Suspense fallback={<ArticlesFallback />}>
            <ArticlesList searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
      <CTASection />
    </>
  );
}
