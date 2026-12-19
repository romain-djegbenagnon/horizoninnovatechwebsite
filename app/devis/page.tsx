import { Suspense } from "react";
import type { Metadata } from "next";
import { BadgeCheck, FileSearch, MessagesSquare, Timer } from "lucide-react";
import { PageHero } from "@/components/shared/PageHero";
import { QuoteForm } from "@/components/forms/QuoteForm";
import { Reveal } from "@/components/shared/Reveal";
import { readContent } from "@/lib/server-content";

export const metadata: Metadata = {
  title: "Demande de devis gratuit",
  description:
    "Demandez un devis détaillé pour votre projet de construction de bâtiment, de route ou de génie civil. Étude sans engagement, réponse sous 48 h ouvrées.",
};

const STEPS = [
  {
    icon: FileSearch,
    title: "Étude de votre demande",
    text: "Analyse de votre projet et, si besoin, visite du site pour des relevés précis.",
  },
  {
    icon: MessagesSquare,
    title: "Échanges & précisions",
    text: "Un conseiller vous rappelle pour affiner le périmètre et répondre à vos questions.",
  },
  {
    icon: BadgeCheck,
    title: "Devis détaillé",
    text: "Vous recevez un devis poste par poste, transparent et sans engagement de votre part.",
  },
];

export default function QuotePage() {
  return (
    <>
      <PageHero
        eyebrow="Demande de devis"
        title="Votre devis détaillé et sans engagement"
        text="Décrivez votre projet en quelques minutes : nous revenons vers vous sous 48 h ouvrées avec les premiers éléments d'étude."
      />

      <section className="py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_380px] lg:gap-14 lg:px-8">
          <Suspense
            fallback={
              <div className="h-[560px] animate-pulse rounded-3xl bg-slate-200" aria-hidden />
            }
          >
            <QuoteSection />
          </Suspense>

          <Reveal delay={120}>
            <aside className="space-y-6">
              <div className="rounded-3xl bg-[var(--color-navy-950)] p-8 text-white">
                <Timer className="h-9 w-9 text-[var(--color-brand-600)]" aria-hidden />
                <h2 className="font-display mt-4 text-xl font-extrabold">Comment ça se passe ?</h2>
                <ol className="mt-6 space-y-6">
                  {STEPS.map((s, i) => (
                    <li key={s.title} className="flex gap-4">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10 text-[var(--color-brand-400)]">
                        <s.icon className="h-5 w-5" aria-hidden />
                      </span>
                      <span>
                        <span className="block font-bold">
                          {i + 1}. {s.title}
                        </span>
                        <span className="mt-1 block text-[15px] leading-relaxed text-white/65">{s.text}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </aside>
          </Reveal>
        </div>
      </section>
    </>
  );
}

async function QuoteSection() {
  const { settings } = await readContent();
  return (
    <Reveal>
      <div className="rounded-3xl bg-white p-7 shadow-sm ring-1 ring-slate-200/70 sm:p-10">
        <QuoteForm phoneDisplay={settings.phoneDisplay} />
      </div>
    </Reveal>
  );
}
