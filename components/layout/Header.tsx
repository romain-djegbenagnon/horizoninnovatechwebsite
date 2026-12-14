"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X, FileText } from "lucide-react";
import { NAV_LINKS } from "@/lib/content";
import { Logo } from "./Logo";
import { MenuTwoLinesIcon } from "./MenuTwoLinesIcon";

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Menu mobile ouvert : bloquer le défilement du fond, fermer avec Échap
  // ou au retour en largeur desktop.
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 1024) setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  // Fermer le menu mobile à chaque changement de page (pattern React :
  // ajustement d'état pendant le rendu, recommandé par la doc React).
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setOpen(false);
  }

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <>
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled || open
          ? "bg-[var(--color-navy-950)]/97 shadow-lg shadow-black/20 backdrop-blur"
          : "bg-gradient-to-b from-black/55 to-transparent"
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Logo />

        <nav aria-label="Navigation principale" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={`relative rounded-md px-3.5 py-2 text-[15px] font-medium transition-colors ${
                isActive(link.href)
                  ? "text-white after:absolute after:inset-x-3.5 after:-bottom-0.5 after:h-0.5 after:bg-[var(--color-brand-500)]"
                  : "text-white/75 hover:text-white"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/devis"
            className="btn-shine inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand-600)] px-5 py-2.5 text-[15px] font-semibold text-white shadow-md shadow-orange-900/30 transition hover:bg-[var(--color-brand-500)]"
          >
            <FileText className="h-4 w-4" aria-hidden />
            Demander un devis
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
          className="rounded-lg p-2.5 text-white transition hover:bg-white/10 lg:hidden"
        >
          <MenuTwoLinesIcon open={open} />
        </button>
      </div>

    </header>

    {/* Menu mobile : fond assombri + panneau qui coulisse depuis la droite */}
    <div
      onClick={() => setOpen(false)}
      aria-hidden={!open}
      className={`fixed inset-0 z-[55] bg-black/60 transition-opacity duration-300 lg:hidden ${
        open ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
    />
    <aside
      aria-label="Menu mobile"
      aria-hidden={!open}
      className={`mobile-drawer fixed inset-y-0 right-0 z-[60] flex w-[85%] max-w-sm flex-col bg-[var(--color-navy-950)] text-white shadow-2xl lg:hidden ${
        open ? "translate-x-0" : "is-closed translate-x-full"
      }`}
    >
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <Logo />
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Fermer le menu"
          className="rounded-lg p-2.5 text-white transition hover:bg-white/10"
        >
          <X className="h-6 w-6" aria-hidden />
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto px-4 py-4">
        <ul className="space-y-1">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={`block rounded-xl px-4 py-3.5 text-base font-medium transition ${
                  isActive(link.href)
                    ? "bg-white/10 text-white"
                    : "text-white/80 hover:bg-white/5 hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href="/devis"
          onClick={() => setOpen(false)}
          className="btn-shine mt-5 flex items-center justify-center gap-2 rounded-lg bg-[var(--color-brand-600)] px-5 py-3.5 text-base font-semibold text-white"
        >
          <FileText className="h-5 w-5" aria-hidden />
          Demander un devis gratuit
        </Link>
      </nav>
      <p className="border-t border-white/10 px-5 py-4 text-sm text-white/50">
        Horizon Innovatech — Construction &amp; Génie civil
      </p>
    </aside>
    </>
  );
}
