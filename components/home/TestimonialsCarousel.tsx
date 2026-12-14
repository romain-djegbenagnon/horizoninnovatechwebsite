"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { TESTIMONIALS, type Testimonial } from "@/lib/content";

const AUTOPLAY_MS = 7000;

/**
 * Carrousel de témoignages, un à la fois : fondu entre les avis,
 * flèches + points de navigation, lecture automatique en pause
 * au survol / focus et désactivée si reduced-motion.
 */
export function TestimonialsCarousel({ testimonials = TESTIMONIALS }: { testimonials?: Testimonial[] }) {
  const [index, setIndex] = useState(0);
  const pausedRef = useRef(false);
  const count = testimonials.length;

  const go = useCallback(
    (delta: number) => setIndex((i) => (i + delta + count) % count),
    [count],
  );

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (pausedRef.current || document.hidden) return;
      go(1);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [go]);

  const pause = () => {
    pausedRef.current = true;
  };
  const resume = () => {
    pausedRef.current = false;
  };

  if (count === 0) return null;

  return (
    <div onPointerEnter={pause} onPointerLeave={resume} onFocus={pause} onBlur={resume}>
      <Quote className="mx-auto h-10 w-10 text-[var(--color-brand-600)]" aria-hidden />

      <div className="relative mt-6 grid" aria-live="polite">
        {testimonials.map((t, i) => {
          const isActive = i === index;
          return (
            <figure
              key={t.id}
              aria-hidden={!isActive}
              className={`col-start-1 row-start-1 transition-all duration-700 ease-out ${
                isActive
                  ? "pointer-events-auto translate-y-0 opacity-100"
                  : "pointer-events-none translate-y-3 opacity-0"
              }`}
            >
              <blockquote className="font-display mx-auto max-w-3xl text-2xl font-bold leading-snug text-[var(--color-navy-900)] sm:text-[32px]">
                «&nbsp;{t.quote}&nbsp;»
              </blockquote>
              <figcaption className="mt-6 text-[15px] font-semibold text-slate-500">
                {t.author} — {t.context}
              </figcaption>
            </figure>
          );
        })}
      </div>

      <div className="mt-8 flex items-center justify-center gap-5">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Témoignage précédent"
          className="grid h-11 w-11 place-items-center rounded-full border border-slate-300 text-[var(--color-navy-900)] transition hover:border-[var(--color-brand-500)] hover:text-[var(--color-brand-600)]"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </button>
        <div className="flex items-center gap-2" role="tablist" aria-label="Choisir un témoignage">
          {testimonials.map((t, i) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Afficher le témoignage de ${t.author}`}
              onClick={() => setIndex(i)}
              className={`h-2.5 rounded-full transition-all duration-300 ${
                i === index ? "w-9 bg-[var(--color-brand-600)]" : "w-2.5 bg-slate-300 hover:bg-slate-400"
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Témoignage suivant"
          className="grid h-11 w-11 place-items-center rounded-full border border-slate-300 text-[var(--color-navy-900)] transition hover:border-[var(--color-brand-500)] hover:text-[var(--color-brand-600)]"
        >
          <ChevronRight className="h-5 w-5" aria-hidden />
        </button>
      </div>
      <p className="mt-4 text-center text-sm text-slate-400">
        Témoignages clients — à remplacer/compléter par les avis officiels
      </p>
    </div>
  );
}
