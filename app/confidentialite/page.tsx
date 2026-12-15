import type { Metadata } from "next";
import { readContent } from "@/lib/server-content";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description:
    "Politique de confidentialité Horizon Innovatech : données collectées via les formulaires, finalités, durées de conservation, droits des personnes et cookies.",
};

export default async function ConfidentialitePage() {
  const { settings } = await readContent();

  return (
    <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--color-navy-900)] sm:text-4xl">
        Politique de confidentialité
      </h1>
      <p className="mt-4 text-[15px] text-slate-500">
        Dernière mise à jour : 2026. Cette politique décrit les données traitées par le site{" "}
        {settings.siteName} et vos droits.
      </p>

      <div className="mt-10 space-y-10 text-[15px] leading-relaxed text-slate-700">
        <section>
          <h2 className="font-display text-xl font-bold text-[var(--color-navy-900)]">
            Données que vous nous transmettez
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>
              <strong>Formulaire de devis :</strong> nom, téléphone, e-mail éventuel, type et lieu
              du projet, budget et délai indicatifs, description, pièces jointes éventuelles
              (plans/photos).
            </li>
            <li>
              <strong>Formulaire de contact :</strong> nom, téléphone ou e-mail, objet et message.
            </li>
            <li>
              <strong>Candidatures :</strong> nom, téléphone, e-mail, message et CV éventuel.
            </li>
            <li>
              <strong>Newsletter :</strong> adresse e-mail uniquement, après confirmation explicite
              (double opt-in).
            </li>
          </ul>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-[var(--color-navy-900)]">Finalités</h2>
          <p className="mt-3">
            Ces données servent exclusivement à traiter votre demande (étude de projet, réponse à
            votre message, suivi de candidature ou envoi de la newsletter si vous l’avez confirmée).
            Elles ne sont jamais vendues ni cédées à des tiers à des fins commerciales.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-[var(--color-navy-900)]">
            Durée de conservation
          </h2>
          <p className="mt-3">
            Les demandes de devis et messages sont conservés le temps nécessaire au traitement de
            votre projet puis archivés conformément aux obligations comptables applicables. Les
            adresses e-mail newsletter sont supprimées dès la désinscription. Vous pouvez demander
            la suppression de vos données à tout moment (ci-dessous).
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-[var(--color-navy-900)]">
            Prestataires techniques
          </h2>
          <p className="mt-3">
            Le site s’appuie sur des hébergeurs et services techniques (hébergement Vercel, base de
            données PostgreSQL, envoi d’e-mails via Resend, stockage d’images Vercel Blob, cartes
            Mapbox). Ces prestataires traitent les données uniquement pour fournir leurs services et
            peuvent être situés hors du Bénin. Les notifications peuvent aussi être relayées vers
            l’outil de messagerie interne de l’entreprise lorsqu’il est configuré.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-[var(--color-navy-900)]">Cookies</h2>
          <p className="mt-3">
            Ce site n’utilise que des cookies techniques indispensables à son fonctionnement
            (notamment la session chiffrée du tableau de bord administrateur, non public). Aucun
            cookie publicitaire ni outil de mesure d’audience tiers n’est déposé sans votre accord
            via le bandeau de consentement.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-[var(--color-navy-900)]">Vos droits</h2>
          <p className="mt-3">
            Vous disposez d’un droit d’accès, de rectification et de suppression sur vos données
            personnelles. Pour exercer ces droits, écrivez-nous à{" "}
            <a className="font-semibold text-[var(--color-brand-600)]" href={`mailto:${settings.email}`}>
              {settings.email}
            </a>{" "}
            en indiquant la référence de votre demande si vous en avez une. La désinscription
            newsletter est aussi possible en un clic depuis chaque e-mail ou via le lien de
            désinscription reçu lors de la confirmation.
          </p>
        </section>
      </div>
    </main>
  );
}
