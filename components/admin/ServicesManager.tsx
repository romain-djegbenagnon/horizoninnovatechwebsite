"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { Field, Input, Textarea } from "@/components/forms/fields";
import { ImageUploadField } from "./ImageUploadField";
import { SERVICE_SEED, makeId, saveServices, saveTrash, slugify, useServices, useTrash } from "@/lib/admin-store";
import type { Service } from "@/lib/content";

type Draft = {
  title: string;
  short: string;
  description: string;
  image: string;
  imageAlt: string;
  pointsText: string;
};

const EMPTY: Draft = { title: "", short: "", description: "", image: "", imageAlt: "", pointsText: "" };

export function ServicesManager() {
  const items = useServices();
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

  function startEdit(s: Service) {
    setDraft({
      title: s.title,
      short: s.short,
      description: s.description,
      image: s.image,
      imageAlt: s.imageAlt,
      pointsText: s.points.join("\n"),
    });
    setEditingSlug(s.slug);
    setError("");
    setFormOpen(true);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const title = draft.title.trim();
    if (title.length < 3) return setError("Le titre doit contenir au moins 3 caractères.");
    if (!draft.image.trim()) return setError("L'image est requise (importez un fichier ou collez une URL).");

    let slug = editingSlug ?? slugify(title);
    if (!editingSlug) {
      let i = 2;
      const base = slug;
      while (items.some((s) => s.slug === slug)) slug = `${base}-${i++}`;
    }

    const service: Service = {
      slug,
      title,
      short: draft.short.trim(),
      description: draft.description.trim(),
      image: draft.image.trim(),
      imageAlt: draft.imageAlt.trim() || title,
      points: draft.pointsText.split("\n").map((l) => l.trim()).filter(Boolean),
    };

    saveServices(editingSlug ? items.map((s) => (s.slug === editingSlug ? service : s)) : [...items, service]);
    setFormOpen(false);
  }

  function remove(slug: string, title: string) {
    const item = items.find((s) => s.slug === slug);
    if (!item) return;
    if (window.confirm(`Supprimer le service « ${title} » ? Il sera placé dans la corbeille (restauration possible).`)) {
      saveTrash([{ id: makeId(), kind: "services", label: title, slug, deletedAt: new Date().toISOString(), item }, ...trash]);
      saveServices(items.filter((s) => s.slug !== slug));
    }
  }

  function reset() {
    if (window.confirm("Restaurer la liste des services par défaut ? Vos modifications seront perdues.")) {
      saveServices(SERVICE_SEED);
      setFormOpen(false);
    }
  }

  return (
    <div>
      <ManagerHeader
        title="Services"
        count={items.length}
        onNew={startNew}
        onReset={reset}
        newLabel="Nouveau service"
      />

      {formOpen && (
        <form onSubmit={onSubmit} className="mt-6 space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 sm:p-8">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[var(--color-navy-900)]">
              {editingSlug ? "Modifier le service" : "Nouveau service"}
            </h3>
            <button type="button" onClick={() => setFormOpen(false)} aria-label="Fermer le formulaire" className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Titre" htmlFor="svc-title" required>
              <Input id="svc-title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Ex : Construction de bâtiments" required />
            </Field>
            <ImageUploadField
              id="svc-image"
              label="Image"
              required
              hint="Importez une photo depuis votre appareil, ou conservez/collez l'URL d'une image existante."
              value={draft.image}
              onChange={(image) => setDraft({ ...draft, image })}
            />
          </div>
          <Field label="Texte court (carte d'aperçu)" htmlFor="svc-short">
            <Textarea id="svc-short" rows={2} value={draft.short} onChange={(e) => setDraft({ ...draft, short: e.target.value })} />
          </Field>
          <Field label="Description détaillée" htmlFor="svc-desc">
            <Textarea id="svc-desc" rows={4} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Prestations (une par ligne)" htmlFor="svc-points">
              <Textarea id="svc-points" rows={5} value={draft.pointsText} onChange={(e) => setDraft({ ...draft, pointsText: e.target.value })} />
            </Field>
            <Field label="Texte alternatif de l'image" htmlFor="svc-alt">
              <Input id="svc-alt" value={draft.imageAlt} onChange={(e) => setDraft({ ...draft, imageAlt: e.target.value })} />
            </Field>
          </div>
          <FormActions onCancel={() => setFormOpen(false)} />
        </form>
      )}

      <ul className="mt-6 space-y-3">
        {items.map((s) => (
          <li key={s.slug} className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
            <span className="relative hidden h-16 w-24 shrink-0 overflow-hidden rounded-xl sm:block">
              <Image src={s.image} alt="" fill sizes="96px" className="object-cover" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="font-display block truncate font-bold text-[var(--color-navy-900)]">{s.title}</span>
              <span className="mt-0.5 line-clamp-1 block text-sm text-slate-500">{s.short}</span>
              <span className="mt-0.5 block font-mono text-xs text-slate-400">/{s.slug} · {s.points.length} prestation{s.points.length > 1 ? "s" : ""}</span>
            </span>
            <RowActions onEdit={() => startEdit(s)} onDelete={() => remove(s.slug, s.title)} />
          </li>
        ))}
        {items.length === 0 && <EmptyRow message="Aucun service. Créez-en un avec le bouton ci-dessus." />}
      </ul>
    </div>
  );
}

export function ManagerHeader({
  title,
  count,
  onNew,
  onReset,
  newLabel,
}: {
  title: string;
  count: number;
  onNew: () => void;
  onReset: () => void;
  newLabel: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-display text-2xl font-extrabold text-[var(--color-navy-900)]">
        {title} <span className="text-base font-semibold text-slate-400">({count})</span>
      </h2>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onReset} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 transition hover:text-[var(--color-brand-600)] hover:ring-[var(--color-brand-500)]">
          <RotateCcw className="h-4 w-4" aria-hidden /> Réinitialiser
        </button>
        <button type="button" onClick={onNew} className="btn-shine inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-brand-600)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--color-brand-500)]">
          <Plus className="h-4 w-4" aria-hidden /> {newLabel}
        </button>
      </div>
    </div>
  );
}

export function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <span className="flex shrink-0 gap-1.5">
      <button type="button" onClick={onEdit} aria-label="Modifier" className="grid h-10 w-10 place-items-center rounded-lg bg-slate-100 text-slate-600 transition hover:bg-[var(--color-navy-900)] hover:text-white">
        <Pencil className="h-4 w-4" aria-hidden />
      </button>
      <button type="button" onClick={onDelete} aria-label="Supprimer" className="grid h-10 w-10 place-items-center rounded-lg bg-red-50 text-red-600 transition hover:bg-red-600 hover:text-white">
        <Trash2 className="h-4 w-4" aria-hidden />
      </button>
    </span>
  );
}

export function FormActions({ onCancel }: { onCancel: () => void }) {
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      <button type="submit" className="btn-shine rounded-lg bg-[var(--color-brand-600)] px-6 py-3 text-[15px] font-semibold text-white transition hover:bg-[var(--color-brand-500)]">
        Enregistrer
      </button>
      <button type="button" onClick={onCancel} className="rounded-lg bg-white px-6 py-3 text-[15px] font-semibold text-slate-600 ring-1 ring-slate-200 transition hover:ring-slate-300">
        Annuler
      </button>
    </div>
  );
}

export function EmptyRow({ message }: { message: string }) {
  return <li className="rounded-2xl bg-white p-8 text-center text-[15px] text-slate-500 ring-1 ring-slate-200/70">{message}</li>;
}
