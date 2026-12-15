import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { SITE } from "@/lib/content";
import { readContent } from "@/lib/server-content";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("days");
  const now = new Date();
  const { projects: PROJECTS, articles: ARTICLES, services: SERVICES_DB } = await readContent();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE.siteUrl, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE.siteUrl}/a-propos`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE.siteUrl}/services`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE.siteUrl}/realisations`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE.siteUrl}/actualites`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE.siteUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE.siteUrl}/devis`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE.siteUrl}/suivi`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE.siteUrl}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE.siteUrl}/carrieres`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE.siteUrl}/mentions-legales`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE.siteUrl}/confidentialite`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const projectRoutes: MetadataRoute.Sitemap = PROJECTS.map((p) => ({
    url: `${SITE.siteUrl}/realisations/${p.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const articleRoutes: MetadataRoute.Sitemap = ARTICLES.map((a) => ({
    url: `${SITE.siteUrl}/actualites/${a.slug}`,
    lastModified: new Date(a.date + "T00:00:00"),
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  const serviceRoutes: MetadataRoute.Sitemap = SERVICES_DB.map((s) => ({
    url: `${SITE.siteUrl}/services/${s.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...projectRoutes, ...articleRoutes, ...serviceRoutes];
}
