"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { X, MapPin, ArrowRight, Expand, ChevronLeft, ChevronRight } from "lucide-react";
import { CATEGORY_LABELS, type Project, type ProjectCategory } from "@/lib/content";

type Filter = "all" | ProjectCategory;

/** Nombre de projets affichés par page dans la galerie. */
const PAGE_SIZE = 9;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Toutes les réalisations" },
  { value: "batiments", label: CATEGORY_LABELS.batiments },
  { value: "routes", label: CATEGORY_LABELS.routes },
  { value: "genie-civil", label: CATEGORY_LABELS["genie-civil"] },
];

export function ProjectsGallery({ projects: PROJECTS }: { projects: Project[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const [lightbox, setLightbox] = useState<Project | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(
    () => (filter === "all" ? PROJECTS : PROJECTS.filter((p) => p.category === filter)),
    [filter, PROJECTS],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function changeFilter(value: Filter) {
    setFilter(value);
    setPage(1);
  }

  function changePage(next: number) {
    setPage(Math.min(Math.max(next, 1), totalPages));
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setLightbox(null);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [lightbox]);

  return (
    <div ref={topRef} className="scroll-mt-24">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrer les réalisations">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="tab"
            aria-selected={filter === f.value}
            onClick={() => changeFilter(f.value)}
            className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${
              filter === f.value
                ? "bg-[var(--color-navy-900)] text-white shadow-md"
                : "bg-white text-[var(--color-navy-900)] ring-1 ring-slate-200 hover:ring-[var(--color-brand-500)]"
            }`}
          >
            {f.label}
            <span className="ml-2 text-xs opacity-70">
              {f.value === "all" ? PROJECTS.length : PROJECTS.filter((p) => p.category === f.value).length}
            </span>
          </button>
        ))}
      </div>

      <p className="mt-5 text-sm text-slate-500" aria-live="polite">
        {filtered.length} projet{filtered.length > 1 ? "s" : ""}
      </p>

      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((p) => (
          <article
            key={p.slug}
            className="group overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70 transition duration-300 hover:-translate-y-1 hover:shadow-xl"
          >
            <div className="relative aspect-[4/3] overflow-hidden">
              <Image
                src={p.image}
                alt={p.imageAlt}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute left-4 top-4 rounded-full bg-[var(--color-navy-950)]/85 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white backdrop-blur">
                {CATEGORY_LABELS[p.category]}
              </span>
              <button
                type="button"
                onClick={() => setLightbox(p)}
                aria-label={`Agrandir la photo de ${p.title}`}
                className="absolute bottom-4 right-4 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-[var(--color-navy-900)] opacity-0 shadow transition group-hover:opacity-100 focus:opacity-100"
              >
                <Expand className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <div className="p-5">
              <h3 className="font-display text-lg font-bold leading-snug text-[var(--color-navy-900)]">{p.title}</h3>
              <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-500">
                <MapPin className="h-4 w-4 text-[var(--color-brand-600)]" aria-hidden />
                {p.location} · {p.year}
                {p.surface && <span aria-hidden>·</span>}
                {p.surface}
              </p>
              <p className="mt-3 line-clamp-2 text-[15px] leading-relaxed text-slate-600">{p.description}</p>
              <Link
                href={`/realisations/${p.slug}`}
                className="mt-4 inline-flex items-center gap-1.5 text-[15px] font-semibold text-[var(--color-brand-600)] transition hover:gap-2.5 hover:text-[var(--color-brand-500)]"
              >
                Voir le projet
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </article>
        ))}
      </div>

      {/* Pagination : 9 projets par page */}
      <nav aria-label="Pagination des réalisations" className="mt-12 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => changePage(safePage - 1)}
          disabled={safePage <= 1}
          aria-label="Page précédente"
          className="inline-flex items-center gap-1.5 rounded-lg bg-white px-5 py-3 text-[15px] font-semibold text-[var(--color-navy-900)] shadow-sm ring-1 ring-slate-200 transition enabled:hover:ring-[var(--color-brand-500)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
          Précédent
        </button>

        {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) =>
          p === safePage ? (
            <span
              key={p}
              aria-current="page"
              className="grid h-11 w-11 place-items-center rounded-lg bg-[var(--color-brand-600)] text-[15px] font-bold text-white shadow-md"
            >
              {p}
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => changePage(p)}
              aria-label={`Page ${p}`}
              className="grid h-11 w-11 place-items-center rounded-lg bg-white text-[15px] font-semibold text-[var(--color-navy-900)] shadow-sm ring-1 ring-slate-200 transition hover:ring-[var(--color-brand-500)]"
            >
              {p}
            </button>
          ),
        )}

        <button
          type="button"
          onClick={() => changePage(safePage + 1)}
          disabled={safePage >= totalPages}
          aria-label="Page suivante"
          className="inline-flex items-center gap-1.5 rounded-lg bg-white px-5 py-3 text-[15px] font-semibold text-[var(--color-navy-900)] shadow-sm ring-1 ring-slate-200 transition enabled:hover:ring-[var(--color-brand-500)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          Suivant
          <ChevronRight className="h-4 w-4" aria-hidden />
        </button>
      </nav>

      {lightbox && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Photo du projet ${lightbox.title}`}
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            aria-label="Fermer"
            className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/25"
          >
            <X className="h-6 w-6" aria-hidden />
          </button>
          <figure className="max-h-[88vh] w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl">
              <Image src={lightbox.image} alt={lightbox.imageAlt} fill sizes="90vw" className="object-cover" priority />
            </div>
            <figcaption className="mt-4 text-center text-[15px] text-white/85">
              <strong className="text-white">{lightbox.title}</strong> — {lightbox.location} ({lightbox.year})
              <Link href={`/realisations/${lightbox.slug}`} className="ml-2 font-semibold text-[var(--color-brand-400)] underline">
                Voir la fiche projet
              </Link>
            </figcaption>
          </figure>
        </div>
      )}
    </div>
  );
}
