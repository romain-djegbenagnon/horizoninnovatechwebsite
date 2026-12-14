"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { X } from "lucide-react";
import { Field, Input, Select, Textarea } from "@/components/forms/fields";
import { ImageUploadField } from "./ImageUploadField";
import { PROJECT_SEED, makeId, saveProjects, saveTrash, slugify, useProjects, useTrash } from "@/lib/admin-store";
import { CATEGORY_LABELS, type Project, type ProjectCategory } from "@/lib/content";
import { EmptyRow, FormActions, ManagerHeader, RowActions } from "./ServicesManager";

type Draft = {
  title: string;
  category: ProjectCategory;
  location: string;
  year: string;
  client: string;
  surface: string;
  image: string;
  imageAlt: string;
  description: string;
  challenge: string;
  result: string;
  featured: boolean;
};

const EMPTY: Draft = {
  title: "", category: "batiments", location: "", year: "", client: "", surface: "",
  image: "", imageAlt: "", description: "", challenge: "", result: "", featured: false,
};

export function ProjectsManager() {
  const items = useProjects();
  const trash = useTrash();
  const [formOpen, setFormOpen] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [error, setError] = useState("");

  function startNew() {
    setDraft(EMPTY);
    setEditingSlug(null);
    setError("");
    setFormOpen(true);
  }

  function startEdit(p: Project) {
    setDraft({
      title: p.title, category: p.category, location: p.location, year: p.year,
      client: p.client, surface: p.surface ?? "", image: p.image, imageAlt: p.imageAlt,
      description: p.description, challenge: p.challenge, result: p.result, featured: !!p.featured,
    });
    setEditingSlug(p.slug);
    setError("");
    setFormOpen(true);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const title = draft.title.trim();
    if (title.length < 3) return setError("Le titre doit contenir au moins 3 caractères.");
    if (!draft.image.trim()) return setError("La photo principale est requise (importez un fichier ou collez une URL).");

    let slug = editingSlug ?? slugify(title);
    if (!editingSlug) {
      let i = 2;
      const base = slug;
      while (items.some((p) => p.slug === slug)) slug = `${base}-${i++}`;
    }

    const existing = editingSlug ? items.find((p) => p.slug === editingSlug) : undefined;
    const project: Project = {
      slug,
      title,
      category: draft.category,
      location: draft.location.trim(),
      year: draft.year.trim(),
      client: draft.client.trim(),
      surface: draft.surface.trim() || undefined,
      description: draft.description.trim(),
      challenge: draft.challenge.trim(),
      result: draft.result.trim(),
      image: draft.image.trim(),
      imageAlt: draft.imageAlt.trim() || title,
      gallery: existing?.gallery ?? [],
      featured: draft.featured,
    };

    saveProjects(editingSlug ? items.map((p) => (p.slug === editingSlug ? project : p)) : [project, ...items]);
    setFormOpen(false);
  }

  function remove(slug: string, title: string) {
    const item = items.find((p) => p.slug === slug);
    if (!item) return;
    if (window.confirm(`Supprimer la réalisation « ${title} » ? Elle sera placée dans la corbeille (restauration possible).`)) {
      saveTrash([{ id: makeId(), kind: "projects", label: title, slug, deletedAt: new Date().toISOString(), item }, ...trash]);
      saveProjects(items.filter((p) => p.slug !== slug));
    }
  }

  function reset() {
    if (window.confirm("Restaurer la liste des réalisations par défaut ? Vos modifications seront perdues.")) {
      saveProjects(PROJECT_SEED);
      setFormOpen(false);
    }
  }

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  return (
    <div>
      <ManagerHeader title="Réalisations" count={items.length} onNew={startNew} onReset={reset} newLabel="Nouvelle réalisation" />

      {formOpen && (
        <form onSubmit={onSubmit} className="mt-6 space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 sm:p-8">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[var(--color-navy-900)]">
              {editingSlug ? "Modifier la réalisation" : "Nouvelle réalisation"}
            </h3>
            <button type="button" onClick={() => setFormOpen(false)} aria-label="Fermer le formulaire" className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Titre du projet" htmlFor="prj-title" required>
              <Input id="prj-title" value={draft.title} onChange={(e) => set({ title: e.target.value })} required />
            </Field>
            <Field label="Catégorie" htmlFor="prj-category" required>
              <Select id="prj-category" value={draft.category} onChange={(e) => set({ category: e.target.value as ProjectCategory })}>
                {(Object.keys(CATEGORY_LABELS) as ProjectCategory[]).map((c) => (
                  <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
                ))}
              </Select>
            </Field>
            <Field label="Lieu" htmlFor="prj-location">
              <Input id="prj-location" value={draft.location} onChange={(e) => set({ location: e.target.value })} />
            </Field>
            <Field label="Année" htmlFor="prj-year">
              <Input id="prj-year" value={draft.year} onChange={(e) => set({ year: e.target.value })} placeholder="2026" />
            </Field>
            <Field label="Client" htmlFor="prj-client">
              <Input id="prj-client" value={draft.client} onChange={(e) => set({ client: e.target.value })} />
            </Field>
            <Field label="Surface / étendue (optionnel)" htmlFor="prj-surface">
              <Input id="prj-surface" value={draft.surface} onChange={(e) => set({ surface: e.target.value })} placeholder="Ex : 4 200 m² — R+4" />
            </Field>
            <ImageUploadField
              id="prj-image"
              label="Photo principale"
              required
              hint="Importez la photo depuis votre appareil, ou conservez/collez l'URL d'une image existante."
              value={draft.image}
              onChange={(image) => set({ image })}
            />
            <Field label="Texte alternatif de la photo" htmlFor="prj-alt">
              <Input id="prj-alt" value={draft.imageAlt} onChange={(e) => set({ imageAlt: e.target.value })} />
            </Field>
          </div>

          <Field label="Description" htmlFor="prj-desc">
            <Textarea id="prj-desc" rows={3} value={draft.description} onChange={(e) => set({ description: e.target.value })} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Le défi" htmlFor="prj-challenge">
              <Textarea id="prj-challenge" rows={3} value={draft.challenge} onChange={(e) => set({ challenge: e.target.value })} />
            </Field>
            <Field label="Le résultat" htmlFor="prj-result">
              <Textarea id="prj-result" rows={3} value={draft.result} onChange={(e) => set({ result: e.target.value })} />
            </Field>
          </div>

          <label className="flex items-center gap-3 text-[15px] font-medium text-[var(--color-navy-900)]">
            <input
              type="checkbox"
              checked={draft.featured}
              onChange={(e) => set({ featured: e.target.checked })}
              className="h-5 w-5 rounded accent-[#e85d0c]"
            />
            Mettre en avant sur la page d&apos;accueil
          </label>

          <FormActions onCancel={() => setFormOpen(false)} />
        </form>
      )}

      <ul className="mt-6 space-y-3">
        {items.map((p) => (
          <li key={p.slug} className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
            <span className="relative hidden h-16 w-24 shrink-0 overflow-hidden rounded-xl sm:block">
              <Image src={p.image} alt="" fill sizes="96px" className="object-cover" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="font-display block truncate font-bold text-[var(--color-navy-900)]">{p.title}</span>
              <span className="mt-0.5 block text-sm text-slate-500">
                {CATEGORY_LABELS[p.category]} · {p.location} · {p.year}
                {p.featured && <span className="ml-2 rounded-full bg-[var(--color-brand-600)]/10 px-2 py-0.5 text-xs font-bold text-[var(--color-brand-600)]">À la une</span>}
              </span>
            </span>
            <RowActions onEdit={() => startEdit(p)} onDelete={() => remove(p.slug, p.title)} />
          </li>
        ))}
        {items.length === 0 && <EmptyRow message="Aucune réalisation. Créez-en une avec le bouton ci-dessus." />}
      </ul>
    </div>
  );
}
