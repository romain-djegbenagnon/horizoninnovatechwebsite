"use client";

import { useState, type FormEvent } from "react";
import { Quote, X } from "lucide-react";
import { Field, Input, Textarea } from "@/components/forms/fields";
import { TESTIMONIAL_SEED, makeId, saveTestimonials, saveTrash, useTestimonials, useTrash } from "@/lib/admin-store";
import type { Testimonial } from "@/lib/content";
import { EmptyRow, FormActions, ManagerHeader, RowActions } from "./ServicesManager";

type Draft = {
  quote: string;
  author: string;
  context: string;
};

const EMPTY: Draft = { quote: "", author: "", context: "" };

export function TestimonialsManager() {
  const items = useTestimonials();
  const trash = useTrash();
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [error, setError] = useState("");

  function startNew() {
    setDraft(EMPTY);
    setEditingId(null);
    setError("");
    setFormOpen(true);
  }

  function startEdit(t: Testimonial) {
    setDraft({ quote: t.quote, author: t.author, context: t.context });
    setEditingId(t.id);
    setError("");
    setFormOpen(true);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const quote = draft.quote.trim();
    const author = draft.author.trim();
    const context = draft.context.trim();
    if (quote.length < 10) return setError("Le témoignage doit contenir au moins 10 caractères.");
    if (author.length < 2) return setError("Le nom de l'auteur est requis.");
    if (context.length < 2) return setError("Le contexte (projet, lieu…) est requis.");

    const testimonial: Testimonial = {
      id: editingId ?? makeId(),
      quote,
      author,
      context,
    };

    saveTestimonials(
      editingId ? items.map((t) => (t.id === editingId ? testimonial : t)) : [...items, testimonial],
    );
    setFormOpen(false);
  }

  function remove(id: string, label: string) {
    const item = items.find((t) => t.id === id);
    if (!item) return;
    if (window.confirm(`Supprimer le témoignage de ${label} ? Il sera placé dans la corbeille (restauration possible).`)) {
      saveTrash([{ id: makeId(), kind: "testimonials", label, slug: id, deletedAt: new Date().toISOString(), item }, ...trash]);
      saveTestimonials(items.filter((t) => t.id !== id));
    }
  }

  function reset() {
    if (window.confirm("Restaurer la liste des témoignages par défaut ? Vos modifications seront perdues.")) {
      saveTestimonials(TESTIMONIAL_SEED);
      setFormOpen(false);
    }
  }

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  return (
    <div>
      <ManagerHeader title="Témoignages" count={items.length} onNew={startNew} onReset={reset} newLabel="Nouveau témoignage" />

      {formOpen && (
        <form onSubmit={onSubmit} className="mt-6 space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 sm:p-8">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[var(--color-navy-900)]">
              {editingId ? "Modifier le témoignage" : "Nouveau témoignage"}
            </h3>
            <button type="button" onClick={() => setFormOpen(false)} aria-label="Fermer le formulaire" className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

          <Field label="Témoignage" htmlFor="tem-quote" required>
            <Textarea id="tem-quote" rows={4} value={draft.quote} onChange={(e) => set({ quote: e.target.value })} placeholder="Ex : Un chantier livré dans les délais, avec un suivi impeccable du début à la fin…" required />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Auteur" htmlFor="tem-author" required>
              <Input id="tem-author" value={draft.author} onChange={(e) => set({ author: e.target.value })} placeholder="Ex : Client privé, Collectivité locale…" required />
            </Field>
            <Field label="Contexte (projet, lieu)" htmlFor="tem-context" required>
              <Input id="tem-context" value={draft.context} onChange={(e) => set({ context: e.target.value })} placeholder="Ex : Immeuble de bureaux Agora, Cotonou" required />
            </Field>
          </div>

          <FormActions onCancel={() => setFormOpen(false)} />
        </form>
      )}

      <ul className="mt-6 space-y-3">
        {items.map((t) => (
          <li key={t.id} className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[var(--color-navy-900)] text-white" aria-hidden>
              <Quote className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-[15px] font-medium text-[var(--color-navy-900)]">« {t.quote} »</span>
              <span className="mt-0.5 block truncate text-sm text-slate-500">
                {t.author} — {t.context}
              </span>
            </span>
            <RowActions onEdit={() => startEdit(t)} onDelete={() => remove(t.id, `${t.author} — ${t.context}`)} />
          </li>
        ))}
        {items.length === 0 && <EmptyRow message="Aucun témoignage. Créez-en un avec le bouton ci-dessus." />}
      </ul>
    </div>
  );
}
