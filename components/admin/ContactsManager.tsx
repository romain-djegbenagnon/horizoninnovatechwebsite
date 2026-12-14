"use client";

import { useState } from "react";
import { Download, Inbox } from "lucide-react";
import type { QuoteRequest } from "@/lib/requests";
import { setQuoteStatus, useContactMessages, useQuoteRequests } from "@/lib/admin-store";

type Status = QuoteRequest["status"];

function fmtDate(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/** Gestion des demandes de devis et des messages de contact reçus via les formulaires publics. */
export function ContactsManager() {
  const quotes = useQuoteRequests();
  const messages = useContactMessages();
  const [tab, setTab] = useState<"devis" | "messages">("devis");

  function updateQuoteStatus(reference: string, status: Status) {
    setQuoteStatus(reference, status);
  }

  function exportCsv() {
    const rows = [
      ["Référence", "Date", "Nom", "Téléphone", "E-mail", "Type de projet", "Lieu", "Budget", "Délai", "Statut", "Description"],
      ...quotes.map((q) => [
        q.reference, q.createdAt, q.name, q.phone, q.email ?? "", q.projectType,
        q.location, q.budget ?? "", q.deadline ?? "", q.status,
        q.description.replace(/"/g, '""'),
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(";")).join("\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "demandes-devis-horizon-innovatech.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-extrabold text-[var(--color-navy-900)]">
          Contact <span className="text-base font-semibold text-slate-400">({quotes.length + messages.length} demande{messages.length + quotes.length > 1 ? "s" : ""})</span>
        </h2>
        {tab === "devis" && quotes.length > 0 && (
          <button
            type="button"
            onClick={exportCsv}
            className="btn-shine inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand-600)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--color-brand-500)]"
          >
            <Download className="h-4 w-4" aria-hidden /> Exporter les devis (CSV)
          </button>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Choisir la liste">
        {(["devis", "messages"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${
              tab === t
                ? "bg-[var(--color-navy-900)] text-white shadow-md"
                : "bg-white text-[var(--color-navy-900)] ring-1 ring-slate-200 hover:ring-[var(--color-brand-500)]"
            }`}
          >
            {t === "devis" ? `Demandes de devis (${quotes.length})` : `Messages (${messages.length})`}
          </button>
        ))}
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
        {tab === "devis" ? (
          quotes.length === 0 ? (
            <EmptyState text="Aucune demande de devis pour le moment. Les demandes envoyées depuis le formulaire « Devis » apparaîtront ici." />
          ) : (
            <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[820px] text-left text-[15px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[13px] uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-3.5 font-semibold">Référence</th>
                    <th className="px-5 py-3.5 font-semibold">Client</th>
                    <th className="px-5 py-3.5 font-semibold">Projet</th>
                    <th className="px-5 py-3.5 font-semibold">Lieu</th>
                    <th className="px-5 py-3.5 font-semibold">Reçue le</th>
                    <th className="px-5 py-3.5 font-semibold">Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {quotes.map((q) => (
                    <tr key={q.reference} className="border-b border-slate-100 align-top last:border-0 hover:bg-slate-50/70">
                      <td className="px-5 py-4 font-mono text-sm font-bold text-[var(--color-navy-900)]">{q.reference}</td>
                      <td className="px-5 py-4">
                        <span className="block font-semibold text-[var(--color-navy-900)]">{q.name}</span>
                        <span className="block text-sm text-slate-500">{q.phone}</span>
                        {q.email && <span className="block text-sm text-slate-500">{q.email}</span>}
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {q.projectType}
                        <span className="mt-1 line-clamp-2 block text-sm text-slate-500">{q.description}</span>
                        {q.budget && <span className="mt-0.5 block text-sm text-slate-400">Budget : {q.budget}</span>}
                      </td>
                      <td className="px-5 py-4 text-slate-700">{q.location}</td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-600">{fmtDate(q.createdAt)}</td>
                      <td className="px-5 py-4">
                        <select
                          aria-label={`Statut de ${q.reference}`}
                          value={q.status}
                          onChange={(e) => updateQuoteStatus(q.reference, e.target.value as Status)}
                          className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm font-medium outline-none focus:border-[var(--color-brand-500)]"
                        >
                          <option>Nouvelle</option>
                          <option>En cours</option>
                          <option>Traitée</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Cartes empilées sous lg (tablette et mobile) */}
            <div className="divide-y divide-slate-100 lg:hidden">
              {quotes.map((q) => (
                <article key={q.reference} className="space-y-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-[var(--color-navy-900)]">{q.reference}</span>
                    <span className="text-sm text-slate-400">{fmtDate(q.createdAt)}</span>
                  </div>
                  <div>
                    <p className="font-semibold text-[var(--color-navy-900)]">{q.name}</p>
                    <p className="text-sm text-slate-500">
                      {q.phone}
                      {q.email ? ` · ${q.email}` : ""}
                    </p>
                  </div>
                  <div>
                    <p className="text-[15px] font-medium text-slate-800">{q.projectType}</p>
                    <p className="mt-1 line-clamp-3 text-sm text-slate-500">{q.description}</p>
                    <p className="mt-1 text-sm text-slate-400">
                      {q.location}
                      {q.budget ? ` · Budget : ${q.budget}` : ""}
                      {q.deadline ? ` · Délai : ${q.deadline}` : ""}
                    </p>
                  </div>
                  <select
                    aria-label={`Statut de ${q.reference}`}
                    value={q.status}
                    onChange={(e) => updateQuoteStatus(q.reference, e.target.value as Status)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2.5 text-sm font-medium outline-none focus:border-[var(--color-brand-500)]"
                  >
                    <option>Nouvelle</option>
                    <option>En cours</option>
                    <option>Traitée</option>
                  </select>
                </article>
              ))}
            </div>
            </>
          )
        ) : messages.length === 0 ? (
          <EmptyState text="Aucun message pour le moment. Les messages envoyés depuis la page Contact apparaîtront ici." />
        ) : (
          <div className="divide-y divide-slate-100">
            {messages.map((m) => (
              <div key={m.reference} className="p-6">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-sm font-bold text-[var(--color-navy-900)]">{m.reference}</span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{m.subject}</span>
                  <span className="text-sm text-slate-400">{fmtDate(m.createdAt)}</span>
                </div>
                <p className="mt-3 font-semibold text-[var(--color-navy-900)]">
                  {m.name} <span className="font-normal text-slate-500">· {m.phone}{m.email ? ` · ${m.email}` : ""}</span>
                </p>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{m.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="p-10 text-center">
      <Inbox className="mx-auto h-10 w-10 text-slate-300" aria-hidden />
      <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-slate-500">{text}</p>
    </div>
  );
}
