import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Route,
  Landmark,
  Mountain,
  ShieldCheck,
  FileText,
  CalendarCheck,
  HardHat,
  KeyRound,
} from "lucide-react";
import { PROCESS_STEPS, STATS, articleDate, getServicePageIndex } from "@/lib/content";
import { readContentDirect } from "@/lib/server-content";
import { Reveal } from "@/components/shared/Reveal";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { CTASection } from "@/components/shared/CTASection";
import { ProjectsCarousel } from "@/components/home/ProjectsCarousel";
import { TestimonialsCarousel } from "@/components/home/TestimonialsCarousel";

export const metadata: Metadata = {
  title: "Accueil",
  description:
    "Horizon Innovatech : construction de bâtiments, routes et ouvrages de génie civil. Des réalisations durables, des délais tenus, un devis gratuit sous 48 h.",
};

const SERVICE_ICONS = [Building2, Route, Landmark, Mountain];
const PROCESS_ICONS = [FileText, CalendarCheck, HardHat, KeyRound];

/**
 * Contenu dynamique (par requête) : les éléments ajoutés dans le dashboard
 * doivent apparaître sur le site dès la première visite suivant
 * l'enregistrement. `connection()` + lecture directe hors cache rendent
 * ce bloc non prérendable, contrairement aux pages statiques servies en
 * stale-while-revalidate depuis le cache pleine page.
 */
async function HomeContent() {
  await connection();
  const db = await readContentDirect();
  const latestNews = db.articles.slice(0, 3);
  // Accueil : seuls les 3 éléments les plus récemment ajoutés dans le
  // dashboard s'affichent, pour chaque section. Conventions d'ajout dans
  // les managers : articles et projets sont préfixés (slice(0, 3) =
  // plus récents), services et témoignages sont appendés en fin de
  // liste (slice(-3) inversé = plus récent en premier).
  const recentServices = [...db.services].slice(-3).reverse();
  const recentProjects = db.projects.slice(0, 3);
  const recentTestimonials = [...db.testimonials].slice(-3).reverse();

  return (
    <>
      {/* ============ HERO ============ */}
      <section className="relative flex min-h-[100svh] items-end overflow-hidden bg-[var(--color-navy-950)]">
        <Image
          src="https://images.unsplash.com/photo-1541888946425-d81bb19240f5?q=80&w=2100&auto=format&fit=crop"
          alt="Équipe Horizon Innovatech sur un chantier de construction"
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[var(--color-navy-950)]/95 via-[var(--color-navy-950)]/70 to-[var(--color-navy-950)]/25" aria-hidden />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-navy-950)] via-transparent to-transparent" aria-hidden />

        <div className="relative mx-auto w-full max-w-7xl px-4 pb-24 pt-44 sm:px-6 lg:px-8">
          <p className="inline-flex items-center gap-3 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-[13px] font-bold uppercase tracking-[0.18em] text-white backdrop-blur">
            <span className="hazard h-2.5 w-6 rounded-sm" aria-hidden />
            Bâtiments · Routes · Génie civil
          </p>
          <h1 className="font-display mt-6 max-w-3xl text-[42px] font-black leading-[1.04] tracking-tight text-white sm:text-6xl lg:text-7xl">
            Nous construisons <span className="text-[var(--color-brand-400)]">l&apos;horizon</span> de demain.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/80 sm:text-xl">
            Horizon Innovatech réalise des bâtiments et des routes durables, avec une exigence constante de
            qualité, de sécurité et de délais tenus pour les entreprises.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              href="/devis"
              className="btn-shine inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand-600)] px-7 py-4 text-base font-semibold text-white shadow-lg shadow-orange-950/40 transition hover:bg-[var(--color-brand-500)]"
            >
              Demander un devis
              <ArrowRight className="h-5 w-5" aria-hidden />
            </Link>
            <Link
              href="/realisations"
              className="inline-flex items-center gap-2 rounded-lg border-2 border-white/35 bg-white/5 px-7 py-4 text-base font-semibold text-white backdrop-blur transition hover:border-white hover:bg-white/15"
            >
              Découvrir nos réalisations
            </Link>
          </div>

          <dl className="mt-14 grid max-w-3xl grid-cols-2 gap-6 border-t border-white/20 pt-8 sm:grid-cols-3">
            {STATS.map((s) => (
              <div key={s.label}>
                <dt className="order-2 mt-1 block text-[13px] font-medium uppercase tracking-wide text-white/60">
                  {s.label}
                </dt>
                <dd className="font-display order-1 text-3xl font-extrabold text-white sm:text-4xl">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ============ BANDEAU DÉFILANT ============ */}
      <div className="overflow-hidden bg-[var(--color-brand-600)] py-3" aria-hidden>
        <div className="animate-marquee flex w-max gap-10 whitespace-nowrap text-sm font-bold uppercase tracking-[0.2em] text-white">
          {[0, 1].map((n) => (
            <span key={n} className="flex gap-10">
              {["Bâtiments résidentiels", "Routes & voirie", "Ouvrages d'art", "Terrassements", "Devis sous 48 h"].map((t) => (
                <span key={t} className="flex items-center gap-10">
                  {t} <span className="text-white/60">◆</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* ============ SERVICES ============ */}
      <section className="py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <SectionHeading
                eyebrow="Nos services"
                title="Une expertise complète, du terrain à la livraison"
                text="De la première étude à la remise des clés, nous maîtrisons toute la chaîne de construction."
              />
              <Link
                href="/services"
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-navy-900)] px-6 py-3 text-[15px] font-semibold text-white transition hover:bg-[var(--color-brand-600)]"
              >
                Tous nos services
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </Reveal>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {recentServices.map((s, i) => {
              const Icon = SERVICE_ICONS[i] ?? Building2;
              return (
                <Reveal key={s.slug} delay={i * 90}>
                  <Link
                    href={`/services?page=${getServicePageIndex(s.slug)}#${s.slug}`}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70 transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                  >
                    <span className="relative block aspect-[16/10] overflow-hidden">
                      <Image
                        src={s.image}
                        alt={s.imageAlt}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition duration-500 group-hover:scale-105"
                      />
                    </span>
                    <span className="flex flex-1 flex-col p-6">
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-[var(--color-brand-600)]/10 text-[var(--color-brand-600)] transition group-hover:bg-[var(--color-brand-600)] group-hover:text-white">
                        <Icon className="h-6 w-6" aria-hidden />
                      </span>
                      <span className="font-display mt-4 text-lg font-bold text-[var(--color-navy-900)]">{s.title}</span>
                      <span className="mt-2 flex-1 text-[15px] leading-relaxed text-slate-600">{s.short}</span>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-brand-600)]">
                        En savoir plus
                        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden />
                      </span>
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============ À PROPOS (aperçu) ============ */}
      <section className="bg-white py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
          <Reveal>
            <div className="relative">
              <div className="dot-grid-light absolute -left-6 -top-6 h-40 w-40 rounded-3xl" aria-hidden />
              <div className="relative overflow-hidden rounded-3xl shadow-2xl">
                <Image
                  src="https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=1400&auto=format&fit=crop"
                  alt="Plans d'architecture étudiés par les ingénieurs Horizon Innovatech"
                  width={1200}
                  height={900}
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
              <div className="absolute -bottom-6 -right-2 rounded-2xl bg-[var(--color-navy-950)] px-6 py-5 text-white shadow-xl sm:right-6">
                <p className="font-display text-3xl font-extrabold text-[var(--color-brand-400)]">15 ans</p>
                <p className="text-sm text-white/70">d&apos;expérience terrain</p>
              </div>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <SectionHeading
              eyebrow="Qui sommes-nous"
              title="Une entreprise de construction à taille humaine, aux standards élevés"
            />
            <p className="mt-5 text-[17px] leading-relaxed text-slate-600">
              Depuis notre création, Horizon Innovatech bâtit des ouvrages qui durent : bâtiments résidentiels et
              tertiaires, voiries urbaines, ponts et réseaux. Notre méthode : des études sérieuses, des matériaux
              contrôlés, des équipes qualifiées et une communication transparente du premier jour à la réception.
            </p>
            <ul className="mt-7 space-y-3.5">
              {[
                "Devis détaillés et gratuits, sans engagement",
                "Chantiers pilotés avec planning et reporting client",
                "Sécurité des équipes et des riverains : priorité absolue",
                "Garantie de parfait achèvement sur tous nos ouvrages",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-[16px] font-medium text-[var(--color-navy-900)]">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-brand-600)]" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href="/a-propos"
              className="mt-8 inline-flex items-center gap-2 rounded-lg bg-[var(--color-navy-900)] px-6 py-3.5 text-[15px] font-semibold text-white transition hover:bg-[var(--color-brand-600)]"
            >
              Découvrir Horizon Innovatech
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ============ RÉALISATIONS À LA UNE ============ */}
      <section className="bg-[var(--color-navy-950)] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <SectionHeading
                dark
                eyebrow="Nos réalisations"
                title="Des projets qui parlent pour nous"
                text="Bâtiments, voiries et ouvrages d'art livrés dans les délais, partout dans le pays."
              />
              <Link
                href="/realisations"
                className="inline-flex items-center gap-2 rounded-lg border-2 border-white/30 px-6 py-3 text-[15px] font-semibold text-white transition hover:border-white hover:bg-white/10"
              >
                Toutes nos réalisations
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </Reveal>

          <Reveal>
            <ProjectsCarousel projects={recentProjects} />
          </Reveal>
        </div>
      </section>

      {/* ============ PROCESSUS ============ */}
      <section className="dot-grid-light bg-[#f7f5f1] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              align="center"
              eyebrow="Notre méthode"
              title="Un projet simple, étape par étape"
            />
          </Reveal>
          <ol className="relative mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS_STEPS.map((step, i) => {
              const Icon = PROCESS_ICONS[i] ?? FileText;
              return (
                <Reveal key={step.title} as="li" delay={i * 110} className="relative">
                  <span
                    className="font-display absolute -top-7 right-2 text-[88px] font-black leading-none text-[var(--color-navy-900)]/[0.07]"
                    aria-hidden
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="relative grid h-14 w-14 place-items-center rounded-2xl bg-[var(--color-brand-600)] text-white shadow-lg shadow-orange-900/25">
                    <Icon className="h-7 w-7" aria-hidden />
                  </span>
                  <h3 className="font-display relative mt-5 text-xl font-bold text-[var(--color-navy-900)]">{step.title}</h3>
                  <p className="relative mt-2.5 text-[15px] leading-relaxed text-slate-600">{step.text}</p>
                </Reveal>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ============ TÉMOIGNAGES (dashboard) ============ */}
      {db.testimonials.length > 0 && (
        <section className="bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <Reveal>
              <TestimonialsCarousel testimonials={recentTestimonials} />
            </Reveal>
          </div>
        </section>
      )}

      {/* ============ ACTUALITÉS ============ */}
      <section className="border-t border-slate-200/70 bg-[#f7f5f1] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <SectionHeading eyebrow="Actualités" title="La vie de l'entreprise et de nos chantiers" />
              <Link
                href="/actualites"
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-navy-900)] px-6 py-3 text-[15px] font-semibold text-white transition hover:bg-[var(--color-brand-600)]"
              >
                Toutes les actualités
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </Reveal>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {latestNews.map((a, i) => (
              <Reveal key={a.slug} delay={i * 110}>
                <Link href={`/actualites/${a.slug}`} className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70 transition hover:-translate-y-1 hover:shadow-xl">
                  <span className="relative block aspect-[16/9] overflow-hidden">
                    <Image src={a.image} alt={a.imageAlt} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover transition duration-500 group-hover:scale-105" />
                  </span>
                  <span className="flex flex-1 flex-col p-6">
                    <span className="text-[13px] font-semibold uppercase tracking-wide text-[var(--color-brand-600)]">
                      {a.tag} · {articleDate(a.date)}
                    </span>
                    <span className="font-display mt-2.5 text-lg font-bold leading-snug text-[var(--color-navy-900)]">{a.title}</span>
                    <span className="mt-2 line-clamp-2 flex-1 text-[15px] leading-relaxed text-slate-600">{a.excerpt}</span>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-brand-600)]">
                      Lire l&apos;article
                      <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden />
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

function HomeFallback() {
  return (
    <div aria-hidden className="space-y-10">
      <div className="flex min-h-[100svh] items-end bg-[var(--color-navy-950)]">
        <div className="mx-auto w-full max-w-7xl space-y-4 px-4 pb-24 sm:px-6 lg:px-8">
          <div className="h-4 w-48 animate-pulse rounded bg-white/15" />
          <div className="h-12 w-2/3 animate-pulse rounded bg-white/15" />
          <div className="h-5 w-1/2 animate-pulse rounded bg-white/10" />
        </div>
      </div>
      <div className="mx-auto grid max-w-7xl gap-6 px-4 pb-20 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="aspect-[16/10] animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
      <p className="sr-only" role="status">
        Chargement de la page…
      </p>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeFallback />}>
      <HomeContent />
    </Suspense>
  );
}
