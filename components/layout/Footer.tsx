import Link from "next/link";
import { Phone, Mail, MapPin, Clock, ArrowRight } from "lucide-react";
import { cacheLife } from "next/cache";
import { NAV_LINKS, SITE } from "@/lib/content";
import { NewsletterForm } from "@/components/forms/NewsletterForm";
import { readContent } from "@/lib/server-content";
import { Logo } from "./Logo";
import { getSocialLinks } from "./SocialIcons";

{}/** Année courante mise en cache (exigence Cache Components de Next.js 16). */
async function getCurrentYear() {
  "use cache";
  cacheLife("weeks");
  return new Date().getFullYear();
}

export async function Footer() {
  const year = await getCurrentYear();
  const { settings, services } = await readContent();
  const phoneHref = `tel:+${settings.whatsappNumber}`;
  const socialLinks = getSocialLinks(settings);
  return (
    <footer className="bg-[var(--color-navy-950)] text-white">
      <div className="hazard h-2.5 w-full" aria-hidden />
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
          <div>
            <Logo />
            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-white/70">
              {SITE.description}
            </p>
            <ul className="mt-6 flex items-center gap-3" aria-label="Réseaux sociaux">
              {socialLinks.map(({ label, href, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Horizon Innovatech sur ${label}`}
                    className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15 transition hover:bg-[var(--color-brand-600)]"
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </a>
                </li>
              ))}
            </ul>
            <Link
              href="/devis"
              className="btn-shine mt-6 inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand-600)] px-5 py-3 text-[15px] font-semibold text-white transition hover:bg-[var(--color-brand-500)]"
            >
              Demander un devis
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>

          <nav aria-label="Pied de page — navigation">
            <h3 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-white/90">Navigation</h3>
            <ul className="mt-5 space-y-3 text-[15px]">
              {NAV_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-white/65 transition hover:text-[var(--color-brand-400)]">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Pied de page — services">
            <h3 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-white/90">Nos services</h3>
            <ul className="mt-5 space-y-3 text-[15px]">
              {services.map((s) => (
                <li key={s.slug}>
                  <Link href={`/services/${s.slug}`} className="text-white/65 transition hover:text-[var(--color-brand-400)]">
                    {s.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-white/90">Newsletter</h3>
            <p className="mt-3 text-[15px] text-white/70">
              Nos actualités et nouveaux chantiers, par e-mail. Confirmation requise, désinscription libre.
            </p>
            <NewsletterForm />
            <h3 className="font-display mt-8 text-sm font-bold uppercase tracking-[0.14em] text-white/90">Contact</h3>
            <ul className="mt-5 space-y-4 text-[15px] text-white/70">
              <li className="flex gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-brand-400)]" aria-hidden />
                <span>
                  {settings.address}
                  <span className="block text-sm text-white/50">{settings.addressDetail}</span>
                </span>
              </li>
              <li>
                <a href={phoneHref} className="flex gap-3 transition hover:text-white">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-brand-400)]" aria-hidden />
                  {settings.phoneDisplay}
                </a>
              </li>
              <li>
                <a href={`mailto:${settings.email}`} className="flex gap-3 transition hover:text-white">
                  <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-brand-400)]" aria-hidden />
                  {settings.email}
                </a>
              </li>
              <li className="flex gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-brand-400)]" aria-hidden />
                {settings.hours}
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-white/50 sm:flex-row sm:px-6 lg:px-8">
          <p>© {year} Horizon Innovatech — Tous droits réservés.</p>
          <nav aria-label="Liens légaux et informations" className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/mentions-legales" className="transition hover:text-white">Mentions légales</Link>
            <Link href="/confidentialite" className="transition hover:text-white">Confidentialité</Link>
            <Link href="/faq" className="transition hover:text-white">FAQ</Link>
            <Link href="/carrieres" className="transition hover:text-white">Carrières</Link>
            <Link href="/suivi" className="transition hover:text-white">Suivi de devis</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
