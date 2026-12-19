import { Suspense } from "react";
import type { Metadata } from "next";
import { Archivo, Inter } from "next/font/google";
import "./globals.css";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppFloat } from "@/components/layout/WhatsAppFloat";
import { readContent } from "@/lib/server-content";
import { SITE } from "@/lib/content";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await readContent();
  const siteName = settings.siteName || SITE.name;
  return {
    metadataBase: new URL(SITE.siteUrl),
    title: {
      default: `${siteName} — Construction de bâtiments, routes & génie civil`,
      template: `%s | ${siteName}`,
    },
    description: SITE.description,
    keywords: [
      "construction bâtiments",
      "construction routes",
      "génie civil",
      "entreprise BTP",
      "terrassement",
      siteName,
      "Cotonou",
      "Bénin",
    ],
    authors: [{ name: siteName }],
    openGraph: {
      type: "website",
      locale: "fr_FR",
      url: SITE.siteUrl,
      siteName,
      title: `${siteName} — Construction & Génie Civil`,
      description: SITE.description,
      images: [
        {
          url: "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?q=80&w=1200&auto=format&fit=crop",
          width: 1200,
          height: 630,
          alt: "Chantier de construction Horizon Innovatech",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${siteName} — Construction & Génie Civil`,
      description: SITE.description,
    },
    robots: { index: true, follow: true },
    icons: { icon: "/favicon.svg" },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { settings } = await readContent();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "GeneralContractor",
    name: settings.siteName || SITE.name,
    description: SITE.description,
    url: SITE.siteUrl,
    telephone: settings.phoneDisplay,
    email: settings.email,
    address: {
      "@type": "PostalAddress",
      addressLocality: settings.address?.split(",")[0]?.trim() || "Cotonou",
      addressCountry: "BJ",
    },
    areaServed: "Bénin",
    knowsAbout: ["Construction de bâtiments", "Construction de routes", "Génie civil", "Terrassement"],
  };
  return (
    <html lang="fr" className={`${inter.variable} ${archivo.variable} h-full scroll-smooth antialiased`}>
      <body className="flex min-h-full flex-col bg-[#f7f5f1]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replaceAll("<", "\\u003c") }}
        />
        <a
          href="#contenu"
          className="sr-only z-[60] rounded-lg bg-[var(--color-brand-600)] px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Aller au contenu
        </a>
        <SiteChrome
          footer={
            <Suspense fallback={null}>
              <Footer />
            </Suspense>
          }
          whatsapp={
            <Suspense fallback={null}>
              <WhatsAppFloat />
            </Suspense>
          }
          socialUrls={{
            facebookUrl: settings.facebookUrl,
            linkedinUrl: settings.linkedinUrl,
            tiktokUrl: settings.tiktokUrl,
          }}
        >
          {children}
        </SiteChrome>
      </body>
    </html>
  );
}
