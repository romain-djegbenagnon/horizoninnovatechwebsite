import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, MapPin, CalendarDays, User, Ruler, Flag } from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/content";
import { readContent } from "@/lib/server-content";
import { CTASection } from "@/components/shared/CTASection";
import { Reveal } from "@/components/shared/Reveal";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const { projects } = await readContent();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { projects: PROJECTS } = await readContent();
  const project = PROJECTS.find((p) => p.slug === slug);
  if (!project) return { title: "Projet introuvable" };
  return {
    title: project.title,
    description: project.description,
    openGraph: {
      title: `${project.title} | Horizon Innovatech`,
      description: project.description,
      images: [{ url: project.image, alt: project.imageAlt }],
    },
  };
}

async function ProjectBody({ params }: Props) {
  const { slug } = await params;
  const { projects: PROJECTS } = await readContent();
  const project = PROJECTS.find((p) => p.slug === slug);
  if (!project) notFound();

  const others = PROJECTS.filter((p) => p.slug !== slug).slice(0, 3);

  const facts = [
    { icon: MapPin, label: "Lieu", value: project.location },
    { icon: CalendarDays, label: "Année", value: project.year },
    { icon: User, label: "Client", value: project.client },
    ...(project.surface ? [{ icon: Ruler, label: "Surface / étendue", value: project.surface }] : []),
  ];

  return (
    <>
      <section className="relative bg-[var(--color-navy-950)] pb-0 pt-40 sm:pt-44">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/realisations"
            className="inline-flex items-center gap-2 text-[15px] font-semibold text-white/70 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Toutes les réalisations
          </Link>
          <p className="mt-8 inline-block rounded-full bg-[var(--color-brand-600)] px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-white">
            {CATEGORY_LABELS[project.category]}
          </p>
          <h1 className="font-display mt-4 max-w-3xl text-4xl font-extrabold leading-tight text-white sm:text-5xl">
            {project.title}
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-white/70">{project.description}</p>
        </div>
        <div className="relative mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-t-3xl">
            <Image
              src={project.image}
              alt={project.imageAlt}
              width={2100}
              height={1000}
              priority
              className="aspect-[21/10] w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-[1fr_360px]">
            <div className="space-y-10">
              <Reveal>
                <h2 className="font-display text-2xl font-extrabold text-[var(--color-navy-900)]">Le projet</h2>
                <p className="mt-3 text-[17px] leading-relaxed text-slate-600">{project.description}</p>
              </Reveal>
              <Reveal>
                <div className="rounded-2xl bg-white p-7 ring-1 ring-slate-200/70">
                  <h2 className="font-display flex items-center gap-2.5 text-xl font-bold text-[var(--color-navy-900)]">
                    <Flag className="h-5 w-5 text-[var(--color-brand-600)]" aria-hidden />
                    Le défi
                  </h2>
                  <p className="mt-3 text-[16px] leading-relaxed text-slate-600">{project.challenge}</p>
                </div>
              </Reveal>
              <Reveal>
                <div className="rounded-2xl bg-[var(--color-navy-900)] p-7 text-white">
                  <h2 className="font-display text-xl font-bold">Le résultat</h2>
                  <p className="mt-3 text-[16px] leading-relaxed text-white/80">{project.result}</p>
                </div>
              </Reveal>
              {project.gallery.length > 0 && (
                <Reveal>
                  <h2 className="font-display text-2xl font-extrabold text-[var(--color-navy-900)]">Galerie</h2>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {project.gallery.map((src, i) => (
                      <div key={src + i} className="overflow-hidden rounded-2xl">
                        <Image
                          src={src}
                          alt={`${project.imageAlt} — photo ${i + 1}`}
                          width={1000}
                          height={700}
                          loading="lazy"
                          className="aspect-[4/3] w-full object-cover transition duration-500 hover:scale-105"
                        />
                      </div>
                    ))}
                  </div>
                </Reveal>
              )}
            </div>

            <aside className="space-y-6">
              <Reveal>
                <div className="sticky top-24 rounded-2xl bg-white p-7 shadow-sm ring-1 ring-slate-200/70">
                  <h2 className="font-display text-lg font-bold text-[var(--color-navy-900)]">Fiche projet</h2>
                  <dl className="mt-5 space-y-4">
                    {facts.map((f) => (
                      <div key={f.label} className="flex items-start gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[var(--color-brand-600)]/10 text-[var(--color-brand-600)]">
                          <f.icon className="h-4.5 w-4.5" aria-hidden />
                        </span>
                        <span>
                          <dt className="text-[13px] font-semibold uppercase tracking-wide text-slate-400">{f.label}</dt>
                          <dd className="text-[15px] font-semibold text-[var(--color-navy-900)]">{f.value}</dd>
                        </span>
                      </div>
                    ))}
                  </dl>
                  <Link
                    href="/devis"
                    className="btn-shine mt-7 flex items-center justify-center gap-2 rounded-lg bg-[var(--color-brand-600)] px-5 py-3.5 text-[15px] font-semibold text-white transition hover:bg-[var(--color-brand-500)]"
                  >
                    Un projet similaire ?
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </div>
              </Reveal>
            </aside>
          </div>

          <div className="mt-20">
            <h2 className="font-display text-2xl font-extrabold text-[var(--color-navy-900)]">Autres réalisations</h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-3">
              {others.map((p) => (
                <Link
                  key={p.slug}
                  href={`/realisations/${p.slug}`}
                  className="group overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70 transition hover:-translate-y-1 hover:shadow-xl"
                >
                  <span className="relative block aspect-[16/10] overflow-hidden">
                    <Image src={p.image} alt={p.imageAlt} fill sizes="33vw" className="object-cover transition duration-500 group-hover:scale-105" />
                  </span>
                  <span className="block p-5">
                    <span className="font-display block font-bold text-[var(--color-navy-900)]">{p.title}</span>
                    <span className="mt-1 block text-sm text-slate-500">{p.location} · {p.year}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <CTASection />
    </>
  );
}

export default function ProjectPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-[70vh] animate-pulse bg-[var(--color-navy-950)]" aria-hidden />}>
      <ProjectBody params={params} />
    </Suspense>
  );
}
