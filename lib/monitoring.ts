import { logError, redactMeta, type LogMeta } from "./log";

/**
 * Remontée d'erreurs (Phase E) : journal structuré systématique, plus
 * POST optionnel vers MONITORING_WEBHOOK_URL (endpoint d'alerte de
 * l'exploitant : Slack/Discord incoming webhook, passerelle Sentry,
 * form ',', etc.). En-tête x-hook-secret si MONITORING_WEBHOOK_SECRET
 * est défini. Ne lève jamais — un échec de monitoring ne doit pas
 * masquer l'erreur d'origine ni casser la requête.
 */
export async function reportError(
  context: string,
  err: unknown,
  meta?: LogMeta,
): Promise<boolean> {
  const message = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  logError(context, message, { ...meta, error: message });

  const url = process.env.MONITORING_WEBHOOK_URL;
  if (!url) return false;

  const secret = process.env.MONITORING_WEBHOOK_SECRET;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(secret ? { "x-hook-secret": secret } : {}),
      },
      body: JSON.stringify({
        source: "horizon-innovatech-site",
        context,
        message,
        error: message,
        meta: redactMeta(meta),
        occurredAt: new Date().toISOString(),
      }),
    });
    return res.ok;
  } catch (invokeErr) {
    console.error(
      `[monitoring] webhook injoignable (${context})`,
      invokeErr instanceof Error ? invokeErr.message : String(invokeErr),
    );
    return false;
  }
}
