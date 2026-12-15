import type { Metadata } from "next";
import { readContent } from "@/lib/server-content";

export const metadata: Metadata = {
  title: "Mentions légales",
  description: "Mentions légales du site Horizon Innovatech : éditeur, hébergement et propriété intellectuelle.",
};

export default async function MentionsLegalesPage() {
  const { settings } = await readContent();

  return (
    <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--color-navy-900)] sm:text-4xl">
        Mentions légales
      </h1>

      <div className="mt-10 space-y-10 text-[15px] leading-relaxed text-slate-700">
        <section>
          <h2 className="font-display text-xl font-bold text-[var(--color-navy-900)]">Éditeur du site</h2>
          <p className="mt-3">
            {settings.siteName} — {settings.tagline}
            <br />
            {settings.address} ({settings.addressDetail})
            <br />
            Téléphone : {settings.phoneDisplay} · E-mail :{" "}
            <a className="font-semibold text-[var(--color-brand-600)]" href={`mailto:${settings.email}`}>
              {settings.email}
            </a>
          </p>
          <p className="mt-3 text-slate-500">
            {/* TODO Phase B : compléter RCS, capital, NIF/numéro d'immatriculation et directeur de la publication officiels. */}
            Immatriculation, capital social et directeur de la publication : informations en cours
            de mise à jour par l’entreprise.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-[var(--color-navy-900)]">Hébergement</h2>
          <p className="mt-3">
            Ce site est hébergé par Vercel Inc. (340 S Lemon Ave #4133, Walnut, CA 91789, États-Unis).
            Les contenus et demandes transitent par des prestataires techniques situés hors du Bénin
            (hébergement, base de données, envoi d’e-mails, stockage d’images) — voir notre{" "}
            <a className="font-semibold text-[var(--color-brand-600)]" href="/confidentialite">
              politique de confidentialité
            </a>
            .
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-[var(--color-navy-900)]">Propriété intellectuelle</h2>
          <p className="mt-3">
            L’ensemble des contenus de ce site (textes, structure, identité visuelle) est la propriété
            exclusive de {settings.siteName}, sauf mention contraire. Toute reproduction, même
            partielle, sans autorisation écrite préalable est interdite. Les photographies de
            démonstration seront remplacées par les visuels officiels de l’entreprise.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-[var(--color-navy-900)]">Responsabilité</h2>
          <p className="mt-3">
            Les informations présentées sur ce site le sont à titre indicatif. Elles ne constituent
            ni une offre commerciale ni un engagement contractuel : seuls les devis détaillés
            établis après étude de votre projet font foi. {settings.siteName} s’efforce de maintenir
            les informations à jour mais ne saurait être tenue responsable d’éventuelles inexactitudes.
          </p>
        </section>
      </div>
    </main>
  );
}
