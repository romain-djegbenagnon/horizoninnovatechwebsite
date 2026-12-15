"use client";

/**
 * Dernière ligne de défense (Phase E) : erreur du layout racine lui-même.
 * Doit fournir son propre <html>/<body> (le layout global a échoué).
 */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fr">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          margin: 0,
          padding: "5rem 1rem",
          textAlign: "center",
          color: "#1c1917",
        }}
      >
        <h1>Une erreur est survenue</h1>
        <p>Le site rencontre un problème momentané. Merci de réessayer dans un instant.</p>
        <button
          type="button"
          onClick={reset}
          style={{
            marginTop: "1.5rem",
            padding: "0.75rem 1.5rem",
            borderRadius: "0.5rem",
            border: "none",
            background: "#ea580c",
            color: "#fff",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Réessayer
        </button>
      </body>
    </html>
  );
}
