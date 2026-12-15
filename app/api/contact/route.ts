import { NextResponse } from "next/server";
import { isValidEmail, isValidPhone } from "@/lib/validation";
import { appendMessage, readContent } from "@/lib/server-content";
import { sendContactNotifications } from "@/lib/email";
import { reportError } from "@/lib/monitoring";
import { notifyNewLead } from "@/lib/webhook";
import { checkRateLimit, rateLimitKey } from "@/lib/rate-limit";
import type { ContactMessage } from "@/lib/requests";

/**
 * Réception des messages de contact (Phase A — PLAN.md §A4/A5).
 * Validation serveur, rate-limit IP, persistance via lib/server-content.ts
 * (PostgreSQL/Prisma si configuré, sinon JSON dev) : en cas d'échec de
 * persistance la réponse est 503 (aucune perte silencieuse). Notification
 * e-mail à l'entreprise + accusé au client, best-effort après persistance.
 */
export async function POST(request: Request) {
  const rl = await checkRateLimit(rateLimitKey(request, "contact"), 10, 60 * 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Trop de messages envoyés. Réessayez plus tard." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } },
    );
  }

  let data: Record<string, unknown>;
  try {
    data = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Format de données invalide." }, { status: 400 });
  }

  const get = (k: string) => (typeof data[k] === "string" ? (data[k] as string).trim() : "");
  const name = get("name").slice(0, 120);
  const phone = get("phone").slice(0, 40);
  const email = get("email").slice(0, 160);
  const subject = get("subject").slice(0, 160);
  const messageText = get("message").slice(0, 4000);

  // Honeypot (Phase C) : champ invisible rempli par un bot → faux succès,
  // rien n'est persisté ni envoyé.
  if (get("website")) {
    console.info("[contact] honeypot déclenché, requête ignorée");
    return NextResponse.json(
      { ok: true, reference: `MSG-${new Date().getFullYear()}-IGNORE` },
      { status: 201 },
    );
  }

  if (name.length < 2) return NextResponse.json({ error: "Le nom est requis." }, { status: 422 });
  if (!isValidPhone(phone) && !email)
    return NextResponse.json({ error: "Indiquez un téléphone valide ou un e-mail." }, { status: 422 });
  if (phone && !isValidPhone(phone)) return NextResponse.json({ error: "Numéro de téléphone invalide." }, { status: 422 });
  if (email && !isValidEmail(email)) return NextResponse.json({ error: "Adresse e-mail invalide." }, { status: 422 });
  if (messageText.length < 10)
    return NextResponse.json({ error: "Votre message est trop court (10 caractères minimum)." }, { status: 422 });

  const reference = `MSG-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  const message: ContactMessage = {
    reference,
    createdAt: new Date().toISOString(),
    name,
    phone,
    email: email || undefined,
    subject: subject || "Sans objet",
    message: messageText,
    status: "Nouvelle",
  };

  try {
    await appendMessage(message);
  } catch (err) {
    void reportError("contact:persistance", err, { reference });
    return NextResponse.json(
      { error: "Service temporairement indisponible. Réessayez plus tard ou contactez-nous par téléphone." },
      { status: 503 },
    );
  }

  try {
    const notifyTo =
      process.env.CONTACT_NOTIFY_EMAIL ?? (await readContent()).settings.email;
    await sendContactNotifications(message, notifyTo);
  } catch (err) {
    console.error("[contact] notification e-mail impossible", err);
  }

  await notifyNewLead("contact", {
    reference,
    name,
    phone,
    email: email || undefined,
    subject: message.subject,
  });

  console.info("[contact] Nouveau message reçu", {
    reference,
    name,
    subject: message.subject,
    receivedAt: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true, reference }, { status: 201 });
}
