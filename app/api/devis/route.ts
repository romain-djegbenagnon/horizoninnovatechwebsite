import { NextResponse } from "next/server";
import { isValidEmail, isValidPhone } from "@/lib/validation";
import { appendQuote } from "@/lib/server-content";

/**
 * Réception des demandes de devis.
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
  const projectType = get("projectType").slice(0, 80);
  const location = get("location").slice(0, 160);
  const description = get("description").slice(0, 4000);

  if (name.length < 2) return NextResponse.json({ error: "Le nom est requis." }, { status: 422 });
  if (!isValidPhone(phone)) return NextResponse.json({ error: "Numéro de téléphone invalide." }, { status: 422 });
  if (email && !isValidEmail(email)) return NextResponse.json({ error: "Adresse e-mail invalide." }, { status: 422 });
  if (!projectType) return NextResponse.json({ error: "Le type de projet est requis." }, { status: 422 });
  if (description.length < 20)
    return NextResponse.json({ error: "La description du projet est trop courte (20 caractères minimum)." }, { status: 422 });

  const reference = `DEV-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

  // Persistance serveur (consultable dans le tableau de bord, section Contact).
  // Phase 2 : migrer vers Prisma/PostgreSQL (voir prisma/schema.prisma).
  try {
    await appendQuote({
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
      status: "Nouvelle",
    });
  } catch (err) {
    console.error("[devis] persistance impossible", err);
  }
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
