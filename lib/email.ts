import { Resend } from "resend";
import { generateQuotePdf } from "./pdf";
import type { Candidature, ContactMessage, QuoteRequest } from "./requests";

/**
 * E-mails transactionnels (Phase A — PLAN.md §A4) via Resend.
 * - RESEND_API_KEY défini → envoi réel via l'API Resend.
 * - Dev sans clé → messages journalisés (driver "console"), aucun envoi.
 * - Production sans clé → avertissement, retour "noop" (jamais d'exception
 *   propagée aux routes : un e-mail raté ne doit pas perdre une demande).
 * L'expéditeur (EMAIL_FROM) doit appartenir à un domaine vérifié dans
 * Resend (SPF/DKIM), ou utiliser onboarding@resend.dev pour les tests
 * vers l'e-mail du compte Resend uniquement.
 */
export type EmailResult = { delivered: "resend" | "console" | "noop" };

let client: Resend | null | undefined;

function getResend(): Resend | null {
  if (client !== undefined) return client;
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    client = null;
    return null;
  }
  client = new Resend(key);
  return client;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function toHtml(text: string): string {
  const paragraphs = text
    .split(/\n\n+/)
    .map((p) => `<p>${escapeHtml(p).replaceAll("\n", "<br>")}</p>`)
    .join("\n");
  return `<!doctype html><html lang="fr"><body style="font-family:system-ui,sans-serif;color:#1c1917">${paragraphs}</body></html>`;
}

export async function sendEmail(input: {
  to: string | string[];
  subject: string;
  text: string;
  attachments?: Array<{ filename: string; content: Buffer }>;
}): Promise<EmailResult> {
  const from =
    process.env.EMAIL_FROM ||
    "Horizon Innovatech <contact@horizoninnovatech.com>";
  const resend = getResend();
  try {
    if (resend) {
      const { error } = await resend.emails.send({
        from,
        to: input.to,
        subject: input.subject,
        text: input.text,
        html: toHtml(input.text),
        attachments: input.attachments,
      });
      if (error) {
        console.error("[email:resend] échec d'envoi", input.subject, error);
        return { delivered: "noop" };
      }
      return { delivered: "resend" };
    }
    if (process.env.NODE_ENV !== "production") {
      const to = Array.isArray(input.to) ? input.to.join(", ") : input.to;
      console.info(`[email:console] À ${to} — ${input.subject}\n${input.text}`);
      return { delivered: "console" };
    }
    console.warn(
      "[email] RESEND_API_KEY absente en production : message non envoyé —",
      input.subject,
    );
    return { delivered: "noop" };
  } catch (err) {
    console.error("[email] échec d'envoi", input.subject, err);
    return { delivered: "noop" };
  }
}

export async function sendQuoteNotifications(
  quote: QuoteRequest,
  notifyTo: string,
): Promise<EmailResult> {
  const result = await sendEmail({
    to: notifyTo,
    subject: `[Site Horizon Innovatech] Nouvelle demande de devis ${quote.reference}`,
    text: [
      `Nouvelle demande de devis reçue sur le site (référence ${quote.reference}).`,
      ``,
      `Nom : ${quote.name}`,
      `Téléphone : ${quote.phone}`,
      quote.email ? `E-mail : ${quote.email}` : null,
      `Type de projet : ${quote.projectType}`,
      quote.location ? `Lieu : ${quote.location}` : null,
      quote.budget ? `Budget indicatif : ${quote.budget}` : null,
      quote.deadline ? `Délai souhaité : ${quote.deadline}` : null,
      ``,
      `Description :`,
      quote.description,
      ...(quote.attachments?.length
        ? [`Pièces jointes (${quote.attachments.length}) :`, ...quote.attachments]
        : []),
      ``,
      `La demande est consultable dans le tableau de bord (/admin, section Contact).`,
    ]
      .filter(Boolean)
      .join("\n"),
  });
  if (quote.email) {
    // Accusé PDF joint à la confirmation (Phase D) — best effort.
    let attachments: Array<{ filename: string; content: Buffer }> | undefined;
    try {
      attachments = [
        {
          filename: `accuse-devis-${quote.reference}.pdf`,
          content: await generateQuotePdf(quote),
        },
      ];
    } catch (err) {
      console.error("[pdf] génération de l'accusé échouée", err);
    }
    await sendEmail({
      to: quote.email,
      subject: `Votre demande de devis ${quote.reference} — Horizon Innovatech`,
      attachments,
      text: [
        `Bonjour ${quote.name},`,
        ``,
        `Merci pour votre demande de devis (référence ${quote.reference}).`,
        `Nous la transmettons à notre équipe technique qui reviendra vers vous sous 48 h ouvrées.`,
        ``,
        `Type de projet : ${quote.projectType}`,
        ``,
        `Conservez cette référence pour le suivi de votre demande.`,
        `— L'équipe Horizon Innovatech`,
      ].join("\n"),
    });
  }
  return result;
}

export async function sendContactNotifications(
  message: ContactMessage,
  notifyTo: string,
): Promise<EmailResult> {
  const result = await sendEmail({
    to: notifyTo,
    subject: `[Site Horizon Innovatech] Nouveau message ${message.reference} — ${message.subject}`,
    text: [
      `Nouveau message reçu via le formulaire de contact (référence ${message.reference}).`,
      ``,
      `Nom : ${message.name}`,
      `Téléphone : ${message.phone}`,
      message.email ? `E-mail : ${message.email}` : null,
      `Objet : ${message.subject}`,
      ``,
      message.message,
      ``,
      `Message consultable dans le tableau de bord (/admin, section Contact).`,
    ]
      .filter(Boolean)
      .join("\n"),
  });
  if (message.email) {
    await sendEmail({
      to: message.email,
      subject: `Votre message ${message.reference} — Horizon Innovatech`,
      text: [
        `Bonjour ${message.name},`,
        ``,
        `Merci pour votre message (référence ${message.reference}). Nous revenons vers vous très vite.`,
        ``,
        `— L'équipe Horizon Innovatech`,
      ].join("\n"),
    });
  }
  return result;
}

export async function sendPasswordResetEmail(
  email: string,
  token: string,
): Promise<EmailResult> {
  return sendEmail({
    to: email,
    subject: "Réinitialisation de votre mot de passe administrateur",
    text: [
      `Bonjour,`,
      ``,
      `Vous avez demandé une réinitialisation du mot de passe de votre compte administrateur Horizon Innovatech.`,
      ``,
      `Votre code de réinitialisation (valable 15 minutes) : ${token}`,
      ``,
      `Saisissez ce code sur l'écran de connexion du tableau de bord (/admin).`,
      `Si vous n'êtes pas à l'origine de cette demande, ignorez ce message : votre mot de passe reste inchangé.`,
    ].join("\n"),
  });
}

/**
 * Confirmation d'inscription newsletter (double opt-in, Phase D).
 * Les liens portent le jeton clair ; seul son hash est stocké en base.
 */
export async function sendNewsletterConfirmation(
  email: string,
  confirmUrl: string,
  unsubscribeUrl: string,
): Promise<EmailResult> {
  return sendEmail({
    to: email,
    subject: "Confirmez votre inscription à la newsletter Horizon Innovatech",
    text: [
      `Bonjour,`,
      ``,
      `Vous venez de demander votre inscription à la newsletter Horizon Innovatech (actualités de l'entreprise).`,
      `Confirmez votre inscription (lien valable 7 jours) :`,
      confirmUrl,
      ``,
      `Si vous n'êtes pas à l'origine de cette demande, ignorez ce message : rien ne sera activé.`,
      `Pour vous désinscrire à tout moment : ${unsubscribeUrl}`,
    ].join("\n"),
  });
}

export async function sendCandidatureNotifications(
  candidature: Candidature,
  notifyTo: string,
): Promise<EmailResult> {
  const result = await sendEmail({
    to: notifyTo,
    subject: `[Site Horizon Innovatech] Nouvelle candidature ${candidature.reference} — ${candidature.jobTitle}`,
    text: [
      `Nouvelle candidature reçue via la page Carrières (référence ${candidature.reference}).`,
      ``,
      `Nom : ${candidature.name}`,
      `Téléphone : ${candidature.phone}`,
      candidature.email ? `E-mail : ${candidature.email}` : null,
      `Offre : ${candidature.jobTitle}`,
      candidature.cvUrl ? `CV : ${candidature.cvUrl}` : null,
      ``,
      candidature.message,
      ``,
      `Candidature consultable dans le tableau de bord (/admin, section Contact).`,
    ]
      .filter(Boolean)
      .join("\n"),
  });
  if (candidature.email) {
    await sendEmail({
      to: candidature.email,
      subject: `Votre candidature ${candidature.reference} — Horizon Innovatech`,
      text: [
        `Bonjour ${candidature.name},`,
        ``,
        `Merci pour votre candidature au poste « ${candidature.jobTitle} » (référence ${candidature.reference}).`,
        `Notre équipe recrutement reviendra vers vous si votre profil correspond à nos besoins.`,
        ``,
        `— L'équipe Horizon Innovatech`,
      ].join("\n"),
    });
  }
  return result;
}
