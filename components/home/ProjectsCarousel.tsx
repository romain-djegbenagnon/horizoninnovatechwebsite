"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { CATEGORY_LABELS, type Project } from "@/lib/content";

const AUTOPLAY_MS = 6000;

/**
 * Carrousel des réalisations récentes de la page d'accueil : un projet à
 * la fois, glissé horizontalement (transform), flèches + points de
 * navigation, lecture automatique en pause au survol, au focus et si
 * l'utilisateur préfère réduire les animations. La page d'accueil ne lui
 * passe que les 3 projets les plus récemment ajoutés dans le dashboard.
 */
export function ProjectsCarousel({ projects }: { projects: Project[] }) {
  const [active, setActive] = useState(0);
  const pausedRef = useRef(false);
  const count = projects.length;

  const goTo = useCallback(
    (index: number) => {
      if (count === 0) return;
      setActive(((index % count) + count) % count);
    },
    [count],
  );

  // Lecture automatique (pause au survol / focus / reduced-motion)
  useEffect(() => {
    if (count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (pausedRef.current || document.hidden) return;
      setActive((prev) => (prev + 1) % count);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [count]);

  const pause = () => {
    pausedRef.current = true;
  };
  const resume = () => {
    pausedRef.current = false;
  };

  if (count === 0) return null;

  return (
    <div
      className="mt-12"
      onPointerEnter={pause}
      onPointerLeave={resume}
      onFocus={pause}
      onBlur={resume}
    >
      <div
        role="region"
        aria-roledescription="carrousel"
        aria-label="Nos réalisations récentes"
        className="overflow-hidden"
      >
        <div
          className="flex transition-transform duration-700 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${active * 100}%)` }}
        >
          {projects.map((p, i) => {
            const isActive = i === active;
            return (
              <article
                key={p.slug}
                role="group"
                aria-roledescription="diapositive"
                aria-label={`${p.title}, ${p.location}`}
                aria-hidden={!isActive}
                className="w-full shrink-0 px-1"
              >
                <Link
                  href={`/realisations/${p.slug}`}
                  tabIndex={isActive ? 0 : -1}
                  className="group mx-auto block w-full max-w-4xl overflow-hidden rounded-2xl bg-white/[0.04] ring-1 ring-white/10 transition hover:ring-[var(--color-brand-500)]/60"
                >
                  <span className="relative block aspect-[16/10] overflow-hidden">
                    <Image
                      src={p.image}
                      alt={p.imageAlt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 896px"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" aria-hidden />
                    <span className="absolute left-4 top-4 rounded-full bg-[var(--color-navy-950)]/85 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white backdrop-blur">
                      {CATEGORY_LABELS[p.category]}
                    </span>
                    <span className="absolute bottom-4 left-4 flex items-center gap-1.5 text-sm font-semibold text-white">
                      <MapPin className="h-4 w-4 text-[var(--color-brand-400)]" aria-hidden />
                      {p.location} · {p.year}
                    </span>
                  </span>
                  <span className="block p-6">
                    <span className="font-display block text-xl font-bold text-white">{p.title}</span>
                    <span className="mt-2 line-clamp-2 block min-h-[44px] text-[15px] leading-relaxed text-white/65">
                      {p.description}
                    </span>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-brand-400)]">
                      Voir le projet
                      <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden />
                    </span>
                  </span>
                </Link>
              </article>
            );
          })}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2" role="tablist" aria-label="Choisir une réalisation">
          {projects.map((p, i) => (
            <button
              key={p.slug}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Aller à la réalisation : ${p.title}`}
              onClick={() => goTo(i)}
              className={`h-2.5 rounded-full transition-all duration-300 ${
                i === active ? "w-9 bg-[var(--color-brand-500)]" : "w-2.5 bg-white/35 hover:bg-white/60"
              }`}
            />
          ))}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => goTo(active - 1)}
            aria-label="Réalisation précédente"
            className="grid h-11 w-11 place-items-center rounded-full border border-white/25 text-white transition hover:border-[var(--color-brand-400)] hover:bg-white/10"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => goTo(active + 1)}
            aria-label="Réalisation suivante"
            className="grid h-11 w-11 place-items-center rounded-full border border-white/25 text-white transition hover:border-[var(--color-brand-400)] hover:bg-white/10"
          >
            <ChevronRight className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
