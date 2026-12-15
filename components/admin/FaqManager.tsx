"use client";

import { useState, type FormEvent } from "react";
import { MessageSquare, X } from "lucide-react";
import { Field, Input, Textarea } from "@/components/forms/fields";
import { FAQ_SEED, makeId, saveFaqs, saveTrash, useFaqs, useTrash } from "@/lib/admin-store";
import type { Faq } from "@/lib/content";
import { EmptyRow, FormActions, ManagerHeader, RowActions } from "./ServicesManager";

type Draft = { question: string; answer: string };

const EMPTY: Draft = { question: "", answer: "" };

/** FAQ publique éditable (Phase D) — même patron que les témoignages. */
export function FaqManager() {
  const items = useFaqs();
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

  function startEdit(f: Faq) {
    setDraft({ question: f.question, answer: f.answer });
    setEditingId(f.id);
    setError("");
    setFormOpen(true);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const question = draft.question.trim();
    const answer = draft.answer.trim();
    if (question.length < 10) return setError("La question doit contenir au moins 10 caractères.");
    if (answer.length < 10) return setError("La réponse doit contenir au moins 10 caractères.");

    const faq: Faq = { id: editingId ?? makeId(), question, answer };
    saveFaqs(editingId ? items.map((f) => (f.id === editingId ? faq : f)) : [...items, faq]);
    setFormOpen(false);
  }

  function remove(id: string, label: string) {
    const item = items.find((f) => f.id === id);
    if (!item) return;
    if (window.confirm(`Supprimer la question « ${label} » ? Elle sera placée dans la corbeille (restauration possible).`)) {
      saveTrash([{ id: makeId(), kind: "faqs", label, slug: id, deletedAt: new Date().toISOString(), item }, ...trash]);
      saveFaqs(items.filter((f) => f.id !== id));
    }
  }

  function reset() {
    if (window.confirm("Restaurer la liste des questions fréquentes par défaut ? Vos modifications seront perdues.")) {
      saveFaqs(FAQ_SEED);
      setFormOpen(false);
    }
  }

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  return (
    <div>
      <ManagerHeader title="FAQ" count={items.length} onNew={startNew} onReset={reset} newLabel="Nouvelle question" />

      {formOpen && (
        <form onSubmit={onSubmit} className="mt-6 space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 sm:p-8">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[var(--color-navy-900)]">
              {editingId ? "Modifier la question" : "Nouvelle question"}
            </h3>
            <button type="button" onClick={() => setFormOpen(false)} aria-label="Fermer le formulaire" className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

          <Field label="Question" htmlFor="faq-question" required>
            <Input id="faq-question" value={draft.question} onChange={(e) => set({ question: e.target.value })} placeholder="Ex : Sous quel délai recevrai-je mon devis ?" required />
          </Field>
          <Field label="Réponse" htmlFor="faq-answer" required>
            <Textarea id="faq-answer" rows={5} value={draft.answer} onChange={(e) => set({ answer: e.target.value })} placeholder="Votre réponse, claire et concise…" required />
          </Field>

          <FormActions onCancel={() => setFormOpen(false)} />
        </form>
      )}

      <ul className="mt-6 space-y-3">
        {items.map((f) => (
          <li key={f.id} className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[var(--color-navy-900)] text-white" aria-hidden>
              <MessageSquare className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-1 text-[15px] font-medium text-[var(--color-navy-900)]">{f.question}</span>
              <span className="mt-0.5 line-clamp-2 block text-sm text-slate-500">{f.answer}</span>
            </span>
            <RowActions onEdit={() => startEdit(f)} onDelete={() => remove(f.id, f.question)} />
          </li>
        ))}
        {items.length === 0 && <EmptyRow message="Aucune question fréquente. Créez-en une avec le bouton ci-dessus." />}
      </ul>
    </div>
  );
}
