import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";
import { articleDate } from "@/lib/content";
import { readContent } from "@/lib/server-content";
import { CTASection } from "@/components/shared/CTASection";
import { Reveal } from "@/components/shared/Reveal";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const { articles } = await readContent();
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { articles: ARTICLES } = await readContent();
  const article = ARTICLES.find((a) => a.slug === slug);
  if (!article) return { title: "Article introuvable" };
  return {
    title: article.title,
    description: article.excerpt,
    openGraph: {
      type: "article",
      title: `${article.title} | Horizon Innovatech`,
      description: article.excerpt,
      images: [{ url: article.image, alt: article.imageAlt }],
    },
  };
}

async function ArticleBody({ params }: Props) {
  const { slug } = await params;
  const { articles: ARTICLES } = await readContent();
  const article = ARTICLES.find((a) => a.slug === slug);
  if (!article) notFound();

  const others = ARTICLES.filter((a) => a.slug !== slug).slice(0, 3);

  return (
    <>
      <article className="pb-20 pt-40 sm:pt-44">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <Link href="/actualites" className="inline-flex items-center gap-2 text-[15px] font-semibold text-slate-500 transition hover:text-[var(--color-brand-600)]">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Toutes les actualités
          </Link>
          <p className="mt-8 text-[13px] font-bold uppercase tracking-[0.18em] text-[var(--color-brand-600)]">
            {article.tag}
          </p>
          <h1 className="font-display mt-3 text-4xl font-extrabold leading-tight tracking-tight text-[var(--color-navy-900)] sm:text-[44px]">
            {article.title}
          </h1>
          <p className="mt-5 flex items-center gap-2 text-[15px] text-slate-500">
            <CalendarDays className="h-4 w-4" aria-hidden />
            Publié le {articleDate(article.date)} · Horizon Innovatech
          </p>
        </div>
        <div className="mx-auto mt-10 max-w-5xl px-4 sm:px-6">
          <div className="overflow-hidden rounded-3xl">
            <Image src={article.image} alt={article.imageAlt} width={1800} height={1000} priority className="aspect-[16/8] w-full object-cover" />
          </div>
        </div>
        <div className="mx-auto mt-12 max-w-3xl space-y-6 px-4 sm:px-6">
          {article.body.map((paragraph, i) => (
            <p key={i} className={`leading-relaxed text-slate-700 ${i === 0 ? "text-[19px] font-medium text-[var(--color-navy-900)]" : "text-[17px]"}`}>
              {paragraph}
            </p>
          ))}
        </div>
      </article>

      <section className="border-t border-slate-200/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-extrabold text-[var(--color-navy-900)]">À lire aussi</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            {others.map((a) => (
              <Reveal key={a.slug}>
                <Link href={`/actualites/${a.slug}`} className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70 transition hover:-translate-y-1 hover:shadow-xl">
                  <span className="relative block aspect-[16/9] overflow-hidden">
                    <Image src={a.image} alt={a.imageAlt} fill sizes="33vw" className="object-cover transition duration-500 group-hover:scale-105" />
                  </span>
                  <span className="flex flex-1 flex-col p-6">
                    <span className="text-[13px] font-semibold uppercase tracking-wide text-[var(--color-brand-600)]">
                      {a.tag} · {articleDate(a.date)}
                    </span>
                    <span className="font-display mt-2 text-lg font-bold leading-snug text-[var(--color-navy-900)]">{a.title}</span>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-brand-600)]">
                      Lire <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden />
                    </span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CTASection />
    </>
  );
}

export default function ArticlePage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-[70vh] animate-pulse bg-slate-100" aria-hidden />}>
      <ArticleBody params={params} />
    </Suspense>
  );
}
