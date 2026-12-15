import { NextResponse } from "next/server";
import { readRequests } from "@/lib/server-content";
import { findQuotePublicStatus } from "@/lib/requests";
import { checkRateLimit, rateLimitKey } from "@/lib/rate-limit";

/**
 * Suivi public d'une demande de devis (Phase D) : GET ?reference=DEV-AAAA-XXXXX
 * Réponse minimale (statut, type, date) — aucune donnée personnelle.
 * Rate-limit par IP pour limiter l'énumération des références.
 */
export async function GET(request: Request) {
  const rl = await checkRateLimit(rateLimitKey(request, "suivi"), 10, 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Trop de recherches. Réessayez dans un instant." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } },
    );
  }

  const reference = new URL(request.url).searchParams.get("reference") ?? "";
  if (!reference.trim()) {
    return NextResponse.json({ error: "Référence manquante." }, { status: 400 });
  }

  const { quotes } = await readRequests();
  const found = findQuotePublicStatus(quotes, reference);
  if (!found) {
    return NextResponse.json(
      { error: "Aucune demande trouvée pour cette référence." },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true, ...found });
}
