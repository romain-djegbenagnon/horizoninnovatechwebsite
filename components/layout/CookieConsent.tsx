"use client";

import { useEffect, useRef, useState } from "react";
import { Cookie, X } from "lucide-react";
import { getSocialLinks, type SocialUrls } from "./SocialIcons";

/**
 * Bannière de consentement aux cookies, affichée à l'arrivée sur le site
 * tant que le visiteur n'a pas fait de choix.
 *
 * Le choix (« Tout accepter » / « Refuser ») est enregistré dans le cookie
 * `hi_cookie_consent` (180 jours) : la bannière ne réapparaît plus ensuite.
 * En revanche, fermer la bannière par la croix sans choisir n'enregistre
 * rien : elle réapparaît automatiquement 30 secondes plus tard.
 * Apparition et disparition sont animées en douceur (fondu + glissement).
 */
const CONSENT_COOKIE = "hi_cookie_consent";
const CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 180;
const REAPPEAR_DELAY_MS = 30_000;
const EXIT_ANIMATION_MS = 520;

function hasConsentCookie(): boolean {
  return document.cookie
    .split("; ")
    .some((cookie) => cookie.startsWith(`${CONSENT_COOKIE}=`));
}

function setConsentCookie(value: "accepted" | "refused") {
  document.cookie = `${CONSENT_COOKIE}=${value}; path=/; max-age=${CONSENT_MAX_AGE_SECONDS}; SameSite=Lax`;
}

export function CookieConsent({ socialUrls }: { socialUrls?: SocialUrls }) {
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const timeoutsRef = useRef<number[]>([]);

  /* Première apparition, peu après l'arrivée sur le site. */
  useEffect(() => {
    if (hasConsentCookie()) return;
    const id = window.setTimeout(() => setMounted(true), 800);
    timeoutsRef.current.push(id);
    return () => {
      timeoutsRef.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  /* Déclenche l'animation d'entrée une fois la bannière montée dans le DOM. */
  useEffect(() => {
    if (!mounted) return;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setShown(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [mounted]);

  if (!mounted) return null;

  const socialLinks = getSocialLinks(socialUrls);

  function after(ms: number, fn: () => void) {
    const id = window.setTimeout(fn, ms);
    timeoutsRef.current.push(id);
  }

  /* Fermeture sans choix : aucun cookie enregistré, réapparition 30 s plus tard. */
  function closeWithoutChoice() {
    setShown(false);
    after(EXIT_ANIMATION_MS, () => setMounted(false));
    after(REAPPEAR_DELAY_MS, () => setMounted(true));
  }

  /* Choix explicite : cookie enregistré, la bannière ne réapparaît plus. */
  function choose(value: "accepted" | "refused") {
    setConsentCookie(value);
    timeoutsRef.current.forEach((t) => clearTimeout(t));
    timeoutsRef.current = [];
    setShown(false);
    after(EXIT_ANIMATION_MS, () => setMounted(false));
  }

  return (
    <div
      role="dialog"
      aria-label="Consentement aux cookies et abonnement aux réseaux sociaux"
      aria-hidden={!shown}
      className={`fixed bottom-4 left-4 right-4 z-50 transition-all duration-500 ease-out motion-reduce:transition-none sm:right-auto sm:max-w-sm ${
        shown
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-6 opacity-0"
      }`}
    >
      <div className="blueprint-grid rounded-2xl bg-[var(--color-navy-950)] p-5 text-white shadow-2xl ring-1 ring-white/15">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--color-brand-600)]">
            <Cookie className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-bold">Cookies et réseaux sociaux</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-white/70">
              Horizon Innovatech utilise des cookies pour améliorer votre navigation et mesurer la
              fréquentation du site. En acceptant, vous consentez à leur utilisation et acceptez nos
              conditions d&apos;abonnement : suivez-nous sur nos réseaux sociaux pour découvrir nos
              réalisations et actualités.
            </p>
          </div>
          <button
            type="button"
            onClick={closeWithoutChoice}
            aria-label="Fermer sans choisir"
            className="shrink-0 rounded-lg p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <span className="text-sm font-semibold text-white/85">Abonnez-vous à nos réseaux sociaux :</span>
          <ul className="flex items-center gap-2" aria-label="Réseaux sociaux d'Horizon Innovatech">
            {socialLinks.map(({ label, href, Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Horizon Innovatech sur ${label}`}
                  className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15 transition hover:bg-[var(--color-brand-600)]"
                >
                  <Icon className="h-4 w-4" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={() => choose("accepted")}
            className="btn-shine flex-1 rounded-lg bg-[var(--color-brand-600)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--color-brand-500)]"
          >
            Tout accepter
          </button>
          <button
            type="button"
            onClick={() => choose("refused")}
            className="flex-1 rounded-lg bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/15"
          >
            Refuser
          </button>
        </div>
      </div>
    </div>
  );
}
