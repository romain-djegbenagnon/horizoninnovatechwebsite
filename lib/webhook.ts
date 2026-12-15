/**
 * Notification webhook sortante (Phase D) : relaie les nouvelles demandes
 * vers l'endpoint configuré par le propriétaire (ex. passerelle WhatsApp
 * Business, Make/Zapier, Slack). Best-effort : jamais bloquant pour la
 * réponse HTTP, aucun échec propagé.
 * Configuration : WHATSAPP_NOTIFY_WEBHOOK_URL (+ WHATSAPP_NOTIFY_WEBHOOK_SECRET
 * envoyé en en-tête x-hook-secret pour authentifier le récepteur).
 */
export type LeadKind = "devis" | "contact" | "candidature";

export async function notifyNewLead(
  kind: LeadKind,
  payload: Record<string, unknown>,
): Promise<void> {
  const url = process.env.WHATSAPP_NOTIFY_WEBHOOK_URL;
  if (!url) return;
  const secret = process.env.WHATSAPP_NOTIFY_WEBHOOK_SECRET;
  try {
    await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(secret ? { "x-hook-secret": secret } : {}),
      },
      body: JSON.stringify({
        source: "horizon-innovatech-site",
        kind,
        occurredAt: new Date().toISOString(),
        ...payload,
      }),
    });
  } catch (err) {
    console.error("[webhook] notification de demande échouée", kind, err);
  }
}
