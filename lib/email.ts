import { Resend } from "resend";
import { generateQuotePdf } from "./pdf";
import { prepareConfirmedSubscribersForBroadcast } from "./server-content";
import { SITE } from "./content";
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
  html?: string;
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
        html: input.html ?? toHtml(input.text),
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
  resetBaseUrl?: string,
): Promise<EmailResult> {
  const baseUrl = (resetBaseUrl || process.env.NEXT_PUBLIC_SITE_URL || SITE.siteUrl).replace(/\/$/, "");
  const resetUrl = `${baseUrl}/admin/reinitialiser-mot-de-passe?token=${encodeURIComponent(token)}`;
  const text = [
    `Bonjour,`,
    ``,
    `Vous avez demandé une réinitialisation du mot de passe de votre compte administrateur Horizon Innovatech.`,
    ``,
    `Cliquez sur le lien suivant pour choisir un nouveau mot de passe (valable 15 minutes) :`,
    resetUrl,
    ``,
    `Ou saisissez ce code sur la page de réinitialisation : ${token}`,
    ``,
    `Si vous n'êtes pas à l'origine de cette demande, ignorez ce message : votre mot de passe reste inchangé.`,
    ``,
    `— L'équipe Horizon Innovatech`,
  ].join("\n");

  const html = `<!doctype html>
<html lang="fr"><body style="margin:0;padding:0;background:#f3f1ec;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1c1917">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px">
    <tr><td align="center">
      <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e7e2d9">
        <tr><td style="background:#0a1626;padding:22px 28px">
          <span style="font-size:17px;font-weight:800;letter-spacing:.04em;color:#ffffff">HORIZON <span style="color:#fb923c">INNOVATECH</span></span>
          <span style="display:block;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:rgba(255,255,255,.6);margin-top:3px">Construction · Génie civil</span>
        </td></tr>
        <tr><td style="padding:28px">
          <p style="margin:0 0 14px;font-size:16px;line-height:1.6">Bonjour,</p>
          <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#44403c">Vous avez demandé une <strong>réinitialisation du mot de passe</strong> de votre compte administrateur Horizon Innovatech.</p>
          <p style="margin:0 0 22px;font-size:15px;line-height:1.65;color:#44403c">Cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe. Ce lien est valable <strong>15 minutes</strong> et ne peut être utilisé qu'une seule fois.</p>
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 22px">
            <tr><td style="border-radius:10px;background:#e85d0c">
              <a href="${escapeHtml(resetUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 26px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:10px">Réinitialiser votre mot de passe</a>
            </td></tr>
          </table>
          <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#78716c">Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :</p>
          <p style="margin:0 0 18px;font-size:13px;line-height:1.6;word-break:break-all"><a href="${escapeHtml(resetUrl)}" style="color:#e85d0c">${escapeHtml(resetUrl)}</a></p>
          <p style="margin:0;font-size:13px;line-height:1.6;color:#78716c">Si vous n'êtes pas à l'origine de cette demande, ignorez ce message : votre mot de passe reste inchangé.</p>
        </td></tr>
        <tr><td style="background:#f7f5f1;padding:16px 28px;border-top:1px solid #e7e2d9">
          <span style="font-size:12px;color:#a8a29e">— L'équipe Horizon Innovatech · Construction de bâtiments, routes &amp; génie civil</span>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

  return sendEmail({
    to: email,
    subject: "Réinitialisation de votre mot de passe administrateur",
    text,
    html,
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

export type NewContentCollection = "services" | "projects" | "articles" | "testimonials" | "faqs";

function describeNewItem(
  collection: NewContentCollection,
  item: Record<string, unknown>,
): { label: string; title: string; path: string } | null {
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  switch (collection) {
    case "services":
      return str(item.slug)
        ? { label: "Nouveau service", title: str(item.title) || str(item.slug), path: `/services/${str(item.slug)}` }
        : null;
    case "projects":
      return str(item.slug)
        ? { label: "Nouvelle réalisation", title: str(item.title) || str(item.slug), path: `/realisations/${str(item.slug)}` }
        : null;
    case "articles":
      return str(item.slug)
        ? { label: "Nouvel article", title: str(item.title) || str(item.slug), path: `/actualites/${str(item.slug)}` }
        : null;
    case "testimonials": {
      const title = [str(item.author), str(item.context)].filter(Boolean).join(" — ");
      return { label: "Nouveau témoignage", title: title || "Témoignage client", path: "/" };
    }
    case "faqs":
      return str(item.question)
        ? { label: "Nouvelle question fréquente", title: str(item.question), path: "/faq" }
        : null;
  }
}

/**
 * Diffusion newsletter déclenchée par l'ajout d'éléments dans le dashboard :
 * un e-mail personnalisé (lien de désinscription individuel) est envoyé à
 * chaque abonné confirmé. Ne fait jamais échouer l'appelant — les échecs
 * sont journalisés et comptés.
 */
export async function sendNewContentNewsletter({
  origin,
  collection,
  items,
}: {
  origin: string;
  collection: NewContentCollection;
  items: Record<string, unknown>[];
}): Promise<{ sent: number; failed: number }> {
  const described = items
    .map((item) => describeNewItem(collection, item))
    .filter((d): d is NonNullable<typeof d> => d !== null);
  if (described.length === 0) return { sent: 0, failed: 0 };

  const recipients = await prepareConfirmedSubscribersForBroadcast();
  if (recipients.length === 0) {
    console.info("[newsletter] aucun abonné confirmé : diffusion ignorée");
    return { sent: 0, failed: 0 };
  }

  const subject =
    described.length === 1
      ? `${described[0].label} : ${described[0].title.slice(0, 90)}`
      : `Nouveautés sur le site Horizon Innovatech (${described.length} nouveaux éléments)`;

  let sent = 0;
  let failed = 0;
  for (const recipient of recipients) {
    const unsubscribeUrl = `${origin}/newsletter/desinscrire?token=${recipient.unsubscribeToken}`;
    const lines = [
      `Bonjour,`,
      ``,
      described.length === 1
        ? `Une nouvelle publication est disponible sur le site Horizon Innovatech :`
        : `De nouvelles publications sont disponibles sur le site Horizon Innovatech :`,
      ``,
      ...described.map((d) => `- ${d.label} : ${d.title}\n  ${origin}${d.path}`),
      ``,
      `Pour vous désinscrire à tout moment : ${unsubscribeUrl}`,
      ``,
      `— L'équipe Horizon Innovatech`,
    ];
    const result = await sendEmail({ to: recipient.email, subject, text: lines.join("\n") });
    if (result.delivered === "noop") failed++;
    else sent++;
  }

  console.info(
    `[newsletter] diffusion « ${subject} » : ${sent} envoyé(s), ${failed} échec(s), ${recipients.length} abonné(s) confirmé(s)`,
  );
  return { sent, failed };
}
