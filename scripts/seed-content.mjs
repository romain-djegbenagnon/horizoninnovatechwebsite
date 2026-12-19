// Génère data/site-content.json à partir des valeurs par défaut de lib/content.ts.
// Usage : node scripts/seed-content.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { ARTICLES, PROJECTS, SERVICES, SITE, TESTIMONIALS } from "../lib/content.ts";

const db = {
  services: SERVICES,
  projects: PROJECTS,
  articles: ARTICLES,
  testimonials: TESTIMONIALS,
  // Aucun compte par défaut : seul le compte du propriétaire, créé à la
  // première inscription via /admin, sera présent dans la base.
  users: [],
  trash: [],
  settings: {
    siteName: SITE.name,
    tagline: SITE.tagline,
    phoneDisplay: SITE.phoneDisplay,
    whatsappNumber: SITE.whatsappNumber,
    email: SITE.email,
    address: SITE.address,
    addressDetail: SITE.addressDetail,
    hours: SITE.hours,
    latitude: SITE.latitude,
    longitude: SITE.longitude,
    facebookUrl: SITE.facebookUrl,
    linkedinUrl: SITE.linkedinUrl,
    tiktokUrl: SITE.tiktokUrl,
  },
};

mkdirSync("data", { recursive: true });
writeFileSync("data/site-content.json", JSON.stringify(db, null, 2) + "\n", "utf8");
console.log("data/site-content.json généré :", db.services.length, "services,", db.projects.length, "projets,", db.articles.length, "articles.");
