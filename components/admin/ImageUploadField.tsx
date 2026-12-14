"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { Field, Input } from "@/components/forms/fields";
import { ADMIN_PASSWORD_KEY } from "@/lib/admin-store";

const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Champ d'image du tableau de bord : import d'un fichier (envoyé à
 * /api/admin/upload, enregistré sous /uploads/…) avec aperçu, ou collage
 * manuel d'une URL d'image existante (les anciens contenus Unsplash
 * restent modifiables). La valeur stockée est l'URL ou le chemin /uploads/….
 */
export function ImageUploadField({
  id,
  label,
  required = false,
  hint,
  value,
  onChange,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  value: string;
  onChange: (url: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function onFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    if (file.size > MAX_BYTES) {
      setError("Image trop lourde (5 Mo maximum).");
      return;
    }
    setUploading(true);
    try {
      const token = sessionStorage.getItem(ADMIN_PASSWORD_KEY) ?? "";
      const headers: Record<string, string> = { "Content-Type": file.type || "application/octet-stream" };
      if (token.includes(".")) headers.Authorization = `Bearer ${token}`;
      else headers["x-admin-password"] = token;
      const res = await fetch("/api/admin/upload", { method: "POST", headers, body: file });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; url?: string; error?: string };
      if (!res.ok || !json.ok || !json.url) throw new Error(json.error ?? "Import de l'image impossible.");
      onChange(json.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import de l'image impossible.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <Field label={label} htmlFor={id} required={required} hint={hint}>
      <div className="space-y-3">
        {value && (
          <div className="flex items-center gap-3">
            {/* Aperçu en <img> simple : accepte aussi bien /uploads/… que les URL externes existantes. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt=""
              className="h-20 w-32 shrink-0 rounded-xl object-cover ring-1 ring-slate-200"
            />
            <button
              type="button"
              onClick={() => onChange("")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-600 hover:text-white"
            >
              <Trash2 className="h-4 w-4" aria-hidden /> Retirer
            </button>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-navy-900)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--color-brand-600)] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <ImagePlus className="h-4 w-4" aria-hidden />
            )}
            {uploading ? "Envoi en cours…" : "Importer une image"}
          </button>
          <span className="text-[13px] text-slate-500">JPG, PNG, WebP, GIF ou AVIF — 5 Mo maximum.</span>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          className="hidden"
          onChange={onFileSelected}
        />
        <Input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Ou collez l'URL d'une image (https://…)"
        />
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
      </div>
    </Field>
  );
}
