/**
 * Journalisation structurée (Phase E) : une ligne JSON par événement,
 * exploitable par les loggers de plateforme (Vercel, etc.).
 * Les métadonnées sensibles (mots de passe, jetons, secrets, e-mails,
 * téléphones) sont systématiquement masquées par redaction.
 */
export type LogMeta = Record<string, unknown>;

const SENSITIVE_KEY = /password|token|secret|phone|email|authorization/i;

export function redactMeta(meta?: LogMeta): LogMeta {
  if (!meta) return {};
  const out: LogMeta = {};
  for (const [key, value] of Object.entries(meta)) {
    out[key] = SENSITIVE_KEY.test(key) ? "[redacted]" : value;
  }
  return out;
}

export function buildLogLine(
  level: "info" | "warn" | "error",
  context: string,
  message: string,
  meta?: LogMeta,
): string {
  return JSON.stringify({
    ts: new Date().toISOString(),
    level,
    context,
    message,
    ...redactMeta(meta),
  });
}

export function logInfo(context: string, message: string, meta?: LogMeta): void {
  console.info(buildLogLine("info", context, message, meta));
}

export function logWarn(context: string, message: string, meta?: LogMeta): void {
  console.warn(buildLogLine("warn", context, message, meta));
}

export function logError(context: string, message: string, meta?: LogMeta): void {
  console.error(buildLogLine("error", context, message, meta));
}
