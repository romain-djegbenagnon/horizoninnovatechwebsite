import type { Metadata } from "next";
import { Suspense } from "react";
import { Briefcase, MapPin } from "lucide-react";
import { JOBS, SITE } from "@/lib/content";
import { CandidatureForm } from "@/components/forms/CandidatureForm";

export const metadata: Metadata = {
  title: "Carrières",
  description: `Rejoignez les équipes ${SITE.name} : consultez nos offres en cours et envoyez votre candidature en ligne.`,
};

export default function CarrieresPage({
  searchParams,
}: {
  searchParams: Promise<{ offre?: string }>;
}) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-[13px] font-bold uppercase tracking-[0.22em] text-[var(--color-brand-600)]">
        Carrières
      </p>
      <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-[var(--color-navy-900)] sm:text-4xl">
        Rejoindre {SITE.name}
      </h1>
      <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-slate-600">
        Construction de bâtiments, routes et génie civil : nos équipes grandissent avec nos
        chantiers. Consultez les postes ouverts ci-dessous et envoyez votre candidature.
      </p>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        {JOBS.map((job) => (
          <article
            key={job.slug}
            className="rounded-2xl bg-white p-7 shadow-sm ring-1 ring-slate-200/70"
          >
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-display text-xl font-bold text-[var(--color-navy-900)]">
                {job.title}
              </h2>
              <span className="shrink-0 rounded-full bg-[var(--color-brand-600)]/10 px-3 py-1 text-xs font-bold text-[var(--color-brand-600)]">
                {job.type}
              </span>
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500">
              <MapPin className="h-4 w-4" aria-hidden /> {job.location}
            </p>
            <p className="mt-4 text-[15px] leading-relaxed text-slate-600">{job.description}</p>
            <a
              href={`/carrieres?offre=${job.slug}#candidature`}
              className="mt-5 inline-flex items-center gap-2 text-[15px] font-semibold text-[var(--color-brand-600)] hover:text-[var(--color-brand-500)]"
            >
              <Briefcase className="h-4 w-4" aria-hidden /> Postuler à ce poste
            </a>
          </article>
        ))}
      </div>

      {/* searchParams (offre présélectionnée) sous Suspense : exigence Cache Components. */}
      <Suspense
        fallback={
          <p className="mt-14 rounded-2xl bg-white px-6 py-10 text-center text-slate-500 ring-1 ring-slate-200/70">
            Chargement du formulaire…
          </p>
        }
      >
        <CandidatureSection searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function CandidatureSection({
  searchParams,
}: {
  searchParams: Promise<{ offre?: string }>;
}) {
  const { offre } = await searchParams;
  const initialJobSlug =
    typeof offre === "string" && JOBS.some((j) => j.slug === offre) ? offre : undefined;

  return (
    <section id="candidature" className="mt-14 scroll-mt-28 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 sm:p-10">
      <h2 className="font-display text-2xl font-extrabold text-[var(--color-navy-900)]">
        Envoyer une candidature
      </h2>
      <p className="mt-2 mb-8 max-w-2xl text-[15px] text-slate-600">
        Candidature spontanée ou sur offre : présentez-vous en quelques lignes et joignez votre
        CV (optionnel). Nous revenons vers vous si votre profil correspond à nos besoins.
      </p>
      <CandidatureForm initialJobSlug={initialJobSlug} />
    </section>
  );
}
