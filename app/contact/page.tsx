import { Suspense } from "react";
import type { Metadata } from "next";
import { Phone, Mail, MapPin, Clock } from "lucide-react";
import { PageHero } from "@/components/shared/PageHero";
import { ContactForm } from "@/components/forms/ContactForm";
import { MapboxLocation } from "@/components/contact/MapboxLocation";
import { Reveal } from "@/components/shared/Reveal";
import { readContent } from "@/lib/server-content";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contactez Horizon Innovatech : téléphone, WhatsApp, e-mail, adresse et formulaire de contact. Réponse rapide pour vos projets de construction.",
};

async function ContactContent() {
  const { settings } = await readContent();
  const phoneHref = `tel:+${settings.whatsappNumber}`;
  return (
      <section className="py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[420px_1fr] lg:gap-14 lg:px-8">
          <Reveal>
            <div className="space-y-4">
              <a href={phoneHref} className="flex items-start gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 transition hover:shadow-md">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[var(--color-brand-600)]/10 text-[var(--color-brand-600)]">
                  <Phone className="h-6 w-6" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm font-semibold uppercase tracking-wide text-slate-400">Téléphone</span>
                  <span className="mt-1 block text-lg font-bold text-[var(--color-navy-900)]">{settings.phoneDisplay}</span>
                  <span className="text-sm text-slate-500">Appel et WhatsApp sur ce numéro</span>
                </span>
              </a>

              <a href={`mailto:${settings.email}`} className="flex items-start gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 transition hover:shadow-md">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[var(--color-brand-600)]/10 text-[var(--color-brand-600)]">
                  <Mail className="h-6 w-6" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm font-semibold uppercase tracking-wide text-slate-400">E-mail</span>
                  <span className="mt-1 block break-all text-lg font-bold text-[var(--color-navy-900)]">{settings.email}</span>
                  <span className="text-sm text-slate-500">Pour vos documents et demandes détaillées</span>
                </span>
              </a>

              <div className="flex items-start gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[var(--color-brand-600)]/10 text-[var(--color-brand-600)]">
                  <MapPin className="h-6 w-6" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm font-semibold uppercase tracking-wide text-slate-400">Adresse</span>
                  <span className="mt-1 block text-lg font-bold text-[var(--color-navy-900)]">{settings.address}</span>
                  <span className="text-sm text-slate-500">{settings.addressDetail}</span>
                </span>
              </div>

              <div className="flex items-start gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[var(--color-brand-600)]/10 text-[var(--color-brand-600)]">
                  <Clock className="h-6 w-6" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm font-semibold uppercase tracking-wide text-slate-400">Horaires</span>
                  <span className="mt-1 block text-[16px] font-semibold leading-relaxed text-[var(--color-navy-900)]">{settings.hours}</span>
                </span>
              </div>

            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="rounded-3xl bg-white p-7 shadow-sm ring-1 ring-slate-200/70 sm:p-10">
              <h2 className="font-display text-2xl font-extrabold text-[var(--color-navy-900)]">Écrivez-nous</h2>
              <p className="mt-2 text-[15px] text-slate-600">Nous revenons vers vous sous 48 h ouvrées.</p>
              <div className="mt-8">
                <ContactForm />
              </div>
            </div>
          </Reveal>
        </div>

        <div className="mx-auto mt-16 max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <MapboxLocation
              latitude={settings.latitude}
              longitude={settings.longitude}
              siteName={settings.siteName}
              address={settings.address}
              phoneDisplay={settings.phoneDisplay}
              phoneHref={phoneHref}
            />
          </Reveal>
        </div>
      </section>
  );
}

function ContactFallback() {
  return (
    <section className="py-16 sm:py-20" aria-hidden>
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[420px_1fr] lg:gap-14 lg:px-8">
        <div className="space-y-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[104px] animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
        <div className="h-[420px] animate-pulse rounded-3xl bg-slate-200" />
      </div>
    </section>
  );
}

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Parlons de votre projet"
        text="Une question, un projet à étudier, un partenariat à envisager ? Écrivez-nous ou appelez-nous : nous répondons vite et clairement."
      />
      <Suspense fallback={<ContactFallback />}>
        <ContactContent />
      </Suspense>
    </>
  );
}
