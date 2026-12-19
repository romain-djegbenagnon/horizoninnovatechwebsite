"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { CATEGORY_LABELS, type Project } from "@/lib/content";

const GAP = 24; // doit correspondre à gap-6
const AUTOPLAY_MS = 6000;

/**
 * Carrousel des réalisations : défilement horizontal "snap" (tactile natif),
 * flèches + points de navigation, lecture automatique en pause au survol,
 * au focus et si l'utilisateur préfère réduire les animations.
 * La navigation avance par PAGES de cartes visibles (3 sur desktop,
 * 2 en tablette, 1 sur mobile), pas carte par carte.
 */
export function ProjectsCarousel({ projects }: { projects: Project[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const [active, setActive] = useState(0);
  const [perView, setPerView] = useState(3);

  // Cartes visibles selon la largeur d'écran (aligné sur les largeurs CSS :
  // 86 % mobile → 1, 48 % sm → 2, ~32 % lg → 3).
  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      setPerView(w >= 1024 ? 3 : w >= 640 ? 2 : 1);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const pageCount = Math.max(1, Math.ceil(projects.length / perView));
  const currentPage = Math.min(active, pageCount - 1);

  const cardStep = useCallback(() => {
    const track = trackRef.current;
    const first = track?.firstElementChild as HTMLElement | null;
    return first ? first.offsetWidth + GAP : 0;
  }, []);

  const scrollToIndex = useCallback(
    (index: number) => {
      const track = trackRef.current;
      const step = cardStep();
      if (!track || !step) return;
      track.scrollTo({ left: index * step, behavior: "smooth" });
    },
    [cardStep],
  );

  // delta en PAGES (une page = perView cartes) : les flèches et la lecture
  // automatique avancent de 3 cartes sur desktop, 2 en tablette, 1 sur mobile.
  const goBy = useCallback(
    (delta: number) => {
      const track = trackRef.current;
      const step = cardStep();
      if (!track || !step) return;
      const pageStep = step * perView;
      const maxScroll = track.scrollWidth - track.clientWidth;
      let next = track.scrollLeft + delta * pageStep;
      if (delta > 0) {
        if (next >= maxScroll - 8) next = track.scrollLeft >= maxScroll - 8 ? 0 : maxScroll;
      } else if (next <= 8) {
        next = maxScroll;
      }
      track.scrollTo({ left: next, behavior: "smooth" });
    },
    [cardStep, perView],
  );

  // Lecture automatique (pause au survol / focus / reduced-motion)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (pausedRef.current || document.hidden) return;
      goBy(1);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [goBy]);

  // Point actif selon la position de défilement
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        const step = cardStep();
        if (!step) return;
        const idx = Math.min(pageCount - 1, Math.max(0, Math.round(track.scrollLeft / (step * perView))));
        setActive((prev) => (prev === idx ? prev : idx));
      });
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      track.removeEventListener("scroll", onScroll);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [cardStep, perView, pageCount]);

  const pause = () => {
    pausedRef.current = true;
  };
  const resume = () => {
    pausedRef.current = false;
  };

  return (
    <div
      className="mt-12"
      onPointerEnter={pause}
      onPointerLeave={resume}
      onFocus={pause}
      onBlur={resume}
    >
      <div
        ref={trackRef}
        role="region"
        aria-roledescription="carrousel"
        aria-label="Nos réalisations"
        tabIndex={0}
        className="flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth pb-2 outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-[var(--color-brand-500)] [&::-webkit-scrollbar]:hidden"
      >
        {projects.map((p) => (
          <article
            key={p.slug}
            role="group"
            aria-roledescription="diapositive"
            aria-label={`${p.title}, ${p.location}`}
            className="w-[86%] shrink-0 snap-start sm:w-[48%] lg:w-[32%] xl:w-[31.8%]"
          >
            <Link
              href={`/realisations/${p.slug}`}
              className="group block h-full overflow-hidden rounded-2xl bg-white/[0.04] ring-1 ring-white/10 transition hover:ring-[var(--color-brand-500)]/60"
            >
              <span className="relative block aspect-[16/10] overflow-hidden">
                <Image
                  src={p.image}
                  alt={p.imageAlt}
                  fill
                  sizes="(max-width: 640px) 86vw, (max-width: 1024px) 48vw, 33vw"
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
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2" role="tablist" aria-label="Choisir une page de réalisations">
          {Array.from({ length: pageCount }, (_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === currentPage}
              aria-label={`Aller à la page ${i + 1} des réalisations`}
              onClick={() => scrollToIndex(i * perView)}
              className={`h-2.5 rounded-full transition-all duration-300 ${
                i === currentPage ? "w-9 bg-[var(--color-brand-500)]" : "w-2.5 bg-white/35 hover:bg-white/60"
              }`}
            />
          ))}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => goBy(-1)}
            aria-label="Page de réalisations précédente"
            className="grid h-11 w-11 place-items-center rounded-full border border-white/25 text-white transition hover:border-[var(--color-brand-400)] hover:bg-white/10"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => goBy(1)}
            aria-label="Page de réalisations suivante"
            className="grid h-11 w-11 place-items-center rounded-full border border-white/25 text-white transition hover:border-[var(--color-brand-400)] hover:bg-white/10"
          >
            <ChevronRight className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
