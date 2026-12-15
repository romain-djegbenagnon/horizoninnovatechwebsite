"use client";

import { Briefcase, HardHat, MessageSquare, Newspaper, Quote, RotateCcw, Trash2 } from "lucide-react";
import { formatDateFr, saveArticles, saveFaqs, saveProjects, saveServices, saveTestimonials, saveTrash, useArticles, useFaqs, useProjects, useServices, useTestimonials, useTrash, type TrashEntry } from "@/lib/admin-store";
import type { Article, Faq, Project, Service, Testimonial } from "@/lib/content";

const KIND_LABELS: Record<TrashEntry["kind"], string> = {
  services: "Service",
  projects: "Réalisation",
  articles: "Article",
  testimonials: "Témoignage",
  faqs: "FAQ",
};

const KIND_ICONS: Record<TrashEntry["kind"], typeof Briefcase> = {
  services: Briefcase,
  projects: HardHat,
  articles: Newspaper,
  testimonials: Quote,
  faqs: MessageSquare,
};

/** Corbeille : éléments supprimés des sections Services / Réalisations / Actualités / Témoignages, restaurables ou supprimables définitivement. */
export function TrashManager() {
  const trash = useTrash();
  const services = useServices();
  const projects = useProjects();
  const articles = useArticles();
  const testimonials = useTestimonials();
  const faqs = useFaqs();

  function restore(entry: TrashEntry) {
    if (entry.kind === "services") saveServices([...services, entry.item as Service]);
    if (entry.kind === "projects") saveProjects([entry.item as Project, ...projects]);
    if (entry.kind === "articles") saveArticles([entry.item as Article, ...articles]);
    if (entry.kind === "testimonials") saveTestimonials([...testimonials, entry.item as Testimonial]);
    if (entry.kind === "faqs") saveFaqs([...faqs, entry.item as Faq]);
    saveTrash(trash.filter((t) => t.id !== entry.id));
  }

  function deleteForever(entry: TrashEntry) {
    if (window.confirm(`Supprimer définitivement « ${entry.label} » ? Cette action est irréversible.`)) {
      saveTrash(trash.filter((t) => t.id !== entry.id));
    }
  }

  function emptyTrash() {
    if (trash.length === 0) return;
    if (window.confirm(`Vider la corbeille (${trash.length} élément${trash.length > 1 ? "s" : ""}) ? Cette action est irréversible.`)) {
      saveTrash([]);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-extrabold text-[var(--color-navy-900)]">
          Corbeille <span className="text-base font-semibold text-slate-400">({trash.length})</span>
        </h2>
        {trash.length > 0 && (
          <button
            type="button"
            onClick={emptyTrash}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-red-600 ring-1 ring-red-200 transition hover:bg-red-600 hover:text-white"
          >
            <Trash2 className="h-4 w-4" aria-hidden /> Vider la corbeille
          </button>
        )}
      </div>

      <p className="mt-3 text-[15px] text-slate-600">
        Les services, réalisations, articles et témoignages supprimés sont conservés ici : restaurez-les ou supprimez-les définitivement.
      </p>

      <ul className="mt-6 space-y-3">
        {trash.map((entry) => {
          const Icon = KIND_ICONS[entry.kind];
          return (
            <li key={entry.id} className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="font-display block truncate font-bold text-[var(--color-navy-900)]">{entry.label}</span>
                <span className="mt-0.5 block text-sm text-slate-500">
                  {KIND_LABELS[entry.kind]} · supprimé le {formatDateFr(entry.deletedAt)}
                </span>
              </span>
              <span className="flex shrink-0 gap-1.5">
                <button
                  type="button"
                  onClick={() => restore(entry)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-navy-900)] px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--color-brand-600)]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden /> Restaurer
                </button>
                <button
                  type="button"
                  onClick={() => deleteForever(entry)}
                  aria-label={`Supprimer définitivement ${entry.label}`}
                  className="grid h-10 w-10 place-items-center rounded-lg bg-red-50 text-red-600 transition hover:bg-red-600 hover:text-white"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </span>
            </li>
          );
        })}
        {trash.length === 0 && (
          <li className="rounded-2xl bg-white p-10 text-center text-[15px] text-slate-500 ring-1 ring-slate-200/70">
            La corbeille est vide. Les éléments supprimés des sections Services, Réalisations, Actualités et Témoignages apparaîtront ici.
          </li>
        )}
      </ul>
    </div>
  );
}
