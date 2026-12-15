import { NextResponse } from "next/server";
import { subscribeNewsletter } from "@/lib/server-content";
import { sendNewsletterConfirmation } from "@/lib/email";
import { isValidEmail } from "@/lib/validation";
import { checkRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { reportError } from "@/lib/monitoring";

/**
 * Inscription newsletter en double opt-in (Phase D) : POST { email, website }
 * Réponse générique { ok: true } dans tous les cas non invalides (pas
 * d'énumération d'abonnés). Un e-mail de confirmation avec lien jeton
 * (7 jours) est envoyé sauf si l'adresse est déjà confirmée.
 * Honeypot `website` : faux succès sans rien enregistrer.
 */
export async function POST(request: Request) {
  let data: Record<string, unknown>;
  try {
    data = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Format de données invalide." }, { status: 400 });
  }

  const get = (k: string) => (typeof data[k] === "string" ? (data[k] as string).trim() : "");
  if (get("website")) {
    return NextResponse.json({ ok: true });
  }

  const email = get("email").slice(0, 160).toLowerCase();
  if (!isValidEmail(email)) {
    return NextResponse.json({ error: "Adresse e-mail invalide." }, { status: 422 });
  }

  const rl = await checkRateLimit(rateLimitKey(request, "newsletter", email), 3, 15 * 60_000);
  if (!rl.ok) {
    return NextResponse.json({ ok: true });
  }

  try {
    const subscription = await subscribeNewsletter(email);
    if (subscription) {
      const origin = new URL(request.url).origin;
      await sendNewsletterConfirmation(
        email,
        `${origin}/newsletter/confirmer?token=${subscription.token}`,
        `${origin}/newsletter/desinscrire?token=${subscription.token}`,
      );
    }
  } catch (err) {
    void reportError("newsletter:inscription", err, { email });
    return NextResponse.json(
      { error: "Service temporairement indisponible. Réessayez plus tard." },
      { status: 503 },
    );
  }

  return NextResponse.json({ ok: true });
}
