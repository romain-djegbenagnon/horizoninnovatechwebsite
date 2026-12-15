import { NextResponse } from "next/server";
import { isAllowedAttachmentUrl, isValidEmail, isValidPhone } from "@/lib/validation";
import { appendQuote, readContent } from "@/lib/server-content";
import { sendQuoteNotifications } from "@/lib/email";
import { reportError } from "@/lib/monitoring";
import { notifyNewLead } from "@/lib/webhook";
import { checkRateLimit, rateLimitKey } from "@/lib/rate-limit";
import type { QuoteRequest } from "@/lib/requests";

/**
 * Réception des demandes de devis (Phase A — PLAN.md §A4/A5).
 * Validation serveur, rate-limit IP, persistance via lib/server-content.ts
 * (PostgreSQL/Prisma si configuré, sinon JSON dev) : en cas d'échec de
 * persistance la réponse est 503 (aucune perte silencieuse). Notification
 * e-mail à l'entreprise + accusé au client, best-effort après persistance.
 */
export async function POST(request: Request) {
  const rl = await checkRateLimit(rateLimitKey(request, "devis"), 10, 60 * 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Trop de demandes envoyées. Réessayez plus tard." },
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
  const projectType = get("projectType").slice(0, 80);
  const location = get("location").slice(0, 160);
  const description = get("description").slice(0, 4000);

  // Honeypot (Phase C) : champ invisible rempli par un bot → faux succès,
  // rien n'est persisté ni envoyé.
  if (get("website")) {
    console.info("[devis] honeypot déclenché, requête ignorée");
    return NextResponse.json(
      { ok: true, reference: `DEV-${new Date().getFullYear()}-IGNORE` },
      { status: 201 },
    );
  }

  // Pièces jointes (Phase D) : URLs générées par /api/pieces-jointes uniquement.
  const rawAttachments = Array.isArray(data.attachments)
    ? data.attachments
        .filter((a): a is string => typeof a === "string")
        .map((a) => a.trim())
        .filter(Boolean)
        .slice(0, 5)
    : [];
  if (rawAttachments.some((a) => !isAllowedAttachmentUrl(a))) {
    return NextResponse.json({ error: "Pièce jointe non valide." }, { status: 422 });
  }

  if (name.length < 2) return NextResponse.json({ error: "Le nom est requis." }, { status: 422 });
  if (!isValidPhone(phone)) return NextResponse.json({ error: "Numéro de téléphone invalide." }, { status: 422 });
  if (email && !isValidEmail(email)) return NextResponse.json({ error: "Adresse e-mail invalide." }, { status: 422 });
  if (!projectType) return NextResponse.json({ error: "Le type de projet est requis." }, { status: 422 });
  if (description.length < 20)
    return NextResponse.json({ error: "La description du projet est trop courte (20 caractères minimum)." }, { status: 422 });

  const reference = `DEV-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  const quote: QuoteRequest = {
    reference,
    createdAt: new Date().toISOString(),
    name,
    phone,
    email: email || undefined,
    projectType,
    location,
    budget: get("budget").slice(0, 80) || undefined,
    deadline: get("deadline").slice(0, 120) || undefined,
    description,
    attachments: rawAttachments.length > 0 ? rawAttachments : undefined,
    status: "Nouvelle",
  };

  try {
    await appendQuote(quote);
  } catch (err) {
    void reportError("devis:persistance", err, { reference });
    return NextResponse.json(
      { error: "Service temporairement indisponible. Réessayez plus tard ou contactez-nous par téléphone." },
      { status: 503 },
    );
  }

  try {
    const notifyTo =
      process.env.CONTACT_NOTIFY_EMAIL ?? (await readContent()).settings.email;
    await sendQuoteNotifications(quote, notifyTo);
  } catch (err) {
    console.error("[devis] notification e-mail impossible", err);
  }

  await notifyNewLead("devis", {
    reference,
    name,
    phone,
    email: email || undefined,
    projectType,
    location,
  });

  console.info("[devis] Nouvelle demande reçue", {
    reference,
    name,
    phone,
    projectType,
    location,
    receivedAt: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true, reference }, { status: 201 });
}
