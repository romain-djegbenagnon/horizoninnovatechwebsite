import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, ChevronRight } from "lucide-react";
import { readContent } from "@/lib/server-content";
import { SITE } from "@/lib/content";

export async function generateStaticParams() {
  const { services } = await readContent();
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { services } = await readContent();
  const service = services.find((s) => s.slug === slug);
  if (!service) return {};
  return {
    title: service.title,
    description: service.description,
    openGraph: {
      title: `${service.title} | ${SITE.name}`,
      description: service.description,
      images: [{ url: service.image, width: 1600, height: 1000, alt: service.imageAlt }],
    },
  };
}

export default async function ServicePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { services } = await readContent();
  const service = services.find((s) => s.slug === slug);
  if (!service) notFound();

  const others = services.filter((s) => s.slug !== slug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Accueil", item: `${SITE.siteUrl}/` },
          { "@type": "ListItem", position: 2, name: "Services", item: `${SITE.siteUrl}/services` },
          { "@type": "ListItem", position: 3, name: service.title },
        ],
      },
      {
        "@type": "Service",
        name: service.title,
        description: service.description,
        provider: { "@type": "GeneralContractor", name: SITE.name, url: SITE.siteUrl },
        areaServed: "Bénin",
      },
    ],
  };

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replaceAll("<", "\\u003c") }}
      />

      <div className="bg-[var(--color-navy-950)] text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <nav aria-label="Fil d'Ariane" className="flex flex-wrap items-center gap-1.5 text-sm text-white/60">
            <Link href="/" className="transition hover:text-white">Accueil</Link>
            <ChevronRight className="h-4 w-4" aria-hidden />
            <Link href="/services" className="transition hover:text-white">Services</Link>
            <ChevronRight className="h-4 w-4" aria-hidden />
            <span aria-current="page" className="text-white">{service.title}</span>
          </nav>
          <h1 className="font-display mt-5 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">
            {service.title}
          </h1>
          <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-white/70">{service.short}</p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="relative overflow-hidden rounded-3xl shadow-xl">
            <Image
              src={service.image}
              alt={service.imageAlt}
              width={1400}
              height={1000}
              className="aspect-[7/5] w-full object-cover"
              priority
            />
          </div>
          <div>
            <h2 className="font-display text-2xl font-extrabold text-[var(--color-navy-900)]">
              Notre savoir-faire
            </h2>
            <p className="mt-4 text-[16px] leading-relaxed text-slate-600">{service.description}</p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {service.points.map((p) => (
                <li key={p} className="flex items-start gap-2.5 text-[15px] font-medium text-[var(--color-navy-900)]">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-brand-600)]" aria-hidden />
                  {p}
                </li>
              ))}
            </ul>
            <Link
              href="/devis"
              className="btn-shine mt-8 inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand-600)] px-6 py-3.5 text-[15px] font-semibold text-white shadow-md transition hover:bg-[var(--color-brand-500)]"
            >
              Demander un devis pour ce service
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>

        {others.length > 0 && (
          <section aria-label="Autres services" className="mt-20">
            <h2 className="font-display text-2xl font-extrabold text-[var(--color-navy-900)]">
              Nos autres services
            </h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((s) => (
                <Link
                  key={s.slug}
                  href={`/services/${s.slug}`}
                  className="group rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 transition hover:ring-[var(--color-brand-500)]"
                >
                  <span className="font-display text-lg font-bold text-[var(--color-navy-900)] group-hover:text-[var(--color-brand-600)]">
                    {s.title}
                  </span>
                  <span className="mt-2 line-clamp-2 block text-sm leading-relaxed text-slate-600">{s.short}</span>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-brand-600)]">
                    Découvrir <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
