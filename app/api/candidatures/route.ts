import { NextResponse } from "next/server";
import { appendCandidature, readContent } from "@/lib/server-content";
import { JOBS } from "@/lib/content";
import { sendCandidatureNotifications } from "@/lib/email";
import { reportError } from "@/lib/monitoring";
import { notifyNewLead } from "@/lib/webhook";
import { isAllowedAttachmentUrl, isValidEmail, isValidPhone } from "@/lib/validation";
import { checkRateLimit, rateLimitKey } from "@/lib/rate-limit";
import type { Candidature } from "@/lib/requests";

/**
 * Réception des candidatures (Phase D) : POST { name, phone, email?, jobSlug,
 * message, cvUrl?, website? }. Honeypot + rate-limit + persistance (503 si
 * elle échoue) + notification e-mail et webhook, comme /api/devis.
 */
export async function POST(request: Request) {
  const rl = await checkRateLimit(rateLimitKey(request, "candidatures"), 5, 60 * 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Trop de candidatures envoyées. Réessayez plus tard." },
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

  if (get("website")) {
    return NextResponse.json(
      { ok: true, reference: `CAND-${new Date().getFullYear()}-IGNORE` },
      { status: 201 },
    );
  }

  const name = get("name").slice(0, 120);
  const phone = get("phone").slice(0, 40);
  const email = get("email").slice(0, 160);
  const jobSlug = get("jobSlug").slice(0, 80);
  const message = get("message").slice(0, 4000);
  const cvUrl = get("cvUrl").slice(0, 600);

  if (name.length < 2) return NextResponse.json({ error: "Le nom est requis." }, { status: 422 });
  if (!isValidPhone(phone)) return NextResponse.json({ error: "Numéro de téléphone invalide." }, { status: 422 });
  if (email && !isValidEmail(email)) return NextResponse.json({ error: "Adresse e-mail invalide." }, { status: 422 });
  if (message.length < 20)
    return NextResponse.json({ error: "Votre message est trop court (20 caractères minimum)." }, { status: 422 });

  const job = JOBS.find((j) => j.slug === jobSlug);
  if (!job) return NextResponse.json({ error: "Offre inconnue." }, { status: 422 });
  if (cvUrl && !isAllowedAttachmentUrl(cvUrl)) {
    return NextResponse.json({ error: "Pièce jointe non valide." }, { status: 422 });
  }

  const reference = `CAND-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  const candidature: Candidature = {
    reference,
    createdAt: new Date().toISOString(),
    name,
    phone,
    email: email || undefined,
    jobSlug: job.slug,
    jobTitle: job.title,
    message,
    cvUrl: cvUrl || undefined,
    status: "Nouvelle",
  };

  try {
    await appendCandidature(candidature);
  } catch (err) {
    void reportError("candidatures:persistance", err, { reference });
    return NextResponse.json(
      { error: "Service temporairement indisponible. Réessayez plus tard." },
      { status: 503 },
    );
  }

  try {
    const notifyTo =
      process.env.CONTACT_NOTIFY_EMAIL ?? (await readContent()).settings.email;
    await sendCandidatureNotifications(candidature, notifyTo);
  } catch (err) {
    console.error("[candidatures] notification e-mail impossible", err);
  }
  await notifyNewLead("candidature", {
    reference,
    name,
    phone,
    email: email || undefined,
    jobTitle: job.title,
  });

  return NextResponse.json({ ok: true, reference }, { status: 201 });
}
