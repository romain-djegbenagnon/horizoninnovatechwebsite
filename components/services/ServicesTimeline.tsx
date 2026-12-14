"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Frise de progression des services : une ligne verticale relie les points
 * de chaque service, et sa partie « remplie » (rouge) avance au défilement,
 * du premier point atteint jusqu'au suivant — comme sur la référence
 * (ligne qui se remplit d'un point à l'autre, points pleins/creux).
 *
 * - Ligne à gauche sur mobile, au centre sur grand écran (entre les
 *   colonnes image/texte alternées).
 * - Un point est « atteint » lorsque la ligne de lecture (≈ 55 % de la
 *   hauteur du viewport) dépasse le centre du service correspondant.
 * - Aucune progression n'est enregistrée côté client pour la navigation :
 *   le remplissage est purement visuel et lié au défilement.
 */
export function ServicesTimeline({ children }: { children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fractions, setFractions] = useState<number[]>([]);
  const [progress, setProgress] = useState(0);

  /* Positions relatives (0 → 1) du centre de chaque service dans le conteneur. */
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const measure = () => {
      const containerRect = container.getBoundingClientRect();
      if (containerRect.height === 0) return;
      const next = Array.from(
        container.querySelectorAll<HTMLElement>("[data-timeline-item]"),
      ).map((item) => {
        const rect = item.getBoundingClientRect();
        return (rect.top + rect.height / 2 - containerRect.top) / containerRect.height;
      });
      setFractions((prev) =>
        prev.length === next.length && prev.every((f, i) => Math.abs(f - next[i]) < 0.001)
          ? prev
          : next,
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  /* Progression de défilement, mise à jour via rAF (une fois par frame). */
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let ticking = false;

    const update = () => {
      ticking = false;
      const rect = container.getBoundingClientRect();
      if (rect.height === 0) return;
      const focusY = window.innerHeight * 0.55;
      const next = Math.min(1, Math.max(0, (focusY - rect.top) / rect.height));
      setProgress((prev) => (Math.abs(prev - next) > 0.0005 ? next : prev));
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const first = fractions[0] ?? 0;
  const last = fractions[fractions.length - 1] ?? 1;
  const segment =
    fractions.length > 1
      ? Math.min(1, Math.max(0, (progress - first) / Math.max(0.0001, last - first)))
      : progress >= first
        ? 1
        : 0;
  const currentIndex = fractions.reduce((acc, f, i) => (progress >= f ? i : acc), -1);

  return (
    <div ref={containerRef} className="relative">
      {/* Ligne : fond clair + progression remplie */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-6 w-[3px] -translate-x-1/2 lg:left-1/2"
      >
        <span className="absolute inset-0 rounded-full bg-[var(--color-brand-600)]/15" />
        {fractions.length > 0 && (
          <span
            className="absolute left-0 w-full origin-top rounded-full bg-[var(--color-brand-600)]"
            style={{
              top: `${first * 100}%`,
              height: `${Math.max(0, (last - first) * 100)}%`,
              transform: `scaleY(${segment})`,
            }}
          />
        )}
      </div>

      <div className="relative space-y-24">{children}</div>

      {/* Points des services */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {fractions.map((fraction, i) => {
          const reached = progress >= fraction;
          const isCurrent = i === currentIndex;
          return (
            <span
              key={i}
              className={`absolute left-6 grid h-5 w-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[3px] transition-all duration-300 lg:left-1/2 ${
                reached
                  ? "border-[var(--color-brand-600)] bg-[var(--color-brand-600)] shadow-lg shadow-red-900/30"
                  : "border-[var(--color-brand-600)]/50 bg-white"
              } ${isCurrent ? "scale-125 ring-4 ring-[var(--color-brand-600)]/25" : ""}`}
              style={{ top: `${fraction * 100}%` }}
            />
          );
        })}
      </div>
    </div>
  );
}
