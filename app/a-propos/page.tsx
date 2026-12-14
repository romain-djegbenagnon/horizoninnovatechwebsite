import type { Metadata } from "next";
import Image from "next/image";
import { Award, Eye, Target, ShieldCheck, Clock3, Gem, Scale } from "lucide-react";
import { PageHero } from "@/components/shared/PageHero";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Reveal } from "@/components/shared/Reveal";
import { CTASection } from "@/components/shared/CTASection";
import { STATS, VALUES } from "@/lib/content";

export const metadata: Metadata = {
  title: "À propos",
  description:
    "Découvrez Horizon Innovatech : notre histoire, notre vision, notre mission et les valeurs qui guident nos chantiers de construction et de génie civil.",
};

const VALUE_ICONS = [Gem, Clock3, ShieldCheck, Scale];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="À propos"
        title="Une entreprise née sur le terrain, portée par l'exigence"
        text="Horizon Innovatech construit des bâtiments, des routes et des ouvrages de génie civil depuis plus de 15 ans, avec une conviction : la qualité d'exécution ne se négocie pas."
      />

      {/* Histoire */}
      <section className="py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
          <Reveal>
            <SectionHeading eyebrow="Notre histoire" title="Du premier chantier à plus de 120 projets livrés" />
            <div className="mt-6 space-y-5 text-[17px] leading-relaxed text-slate-600">
              <p>
                Horizon Innovatech est née d&apos;une équipe de professionnels du BTP décidés à faire autrement :
                des chantiers bien préparés, des clients informés en continu et des ouvrages qui durent.
              </p>
              <p>
                Au fil des années, l&apos;entreprise a grandi sans perdre cette exigence : bâtiments résidentiels et
                tertiaires, voiries urbaines, ponts, réseaux et terrassements plus de 120 projets réalisés pour
                des particuliers, des entreprises et des collectivités.
              </p>
              <p>
                Aujourd&apos;hui, nous poursuivons la même trajectoire : investir dans nos équipes, nos équipements
                et la qualité, pour continuer à bâtir des infrastructures utiles et durables.
              </p>
            </div>
            {/* TODO : compléter par l'histoire officielle fournie par l'entreprise */}
          </Reveal>
          <Reveal delay={120}>
            <div className="grid grid-cols-2 gap-4">
              <div className="overflow-hidden rounded-2xl">
                <Image
                  src="https://images.unsplash.com/photo-1541888946425-d81bb19240f5?q=80&w=1000&auto=format&fit=crop"
                  alt="Ouvriers sur un chantier Horizon Innovatech"
                  width={600}
                  height={760}
                  className="aspect-[3/4] w-full object-cover"
                />
              </div>
              <div className="mt-10 overflow-hidden rounded-2xl">
                <Image
                  src="https://images.unsplash.com/photo-1508450859948-4e04fabaa4ea?q=80&w=1000&auto=format&fit=crop"
                  alt="Montage d'une charpente métallique"
                  width={600}
                  height={760}
                  className="aspect-[3/4] w-full object-cover"
                />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Chiffres */}
      <section className="bg-[var(--color-navy-950)] py-16">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-10 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
          {STATS.map((s, i) => (
            <Reveal key={s.label} delay={i * 90} className="text-center">
              <p className="font-display text-5xl font-black text-white">
                {s.value}
                <span className="text-[var(--color-brand-500)]">.</span>
              </p>
              <p className="mt-2 text-sm font-medium uppercase tracking-wide text-white/60">{s.label}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Vision & mission */}
      <section className="py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <Reveal>
            <div className="h-full rounded-3xl bg-[var(--color-navy-900)] p-8 text-white sm:p-10">
              <Eye className="h-10 w-10 text-[var(--color-brand-400)]" aria-hidden />
              <h2 className="font-display mt-5 text-2xl font-extrabold">Notre vision</h2>
              <p className="mt-3 text-[16px] leading-relaxed text-white/75">
                Être l&apos;entreprise de construction de référence de la région : celle à qui l&apos;on confie les
                projets dont la réussite compte vraiment, parce qu&apos;elle allie rigueur technique, délais tenus et
                relation client transparente.
              </p>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="h-full rounded-3xl bg-[var(--color-brand-600)] p-8 text-white sm:p-10">
              <Target className="h-10 w-10 text-white" aria-hidden />
              <h2 className="font-display mt-5 text-2xl font-extrabold">Notre mission</h2>
              <p className="mt-3 text-[16px] leading-relaxed text-white/90">
                Construire des bâtiments et des infrastructures durables, sûrs et utiles, en valorisant le
                savoir-faire de nos équipes et en respectant nos engagements de qualité, de délais et de sécurité
                sur chaque chantier.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Valeurs */}
      <section className="bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              align="center"
              eyebrow="Nos valeurs"
              title="Ce qui guide chacun de nos chantiers"
            />
          </Reveal>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v, i) => {
              const Icon = VALUE_ICONS[i] ?? Award;
              return (
                <Reveal key={v.title} delay={i * 90}>
                  <div className="h-full rounded-2xl bg-[var(--color-sand-50)] p-7 ring-1 ring-slate-200/70 transition hover:-translate-y-1 hover:shadow-lg">
                    <span className="grid h-12 w-12 place-items-center rounded-xl bg-[var(--color-navy-900)] text-white">
                      <Icon className="h-6 w-6" aria-hidden />
                    </span>
                    <h3 className="font-display mt-5 text-lg font-bold text-[var(--color-navy-900)]">{v.title}</h3>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600">{v.text}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <CTASection />
    </>
  );
}
