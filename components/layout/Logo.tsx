import Link from "next/link";

/**
 * Logo Horizon Innovatech (version provisoire SVG).
 * TODO : remplacer par le logo officiel dès sa réception.
 */
export function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-3" aria-label="Horizon Innovatech — Accueil">
      <span className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-[var(--color-brand-600)] shadow-md shadow-orange-950/40">
        <svg viewBox="0 0 44 44" className="h-11 w-11" aria-hidden>
          <path d="M6 32 L22 10 L38 32" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M13 32 L22 18 L31 32" fill="none" stroke="#ffd9bd" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="6" y="35" width="32" height="3.5" rx="1.75" fill="#fff" opacity="0.9" />
        </svg>
      </span>
      <span className="leading-tight">
        <span className="font-display block text-[17px] font-extrabold tracking-wide text-white">
          HORIZON <span className="text-[var(--color-brand-600)]">INNOVATECH</span>
        </span>
      </span>
    </Link>
  );
}
