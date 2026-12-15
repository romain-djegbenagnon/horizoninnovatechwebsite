"use client";

import { useState } from "react";
import { Download, Inbox } from "lucide-react";
import type { QuoteRequest } from "@/lib/requests";
import {
  setQuoteStatus,
  useCandidatures,
  useContactMessages,
  reloadAdminDB,
  useNewsletterSubscribers,
  useQuoteRequests,
} from "@/lib/admin-store";
import { downloadCsv, toCsv } from "@/lib/csv";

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
  const candidatures = useCandidatures();
  const newsletter = useNewsletterSubscribers();
  const [tab, setTab] = useState<"devis" | "messages" | "candidatures" | "newsletter">("devis");
  const [rgpdEmail, setRgpdEmail] = useState("");
  const [rgpdMessage, setRgpdMessage] = useState("");

  function updateQuoteStatus(reference: string, status: Status) {
    setQuoteStatus(reference, status);
  }

  // Droits des personnes (Phase E) : export JSON ou suppression définitive
  // de toutes les données d'un client identifié par son e-mail (admins uniquement).
  async function rgpdPost(action: "exportClientData" | "deleteClientData") {
    const email = rgpdEmail.trim();
    if (!email) {
      setRgpdMessage("Indiquez l'adresse e-mail du client.");
      return;
    }
    if (
      action === "deleteClientData" &&
      !window.confirm(`Supprimer définitivement toutes les données associées à ${email} (devis, messages, candidatures, newsletter) ? Cette action est irréversible.`)
    ) {
      return;
    }
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, email }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: unknown;
        counts?: Record<string, number>;
      };
      if (!res.ok || !json.ok) throw new Error(json.error ?? "Opération impossible.");
      if (action === "exportClientData") {
        const url = URL.createObjectURL(
          new Blob([JSON.stringify(json.data, null, 2)], { type: "application/json" }),
        );
        const a = document.createElement("a");
        a.href = url;
        a.download = `donnees-client-${email}.json`;
        a.click();
        URL.revokeObjectURL(url);
        setRgpdMessage("Export des données téléchargé.");
      } else {
        const c = json.counts ?? {};
        setRgpdMessage(
          `Données supprimées : ${c.quotes ?? 0} devis, ${c.messages ?? 0} messages, ${c.candidatures ?? 0} candidatures, ${c.newsletter ?? 0} abonnement(s) newsletter.`,
        );
        reloadAdminDB();
      }
    } catch (err) {
      setRgpdMessage(err instanceof Error ? err.message : "Opération impossible.");
    }
  }

  // Exports CSV (Phase D) via lib/csv.ts : échappement + anti-injection de formules.
  function exportQuotesCsv() {
    downloadCsv(
      "demandes-devis-horizon-innovatech.csv",
      toCsv(
        ["Référence", "Date", "Nom", "Téléphone", "E-mail", "Type de projet", "Lieu", "Budget", "Délai", "Statut", "Description", "Pièces jointes"],
        quotes.map((q) => [
          q.reference, q.createdAt, q.name, q.phone, q.email ?? "", q.projectType,
          q.location, q.budget ?? "", q.deadline ?? "", q.status, q.description,
          (q.attachments ?? []).join(" "),
        ]),
      ),
    );
  }

  function exportMessagesCsv() {
    downloadCsv(
      "messages-contact-horizon-innovatech.csv",
      toCsv(
        ["Référence", "Date", "Nom", "Téléphone", "E-mail", "Objet", "Message"],
        messages.map((m) => [m.reference, m.createdAt, m.name, m.phone, m.email ?? "", m.subject, m.message]),
      ),
    );
  }

  function exportCandidaturesCsv() {
    downloadCsv(
      "candidatures-horizon-innovatech.csv",
      toCsv(
        ["Référence", "Date", "Nom", "Téléphone", "E-mail", "Offre", "Statut", "Message", "CV"],
        candidatures.map((c) => [
          c.reference, c.createdAt, c.name, c.phone, c.email ?? "", c.jobTitle, c.status, c.message, c.cvUrl ?? "",
        ]),
      ),
    );
  }

  function exportNewsletterCsv() {
    downloadCsv(
      "newsletter-horizon-innovatech.csv",
      toCsv(
        ["E-mail", "Statut", "Inscrit le", "Confirmé le"],
        newsletter.map((n) => [n.email, n.status, n.createdAt, n.confirmedAt ?? ""]),
      ),
    );
  }

  function exportActiveCsv() {
    if (tab === "devis") exportQuotesCsv();
    else if (tab === "messages") exportMessagesCsv();
    else if (tab === "candidatures") exportCandidaturesCsv();
    else exportNewsletterCsv();
  }

  const currentCount =
    tab === "devis"
      ? quotes.length
      : tab === "messages"
        ? messages.length
        : tab === "candidatures"
          ? candidatures.length
          : newsletter.length;
  const tabLabel =
    tab === "devis" ? "les devis" : tab === "messages" ? "les messages" : tab === "candidatures" ? "les candidatures" : "la newsletter";

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-extrabold text-[var(--color-navy-900)]">
          Contact <span className="text-base font-semibold text-slate-400">({quotes.length + messages.length + candidatures.length} demande{quotes.length + messages.length + candidatures.length > 1 ? "s" : ""})</span>
        </h2>
        {currentCount > 0 && (
          <button
            type="button"
            onClick={exportActiveCsv}
            className="btn-shine inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand-600)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--color-brand-500)]"
          >
            <Download className="h-4 w-4" aria-hidden /> Exporter {tabLabel} (CSV)
          </button>
        )}
      </div>

      <div className="mt-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70">
        <h3 className="font-display text-[15px] font-bold text-[var(--color-navy-900)]">
          Droits des personnes (RGPD)
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          Sur demande d’un client : exportez ou supprimez l’ensemble de ses données (devis,
          messages, candidatures, newsletter). Réservé aux administrateurs.
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="rgpd-email" className="mb-1 block text-xs font-semibold text-slate-600">
              E-mail du client
            </label>
            <input
              id="rgpd-email"
              type="email"
              value={rgpdEmail}
              onChange={(e) => setRgpdEmail(e.target.value)}
              placeholder="client@exemple.com"
              className="w-[260px] rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[var(--color-brand-500)]"
            />
          </div>
          <button
            type="button"
            onClick={() => rgpdPost("exportClientData")}
            className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[var(--color-navy-900)] ring-1 ring-slate-300 transition hover:ring-[var(--color-brand-500)]"
          >
            Exporter (JSON)
          </button>
          <button
            type="button"
            onClick={() => rgpdPost("deleteClientData")}
            className="rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 ring-1 ring-red-200 transition hover:bg-red-100"
          >
            Supprimer les données
          </button>
        </div>
        {rgpdMessage && (
          <p role="status" className="mt-3 text-sm text-slate-600">{rgpdMessage}</p>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Choisir la liste">
        {(["devis", "messages", "candidatures", "newsletter"] as const).map((t) => (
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
            {{
              devis: `Demandes de devis (${quotes.length})`,
              messages: `Messages (${messages.length})`,
              candidatures: `Candidatures (${candidatures.length})`,
              newsletter: `Newsletter (${newsletter.length})`,
            }[t]}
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
                        {!!q.attachments?.length && (
                          <span className="mt-1 block text-sm">
                            <span className="text-slate-400">Pièces jointes : </span>
                            {(q.attachments ?? []).map((a, i) => (
                              <a key={a} href={a} target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--color-brand-600)] hover:underline">
                                {i + 1}{i < (q.attachments?.length ?? 0) - 1 ? ", " : ""}
                              </a>
                            ))}
                          </span>
                        )}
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
                    {!!q.attachments?.length && (
                      <p className="mt-1 text-sm">
                        <span className="text-slate-400">Pièces jointes : </span>
                        {(q.attachments ?? []).map((a, i) => (
                          <a key={a} href={a} target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--color-brand-600)] hover:underline">
                            {i + 1}{i < (q.attachments?.length ?? 0) - 1 ? ", " : ""}
                          </a>
                        ))}
                      </p>
                    )}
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
        ) : tab === "messages" ? (
          messages.length === 0 ? (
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
          )
        ) : tab === "candidatures" ? (
          candidatures.length === 0 ? (
            <EmptyState text="Aucune candidature pour le moment. Les candidatures envoyées depuis la page Carrières apparaîtront ici." />
          ) : (
            <div className="divide-y divide-slate-100">
              {candidatures.map((c) => (
                <div key={c.reference} className="p-6">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-sm font-bold text-[var(--color-navy-900)]">{c.reference}</span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{c.jobTitle}</span>
                    <span className="text-sm text-slate-400">{fmtDate(c.createdAt)}</span>
                  </div>
                  <p className="mt-3 font-semibold text-[var(--color-navy-900)]">
                    {c.name} <span className="font-normal text-slate-500">· {c.phone}{c.email ? ` · ${c.email}` : ""}</span>
                  </p>
                  <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{c.message}</p>
                  {c.cvUrl && (
                    <p className="mt-2 text-sm">
                      <a href={c.cvUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--color-brand-600)] hover:underline">
                        Voir le CV joint
                      </a>
                    </p>
                  )}
                </div>
              ))}
            </div>
          )
        ) : newsletter.length === 0 ? (
          <EmptyState text="Aucun abonné newsletter pour le moment. (Liste visible par les administrateurs uniquement.)" />
        ) : (
          <div className="divide-y divide-slate-100">
            {newsletter.map((n) => (
              <div key={n.email} className="flex flex-wrap items-center gap-3 p-6">
                <span className="font-medium text-[var(--color-navy-900)]">{n.email}</span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  {{
                    pending: "En attente de confirmation",
                    confirmed: "Confirmé",
                    unsubscribed: "Désinscrit",
                  }[n.status]}
                </span>
                <span className="text-sm text-slate-400">
                  Inscrit le {fmtDate(n.createdAt)}
                  {n.confirmedAt ? ` · Confirmé le ${fmtDate(n.confirmedAt)}` : ""}
                </span>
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
