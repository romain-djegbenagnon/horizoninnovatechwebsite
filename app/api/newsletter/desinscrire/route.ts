import { NextResponse } from "next/server";
import { unsubscribeNewsletter } from "@/lib/server-content";
import { checkRateLimit, rateLimitKey } from "@/lib/rate-limit";

/** Désinscription newsletter par jeton (Phase D) : POST { token }. */
export async function POST(request: Request) {
  const rl = await checkRateLimit(rateLimitKey(request, "newsletter-unsub"), 10, 15 * 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessayez plus tard." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } },
    );
  }

  let token = "";
  try {
    const body = (await request.json()) as Record<string, unknown>;
    token = typeof body.token === "string" ? body.token.trim() : "";
  } catch {
    return NextResponse.json({ error: "Format de données invalide." }, { status: 400 });
  }
  if (token.length < 20) {
    return NextResponse.json({ error: "Lien invalide." }, { status: 422 });
  }

  const ok = await unsubscribeNewsletter(token);
  if (!ok) {
    return NextResponse.json({ error: "Lien invalide." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
