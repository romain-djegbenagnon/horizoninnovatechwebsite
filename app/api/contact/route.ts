import { NextResponse } from "next/server";
import { isValidEmail, isValidPhone } from "@/lib/validation";
import { appendMessage } from "@/lib/server-content";

/**
 * Réception des messages de contact.
 * Phase frontend : validation serveur + journalisation.
 * Phase 2 : persister en PostgreSQL via Prisma (voir prisma/schema.prisma).
 */
export async function POST(request: Request) {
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
  const message = get("message").slice(0, 4000);

  if (name.length < 2) return NextResponse.json({ error: "Le nom est requis." }, { status: 422 });
  if (!isValidPhone(phone) && !email)
    return NextResponse.json({ error: "Indiquez un téléphone valide ou un e-mail." }, { status: 422 });
  if (phone && !isValidPhone(phone)) return NextResponse.json({ error: "Numéro de téléphone invalide." }, { status: 422 });
  if (email && !isValidEmail(email)) return NextResponse.json({ error: "Adresse e-mail invalide." }, { status: 422 });
  if (message.length < 10)
    return NextResponse.json({ error: "Votre message est trop court (10 caractères minimum)." }, { status: 422 });

  const reference = `MSG-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

  // Persistance serveur (consultable dans le tableau de bord, section Contact).
  try {
    await appendMessage({
      reference,
      createdAt: new Date().toISOString(),
      name,
      phone,
      email: email || undefined,
      subject: subject || "Sans objet",
      message,
      status: "Nouvelle",
    });
  } catch (err) {
    console.error("[contact] persistance impossible", err);
  }
  console.info("[contact] Nouveau message reçu", {
    reference,
    name,
    subject,
    receivedAt: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true, reference }, { status: 201 });
}
