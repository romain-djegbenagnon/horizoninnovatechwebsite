"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  HardHat,
  Info,
  LayoutDashboard,
  LogOut,
  Mail,
  MessagesSquare,
  Newspaper,
  Quote,
  Settings as SettingsIcon,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  ADMIN_PASSWORD_KEY,
  ADMIN_USER_KEY,
  subscribeAdminStore,
  useArticles,
  useContactMessages,
  useProjects,
  useQuoteRequests,
  useServices,
  useTestimonials,
  useTrash,
  useUsers,
} from "@/lib/admin-store";
import { Logo } from "@/components/layout/Logo";
import { MenuTwoLinesIcon } from "@/components/layout/MenuTwoLinesIcon";
import { Field, Input } from "@/components/forms/fields";
import { PasswordChecklist } from "@/components/auth/PasswordChecklist";
import { validatePassword } from "@/lib/password-policy";
import { ServicesManager } from "./ServicesManager";
import { ProjectsManager } from "./ProjectsManager";
import { ArticlesManager } from "./ArticlesManager";
import { TestimonialsManager } from "./TestimonialsManager";
import { ContactsManager } from "./ContactsManager";
import { UsersManager } from "./UsersManager";
import { SettingsManager } from "./SettingsManager";
import { FaqManager } from "./FaqManager";
import { TrashManager } from "./TrashManager";

/**
 * Tableau de bord d'administration Horizon Innovatech.
 * Sections : Tableau de bord (aperçu), Services, Réalisations, Actualités,
 * Contact, Utilisateurs, Paramètres, Corbeille.
 *
 * Les données sont persistées côté serveur (data/site-content.json) via
 * l'API /api/admin/content et appliquées immédiatement au site public.
 * Authentification par cookie httpOnly (Phase A, PLAN.md §A2).
 */
const SESSION_KEY = "hi_admin_session";

type SectionId =
  | "apercu"
  | "services"
  | "realisations"
  | "actualites"
  | "temoignages"
  | "faq"
  | "contact"
  | "utilisateurs"
  | "parametres"
  | "corbeille";

const SECTIONS: { id: SectionId; label: string; Icon: typeof LayoutDashboard }[] = [
  { id: "apercu", label: "Tableau de bord", Icon: LayoutDashboard },
  { id: "services", label: "Services", Icon: Briefcase },
  { id: "realisations", label: "Réalisations", Icon: HardHat },
  { id: "actualites", label: "Actualités", Icon: Newspaper },
  { id: "temoignages", label: "Témoignages", Icon: Quote },
  { id: "faq", label: "FAQ", Icon: Info },
  { id: "contact", label: "Contact", Icon: MessagesSquare },
  { id: "utilisateurs", label: "Utilisateurs", Icon: Users },
  { id: "parametres", label: "Paramètres", Icon: SettingsIcon },
  { id: "corbeille", label: "Corbeille", Icon: Trash2 },
];

function getSessionSnapshot(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}
function getServerSessionSnapshot(): boolean {
  return false;
}

export function AdminDashboard() {
  const authed = useSyncExternalStore(subscribeAdminStore, getSessionSnapshot, getServerSessionSnapshot);
  const [section, setSection] = useState<SectionId>("apercu");
  const [menuOpen, setMenuOpen] = useState(false);

  /* Menu mobile/tablette ouvert : bloquer le défilement du fond, fermer
     avec Échap ou au retour en largeur desktop. */
  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 1024) setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen]);

  const quotes = useQuoteRequests();
  const trash = useTrash();
  const newQuotes = useMemo(() => quotes.filter((q) => q.status === "Nouvelle").length, [quotes]);

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(ADMIN_PASSWORD_KEY);
    sessionStorage.removeItem(ADMIN_USER_KEY);
    void fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    }).catch(() => undefined);
    window.dispatchEvent(new Event("hi-admin-change"));
  }

  if (!authed) {
    return <AuthCard />;
  }

  const activeSection = SECTIONS.find((s) => s.id === section) ?? SECTIONS[0];

  return (
    <div className="flex min-h-screen flex-col bg-[#edeae5] lg:flex-row">
      {/* Barre latérale */}
      <aside className="bg-[var(--color-navy-950)] text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[280px] lg:shrink-0 lg:flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 pb-4 pt-5 sm:px-6 sm:pb-5 sm:pt-6 lg:block">
          <Logo />
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-label="Ouvrir le menu"
            className="shrink-0 rounded-lg p-2.5 text-white transition hover:bg-white/10 lg:hidden"
          >
            <MenuTwoLinesIcon open={menuOpen} />
          </button>
        </div>
        <nav
          aria-label="Sections de l'administration"
          className="nice-scroll hidden lg:flex lg:flex-1 lg:flex-col lg:gap-1.5 lg:overflow-visible lg:px-3 lg:py-4"
        >
          {SECTIONS.map(({ id, label, Icon }) => {
            const active = section === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSection(id)}
                aria-current={active ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition sm:gap-3 sm:px-4 sm:py-3 sm:text-[15px] ${
                  active
                    ? "bg-white text-[var(--color-navy-950)] shadow-md"
                    : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden />
                {label}
                {id === "contact" && newQuotes > 0 && (
                  <span className={`ml-auto rounded-full px-2 py-0.5 text-xs font-bold ${active ? "bg-[var(--color-brand-600)] text-white" : "bg-[var(--color-brand-600)] text-white"}`}>
                    {newQuotes}
                  </span>
                )}
                {id === "corbeille" && trash.length > 0 && (
                  <span className={`ml-auto rounded-full px-2 py-0.5 text-xs font-bold ${active ? "bg-[var(--color-navy-950)]/10 text-[var(--color-navy-900)]" : "bg-white/15 text-white"}`}>
                    {trash.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Menu mobile/tablette : fond + panneau qui coulisse depuis la droite */}
      <div
        onClick={() => setMenuOpen(false)}
        aria-hidden={!menuOpen}
        className={`fixed inset-0 z-40 bg-black/60 transition-opacity duration-300 lg:hidden ${
          menuOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        aria-label="Menu de l'administration"
        aria-hidden={!menuOpen}
        className={`mobile-drawer fixed inset-y-0 right-0 z-50 flex w-[85%] max-w-xs flex-col bg-[var(--color-navy-950)] text-white shadow-2xl lg:hidden ${
          menuOpen ? "translate-x-0" : "is-closed translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <Logo />
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="Fermer le menu"
            className="rounded-lg p-2.5 text-white transition hover:bg-white/10"
          >
            <X className="h-6 w-6" aria-hidden />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Sections du tableau de bord">
          <ul className="space-y-1">
            {SECTIONS.map(({ id, label, Icon }) => {
              const active = section === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSection(id);
                      setMenuOpen(false);
                    }}
                    aria-current={active ? "page" : undefined}
                    className={`flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-base font-semibold transition ${
                      active
                        ? "bg-white text-[var(--color-navy-950)] shadow-md"
                        : "text-white/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden />
                    {label}
                    {id === "contact" && newQuotes > 0 && (
                      <span className="ml-auto rounded-full bg-[var(--color-brand-600)] px-2 py-0.5 text-xs font-bold text-white">
                        {newQuotes}
                      </span>
                    )}
                    {id === "corbeille" && trash.length > 0 && (
                      <span
                        className={`ml-auto rounded-full px-2 py-0.5 text-xs font-bold ${
                          active ? "bg-[var(--color-navy-950)]/10 text-[var(--color-navy-900)]" : "bg-white/15 text-white"
                        }`}
                      >
                        {trash.length}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="border-t border-white/10 p-4">
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              logout();
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/15"
          >
            <LogOut className="h-4 w-4" aria-hidden />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Zone principale */}
      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-between gap-3 px-4 pt-5 sm:px-8 sm:pt-6">
          <h1 className="font-display min-w-0 text-xl font-extrabold text-[var(--color-navy-900)] sm:text-2xl lg:text-[28px]">
            {activeSection.label}
          </h1>
          <button
            type="button"
            onClick={logout}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-3 py-2 text-[13px] font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:text-[var(--color-brand-600)] hover:ring-[var(--color-brand-500)] sm:px-4 sm:py-2.5 sm:text-sm"
          >
            <LogOut className="h-4 w-4" aria-hidden />
            Déconnexion
          </button>
        </header>

        <main className="px-4 pb-12 pt-5 sm:px-8 sm:pt-6">
          {section === "apercu" && <Overview onNavigate={setSection} />}
          {section === "services" && <ServicesManager />}
          {section === "realisations" && <ProjectsManager />}
          {section === "actualites" && <ArticlesManager />}
          {section === "temoignages" && <TestimonialsManager />}
          {section === "contact" && <ContactsManager />}
          {section === "utilisateurs" && <UsersManager />}
          {section === "parametres" && <SettingsManager />}
          {section === "faq" && <FaqManager />}
          {section === "corbeille" && <TrashManager />}
        </main>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Aperçu : cartes statistiques défilantes + activité récente          */
/* ------------------------------------------------------------------ */

function relativeTimeFr(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diff) || diff < 0) return "";
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "À l'instant";
  if (minutes < 60) return `Il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `Il y a ${days} jour${days > 1 ? "s" : ""}`;
  const months = Math.floor(days / 30);
  return `Il y a ${months} mois`;
}

type ActivityItem = { id: string; title: string; subtitle: string; at: string };

/* ------------------------------------------------------------------ */
/* Écran d'authentification : connexion / inscription / oubli          */
/* ------------------------------------------------------------------ */

type AuthView = "login" | "register" | "forgot" | "reset";

const AUTH_TITLES: Record<AuthView, { title: string; text: string }> = {
  login: {
    title: "Connexion",
    text: "Veuillez renseigner vos coordonnées corresponds pour vous connecter.",
  },
  register: {
    title: "Créer un compte",
    text: "Créez le compte unique du propriétaire du site (administrateur). Le système n'accepte qu'un seul compte : toute inscription ultérieure sera refusée.",
  },
  forgot: {
    title: "Mot de passe oublié",
    text: "Indiquez l'adresse e-mail de votre compte : un code de réinitialisation vous sera fourni.",
  },
  reset: {
    title: "Réinitialiser le mot de passe",
    text: "Saisissez le code reçu (mode démo) et choisissez un nouveau mot de passe.",
  },
};

function AuthCard() {
  const [view, setView] = useState<AuthView>("login");
  const [identifier, setIdentifier] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [demoToken, setDemoToken] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  async function postAuth(body: Record<string, unknown>) {
    const res = await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      user?: { id: string; email: string; role: string };
      demoResetToken?: string;
      error?: string;
    };
    return { res, json };
  }

  function startSession(userJson: string) {
    sessionStorage.setItem(SESSION_KEY, "1");
    // Identité d'affichage uniquement : le jeton de session est en cookie httpOnly.
    sessionStorage.setItem(ADMIN_USER_KEY, userJson);
    window.dispatchEvent(new Event("hi-admin-change"));
  }

  function switchView(next: AuthView) {
    setView(next);
    setError("");
    setSuccess("");
    // Ne pas conserver un mot de passe saisi dans une autre vue (sécurité + éviter les concaténations)
    setPassword("");
    setConfirm("");
  }

  async function onLogin(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { res, json } = await postAuth({ action: "login", identifier, password });
      if (!res.ok || !json.user) throw new Error(json.error ?? "Connexion impossible.");
      startSession(JSON.stringify(json.user));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connexion impossible.");
    } finally {
      setBusy(false);
    }
  }

  async function onRegister(e: FormEvent) {
    e.preventDefault();
    const pwError = validatePassword(password);
    if (pwError) return setError(pwError);
    if (password !== confirm) return setError("Les mots de passe ne correspondent pas.");
    setBusy(true);
    setError("");
    try {
      const { res, json } = await postAuth({ action: "register", name, email, password });
      if (!res.ok || !json.user) throw new Error(json.error ?? "Inscription impossible.");
      startSession(JSON.stringify(json.user));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Inscription impossible.");
    } finally {
      setBusy(false);
    }
  }

  async function onForgot(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setDemoToken(null);
    try {
      const { res, json } = await postAuth({ action: "forgot", email });
      if (!res.ok) throw new Error(json.error ?? "Demande impossible.");
      if (json.demoResetToken) setResetToken(json.demoResetToken);
      setDemoToken(json.demoResetToken ?? "");
      setSuccess(
        json.demoResetToken
          ? "Code de réinitialisation généré (mode démo, affiché ci-dessous)."
          : "Si un compte existe avec cet e-mail, un code de réinitialisation peut être demandé.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demande impossible.");
    } finally {
      setBusy(false);
    }
  }

  async function onReset(e: FormEvent) {
    e.preventDefault();
    const pwError = validatePassword(password);
    if (pwError) return setError(pwError);
    if (password !== confirm) return setError("Les mots de passe ne correspondent pas.");
    setBusy(true);
    setError("");
    try {
      const { res, json } = await postAuth({ action: "reset", token: resetToken, newPassword: password });
      if (!res.ok) throw new Error(json.error ?? "Réinitialisation impossible.");
      setPassword("");
      setConfirm("");
      setResetToken("");
      setDemoToken(null);
      setView("login");
      setSuccess("Mot de passe réinitialisé : connectez-vous avec votre nouveau mot de passe.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Réinitialisation impossible.");
    } finally {
      setBusy(false);
    }
  }

  const meta = AUTH_TITLES[view];
  const submitLabel =
    view === "login" ? "Se connecter" : view === "register" ? "Créer mon compte" : view === "forgot" ? "Recevoir le code" : "Changer le mot de passe";
  const onSubmit = view === "login" ? onLogin : view === "register" ? onRegister : view === "forgot" ? onForgot : onReset;

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      {/* Colonne de gauche : logo, titre et description */}
      <section className="blueprint-grid relative flex flex-col justify-center overflow-hidden bg-[var(--color-navy-950)] px-5 py-8 text-white sm:px-8 sm:py-10 lg:px-16">
        <div className="mx-auto w-full max-w-lg">
          <Logo />
          <span className="hazard mt-6 h-2.5 w-10 rounded-sm sm:mt-8 lg:mt-10" aria-hidden />
          <h1 className="font-display mt-4 text-[26px] font-extrabold leading-tight sm:mt-6 sm:text-3xl lg:text-4xl">{meta.title}</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-white/70 sm:mt-4 sm:text-base">{meta.text}</p>
        </div>
        <div className="hazard absolute inset-x-0 bottom-0 h-2" aria-hidden />
      </section>

      {/* Colonne de droite : formulaire */}
      <section className="flex items-center justify-center bg-white px-4 py-8 sm:px-8 sm:py-10">
        <div className="w-full max-w-md">
        <form onSubmit={onSubmit} className="space-y-4">
          {view === "login" && (
            <Field label="Identifiant (e-mail ou nom d'utilisateur)" htmlFor="auth-identifier" required>
              <Input id="auth-identifier" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="votre@email.com" autoComplete="username" required />
            </Field>
          )}
          {view === "register" && (
            <>
              <Field label="Nom complet" htmlFor="auth-name" required>
                <Input id="auth-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
              </Field>
              <Field label="Adresse e-mail" htmlFor="auth-email-reg" required>
                <Input id="auth-email-reg" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
              </Field>
            </>
          )}
          {view === "forgot" && (
            <Field label="Adresse e-mail du compte" htmlFor="auth-email-forgot" required>
              <Input id="auth-email-forgot" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </Field>
          )}
          {view === "reset" && (
            <Field label="Code de réinitialisation reçu" htmlFor="auth-reset-token" required>
              <Input id="auth-reset-token" value={resetToken} onChange={(e) => setResetToken(e.target.value)} className="font-mono" required />
            </Field>
          )}
          {(view === "login" || view === "register" || view === "reset") && (
            <>
              <Field label={view === "reset" ? "Nouveau mot de passe" : "Mot de passe"} htmlFor="auth-password" required>
                <Input id="auth-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={view === "login" ? "current-password" : "new-password"} required />
              </Field>
              {view !== "login" && <PasswordChecklist password={password} />}
              {view !== "login" && (
                <Field label="Confirmer le mot de passe" htmlFor="auth-confirm" required>
                  <Input id="auth-confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
                </Field>
              )}
            </>
          )}

          {demoToken && view === "forgot" && (
            <div className="rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200">
              <p className="text-[13px] font-semibold text-slate-600">
                Code de réinitialisation (démo — en production, envoyé par e-mail) :
              </p>
              <p className="mt-1.5 select-all break-all font-mono text-sm font-bold tracking-wide text-[var(--color-navy-900)]">{demoToken}</p>
              <p className="mt-1 text-[13px] text-slate-500">
                En production, ce code arrive par e-mail avec un bouton « Réinitialiser votre mot de passe ».
                Ici en démo, ouvrez le lien équivalent :
              </p>
              <a
                href={`/admin/reinitialiser-mot-de-passe?token=${encodeURIComponent(demoToken)}`}
                className="btn-shine mt-2.5 inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand-600)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--color-brand-500)]"
              >
                Ouvrir le lien de réinitialisation (démo)
              </a>
            </div>
          )}

          {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
          {success && <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">{success}</p>}

          <button
            type="submit"
            disabled={busy}
            className="btn-shine w-full rounded-lg bg-[var(--color-brand-600)] px-6 py-3.5 font-semibold text-white transition hover:bg-[var(--color-brand-500)] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {busy ? "Traitement en cours…" : submitLabel}
          </button>
        </form>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
          {view !== "login" ? (
            <button type="button" onClick={() => switchView("login")} className="font-semibold text-slate-600 transition hover:text-[var(--color-brand-600)]">
              ← Retour à la connexion
            </button>
          ) : (
            <span className="text-slate-500">
              Pas encore de compte ?{" "}
              <button type="button" onClick={() => switchView("register")} className="font-bold text-[var(--color-brand-600)] hover:underline">
                Créer un compte
              </button>
            </span>
          )}
          {view === "login" && (
            <button type="button" onClick={() => switchView("forgot")} className="font-semibold text-slate-600 transition hover:text-[var(--color-brand-600)]">
              Mot de passe oublié ?
            </button>
          )}
        </div>

        <p className="mt-5 flex items-start gap-2 rounded-lg bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>
            Compte unique du propriétaire : aucun compte n&apos;est pré-créé. À votre première visite, créez le
            compte via « Créer un compte » — le système n&apos;en accepte qu&apos;un seul. Mots de passe hachés côté serveur.
          </span>
        </p>
        </div>
      </section>
    </div>
  );
}

function Overview({ onNavigate }: { onNavigate: (s: SectionId) => void }) {
  const services = useServices();
  const projects = useProjects();
  const articles = useArticles();
  const testimonials = useTestimonials();
  const users = useUsers();
  const quotes = useQuoteRequests();
  const messages = useContactMessages();
  const trash = useTrash();
  const statsRef = useRef<HTMLDivElement>(null);

  const newQuotes = quotes.filter((q) => q.status === "Nouvelle").length;

  const cards: { label: string; value: number; target: SectionId; Icon: typeof Briefcase; color: string }[] = [
    { label: "Services", value: services.length, target: "services", Icon: Briefcase, color: "bg-[#e85d0c]" },
    { label: "Réalisations", value: projects.length, target: "realisations", Icon: HardHat, color: "bg-[#2563eb]" },
    { label: "Actualités", value: articles.length, target: "actualites", Icon: Newspaper, color: "bg-[#9333ea]" },
    { label: "Témoignages", value: testimonials.length, target: "temoignages", Icon: Quote, color: "bg-[#0ea5e9]" },
    { label: "Devis reçus", value: quotes.length, target: "contact", Icon: FileText, color: "bg-[#16a34a]" },
    { label: "Messages", value: messages.length, target: "contact", Icon: Mail, color: "bg-[#db2777]" },
    { label: "Utilisateurs", value: users.length, target: "utilisateurs", Icon: Users, color: "bg-[#d97706]" },
    { label: "Corbeille", value: trash.length, target: "corbeille", Icon: Trash2, color: "bg-slate-600" },
  ];

  const activity: ActivityItem[] = [
    ...quotes.map((q) => ({
      id: `q-${q.reference}`,
      title: "Nouvelle demande de devis",
      subtitle: `${q.name} — ${q.projectType}`,
      at: q.createdAt,
    })),
    ...messages.map((m) => ({
      id: `m-${m.reference}`,
      title: "Nouveau message de contact",
      subtitle: `${m.name} — ${m.subject}`,
      at: m.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 12);

  function scrollStats(delta: number) {
    statsRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  }

  return (
    <div>
      <p className="text-[15px] text-slate-600">
        Bienvenue dans l&apos;espace d&apos;administration Horizon Innovatech. Cliquez sur une carte pour gérer la section correspondante.
      </p>

      {/* Cartes statistiques défilantes */}
      <div className="relative mt-6">
        <button
          type="button"
          onClick={() => scrollStats(-300)}
          aria-label="Cartes précédentes"
          className="absolute -left-2 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white text-slate-600 shadow-md ring-1 ring-slate-200 transition hover:text-[var(--color-brand-600)] sm:grid"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </button>
        <div
          ref={statsRef}
          className="nice-scroll flex gap-4 overflow-x-auto scroll-smooth px-1 py-1 [scrollbar-width:none] sm:px-10 [&::-webkit-scrollbar]:hidden"
        >
          {cards.map(({ label, value, target, Icon, color }) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(target)}
              className="flex min-w-[205px] shrink-0 items-center justify-between gap-4 rounded-2xl border-[1.5px] border-slate-800/50 bg-[#f4f1ea] px-5 py-5 text-left transition hover:-translate-y-0.5 hover:border-[var(--color-brand-600)] hover:shadow-md sm:min-w-[225px] sm:px-6"
            >
              <span>
                <span className="block text-sm font-medium text-slate-500">{label}</span>
                <span className="font-display mt-1 block text-4xl font-extrabold text-[var(--color-navy-900)]">{value}</span>
                {label === "Devis reçus" && (
                  <span className="mt-2 inline-block rounded-full bg-[var(--color-brand-600)]/10 px-2.5 py-1 text-xs font-bold text-[var(--color-brand-600)]">
                    {newQuotes} en attente
                  </span>
                )}
              </span>
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-white shadow-sm ${color}`}>
                <Icon className="h-6 w-6" aria-hidden />
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => scrollStats(300)}
          aria-label="Cartes suivantes"
          className="absolute -right-2 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white text-slate-600 shadow-md ring-1 ring-slate-200 transition hover:text-[var(--color-brand-600)] sm:grid"
        >
          <ChevronRight className="h-5 w-5" aria-hidden />
        </button>
      </div>

      {/* Activité récente */}
      <section className="mt-6 rounded-3xl border-[1.5px] border-slate-800/50 bg-[#f4f1ea] p-6 sm:p-7" aria-label="Activité récente">
        <h2 className="font-display flex items-center gap-2.5 text-xl font-extrabold text-[var(--color-navy-900)]">
          <Eye className="h-5 w-5" aria-hidden />
          Activité récente
        </h2>
        {activity.length === 0 ? (
          <p className="mt-5 text-[15px] text-slate-500">
            Aucune activité pour le moment. Les nouvelles demandes de devis et messages apparaîtront ici.
          </p>
        ) : (
          <ul className="nice-scroll mt-5 max-h-[340px] space-y-5 overflow-y-auto pr-3">
            {activity.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-4">
                <span className="min-w-0">
                  <span className="block font-semibold text-[var(--color-navy-900)]">{item.title}</span>
                  <span className="mt-0.5 line-clamp-1 block text-sm text-slate-500">{item.subtitle}</span>
                </span>
                <span className="shrink-0 pt-0.5 text-sm text-slate-400">{relativeTimeFr(item.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="mt-6 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        Les modifications sont enregistrées sur le serveur (<code className="font-mono">data/site-content.json</code>)
        et appliquées immédiatement au site public. Prochaine étape : migrer ce fichier vers PostgreSQL (Prisma)
        avec l&apos;authentification Auth.js — le schéma est déjà préparé dans <code className="font-mono">prisma/schema.prisma</code>.
      </p>
    </div>
  );
}
