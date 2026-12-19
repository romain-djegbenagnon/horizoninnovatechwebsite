import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHero } from "@/components/shared/PageHero";
import { CTASection } from "@/components/shared/CTASection";
import { ProjectsGallery } from "@/components/gallery/ProjectsGallery";
import { readContent } from "@/lib/server-content";

export const metadata: Metadata = {
  title: "Nos réalisations",
  description:
    "Galerie des réalisations Horizon Innovatech : immeubles, écoles, entrepôts, routes, ponts et réseaux de génie civil livrés au Bénin.",
};

async function GallerySection() {
  const db = await readContent();
  return <ProjectsGallery projects={db.projects} />;
}

export default function ProjectsPage() {
  return (
    <>
      <PageHero
        eyebrow="Réalisations"
        title="Nos ouvrages, nos preuves"
        text="Plus de 120 projets livrés : bâtiments résidentiels et tertiaires, voiries, ponts et réseaux. Filtrez par domaine et explorez chaque réalisation en détail."
      />
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Suspense
            fallback={
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="aspect-[4/3] animate-pulse rounded-2xl bg-slate-200" />
                ))}
              </div>
            }
          >
            <GallerySection />
          </Suspense>
        </div>
      </section>
      <CTASection />
    </>
  );
}
