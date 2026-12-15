"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

/**
 * Bouton d'action newsletter (confirmation / désinscription, Phase D).
 * Le jeton arrive par l'URL du mail ; l'action est confirmée en POST
 * (aucune mutation sur simple préchargement de lien par un scanner).
 */
export function NewsletterAction({
  token,
  action,
}: {
  token: string;
  action: "confirmer" | "desinscrire";
}) {
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function run() {
    setState("loading");
    try {
      const res = await fetch(`/api/newsletter/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error ?? "Action impossible.");
      setState("done");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Action impossible.");
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 px-5 py-4 text-[15px] font-medium text-emerald-800">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
        {action === "confirmer"
          ? "Inscription confirmée. Merci ! Vous recevrez nos prochaines actualités."
          : "Désinscription enregistrée. Vous ne recevrez plus nos e-mails."}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={run}
        disabled={state === "loading" || !token}
        className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand-600)] px-7 py-3.5 text-[15px] font-semibold text-white shadow-md transition hover:bg-[var(--color-brand-500)] disabled:opacity-60"
      >
        {state === "loading" ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Traitement…
          </>
        ) : action === "confirmer" ? (
          "Confirmer mon inscription"
        ) : (
          "Confirmer ma désinscription"
        )}
      </button>
      {state === "error" && (
        <p role="alert" className="flex items-center gap-2 text-[15px] text-red-700">
          <AlertCircle className="h-5 w-5 shrink-0" aria-hidden /> {message}
        </p>
      )}
      {!token && (
        <p role="alert" className="text-[15px] text-red-700">
          Lien incomplet : le jeton est absent de l’adresse.
        </p>
      )}
    </div>
  );
}
