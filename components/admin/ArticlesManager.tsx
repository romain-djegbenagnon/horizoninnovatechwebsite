"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { X } from "lucide-react";
import { Field, Input, Textarea } from "@/components/forms/fields";
import { ImageUploadField } from "./ImageUploadField";
import { ARTICLE_SEED, formatDateFr, makeId, saveArticles, saveTrash, slugify, useArticles, useTrash } from "@/lib/admin-store";
import type { Article } from "@/lib/content";
import { EmptyRow, FormActions, ManagerHeader, RowActions } from "./ServicesManager";

type Draft = {
  title: string;
  tag: string;
  date: string;
  image: string;
  imageAlt: string;
  excerpt: string;
  bodyText: string;
};

const EMPTY: Draft = {
  title: "", tag: "", date: "",
  image: "", imageAlt: "", excerpt: "", bodyText: "",
};

export function ArticlesManager() {
  const items = useArticles();
  const trash = useTrash();
  const [formOpen, setFormOpen] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [error, setError] = useState("");

  function startNew() {
    setDraft({ ...EMPTY, date: new Date().toISOString().slice(0, 10) });
    setEditingSlug(null);
    setError("");
    setFormOpen(true);
  }

  function startEdit(a: Article) {
    setDraft({
      title: a.title, tag: a.tag, date: a.date, image: a.image,
      imageAlt: a.imageAlt, excerpt: a.excerpt, bodyText: a.body.join("\n\n"),
    });
    setEditingSlug(a.slug);
    setError("");
    setFormOpen(true);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const title = draft.title.trim();
    if (title.length < 3) return setError("Le titre doit contenir au moins 3 caractères.");
    if (!draft.image.trim()) return setError("L'image de couverture est requise (importez un fichier ou collez une URL).");
    if (!draft.date) return setError("La date de publication est requise.");

    let slug = editingSlug ?? slugify(title);
    if (!editingSlug) {
      let i = 2;
      const base = slug;
      while (items.some((a) => a.slug === slug)) slug = `${base}-${i++}`;
    }

    const article: Article = {
      slug,
      title,
      excerpt: draft.excerpt.trim(),
      body: draft.bodyText.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
      date: draft.date,
      tag: draft.tag.trim() || "Actualités",
      image: draft.image.trim(),
      imageAlt: draft.imageAlt.trim() || title,
    };

    saveArticles(editingSlug ? items.map((a) => (a.slug === editingSlug ? article : a)) : [article, ...items]);
    setFormOpen(false);
  }

  function remove(slug: string, title: string) {
    const item = items.find((a) => a.slug === slug);
    if (!item) return;
    if (window.confirm(`Supprimer l'article « ${title} » ? Il sera placé dans la corbeille (restauration possible).`)) {
      saveTrash([{ id: makeId(), kind: "articles", label: title, slug, deletedAt: new Date().toISOString(), item }, ...trash]);
      saveArticles(items.filter((a) => a.slug !== slug));
    }
  }

  function reset() {
    if (window.confirm("Restaurer la liste des articles par défaut ? Vos modifications seront perdues.")) {
      saveArticles(ARTICLE_SEED);
      setFormOpen(false);
    }
  }

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  return (
    <div>
      <ManagerHeader title="Actualités" count={items.length} onNew={startNew} onReset={reset} newLabel="Nouvel article" />

      {formOpen && (
        <form onSubmit={onSubmit} className="mt-6 space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 sm:p-8">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[var(--color-navy-900)]">
              {editingSlug ? "Modifier l'article" : "Nouvel article"}
            </h3>
            <button type="button" onClick={() => setFormOpen(false)} aria-label="Fermer le formulaire" className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Titre" htmlFor="art-title" required>
              <Input id="art-title" value={draft.title} onChange={(e) => set({ title: e.target.value })} required />
            </Field>
            <Field label="Catégorie" htmlFor="art-tag">
              <Input id="art-tag" value={draft.tag} onChange={(e) => set({ tag: e.target.value })} placeholder="Ex : Réalisations" />
            </Field>
            <Field label="Date de publication" htmlFor="art-date" required>
              <Input id="art-date" type="date" value={draft.date} onChange={(e) => set({ date: e.target.value })} required />
            </Field>
            <ImageUploadField
              id="art-image"
              label="Image de couverture"
              required
              hint="Importez l'image depuis votre appareil, ou conservez/collez l'URL d'une image existante."
              value={draft.image}
              onChange={(image) => set({ image })}
            />
          </div>

          <Field label="Résumé (aperçu)" htmlFor="art-excerpt">
            <Textarea id="art-excerpt" rows={2} value={draft.excerpt} onChange={(e) => set({ excerpt: e.target.value })} />
          </Field>
          <Field label="Contenu (un paragraphe par bloc séparé par une ligne vide)" htmlFor="art-body">
            <Textarea id="art-body" rows={8} value={draft.bodyText} onChange={(e) => set({ bodyText: e.target.value })} />
          </Field>
          <Field label="Texte alternatif de l'image" htmlFor="art-alt">
            <Input id="art-alt" value={draft.imageAlt} onChange={(e) => set({ imageAlt: e.target.value })} />
          </Field>

          <FormActions onCancel={() => setFormOpen(false)} />
        </form>
      )}

      <ul className="mt-6 space-y-3">
        {items.map((a) => (
          <li key={a.slug} className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
            <span className="relative hidden h-16 w-24 shrink-0 overflow-hidden rounded-xl sm:block">
              <Image src={a.image} alt="" fill sizes="96px" className="object-cover" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="font-display block truncate font-bold text-[var(--color-navy-900)]">{a.title}</span>
              <span className="mt-0.5 block text-sm text-slate-500">
                {a.tag} · {formatDateFr(a.date)}
              </span>
            </span>
            <RowActions onEdit={() => startEdit(a)} onDelete={() => remove(a.slug, a.title)} />
          </li>
        ))}
        {items.length === 0 && <EmptyRow message="Aucun article. Créez-en un avec le bouton ci-dessus." />}
      </ul>
    </div>
  );
}
