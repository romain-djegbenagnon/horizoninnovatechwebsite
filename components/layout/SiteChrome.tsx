"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Header } from "./Header";
import { CookieConsent } from "./CookieConsent";
import type { SocialUrls } from "./SocialIcons";

/**
 * Habillage du site public (header, footer, bouton WhatsApp).
 * Masqué sur l'espace d'administration (/admin) pour un tableau de bord épuré.
 *
 * Le footer est un composant serveur (il utilise "use cache") : il est donc
 * reçu en prop depuis le layout serveur plutôt qu'importé ici.
 */
export function SiteChrome({
  children,
  footer,
  whatsapp,
  socialUrls,
}: {
  children: ReactNode;
  footer: ReactNode;
  whatsapp: ReactNode;
  socialUrls?: SocialUrls;
}) {
  const pathname = usePathname();

  if (pathname?.startsWith("/admin")) {
    return <main className="flex-1">{children}</main>;
  }

  return (
    <>
      <Header />
      <main id="contenu" className="flex-1">
        {children}
      </main>
      {footer}
      {whatsapp}
      <CookieConsent socialUrls={socialUrls} />
    </>
  );
}
