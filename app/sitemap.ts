import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { SITE } from "@/lib/content";
import { readContent } from "@/lib/server-content";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("days");
  const now = new Date();
  const { projects: PROJECTS, articles: ARTICLES } = await readContent();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE.siteUrl, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE.siteUrl}/a-propos`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE.siteUrl}/services`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE.siteUrl}/realisations`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE.siteUrl}/actualites`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE.siteUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE.siteUrl}/devis`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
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

  return [...staticRoutes, ...projectRoutes, ...articleRoutes];
}
