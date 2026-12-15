import type { Metadata } from "next";
import { readContent } from "@/lib/server-content";
import { SITE } from "@/lib/content";

export const metadata: Metadata = {
  title: "Questions fréquentes",
  description:
    "Réponses aux questions courantes sur Horizon Innovatech : délais de devis, zones d'intervention, gratuité des études, méthodes et engagements qualité.",
};

export default async function FaqPage() {
  const { faqs } = await readContent();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replaceAll("<", "\\u003c") }}
      />
      <p className="text-[13px] font-bold uppercase tracking-[0.22em] text-[var(--color-brand-600)]">
        FAQ
      </p>
      <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-[var(--color-navy-900)] sm:text-4xl">
        Questions fréquentes
      </h1>
      <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-slate-600">
        Tout ce que vous devez savoir avant de lancer votre projet avec {SITE.name}. Une autre
        question ? Notre page Contact vous répond sous 48 h ouvrées.
      </p>

      <div className="mt-10 space-y-4">
        {faqs.map((f) => (
          <details
            key={f.id}
            className="group rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70 open:ring-[var(--color-brand-600)]/40"
          >
            <summary className="cursor-pointer list-none px-6 py-5 font-display text-[17px] font-bold text-[var(--color-navy-900)] [&::-webkit-details-marker]:hidden">
              {f.question}
            </summary>
            <p className="px-6 pb-6 text-[15px] leading-relaxed text-slate-600">{f.answer}</p>
          </details>
        ))}
        {faqs.length === 0 && (
          <p className="rounded-2xl bg-white px-6 py-10 text-center text-slate-500 ring-1 ring-slate-200/70">
            Aucune question pour le moment. Contactez-nous directement, nous vous répondrons.
          </p>
        )}
      </div>
    </main>
  );
}
