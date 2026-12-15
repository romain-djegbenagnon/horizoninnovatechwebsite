/**
 * Contenu centralisé du site Horizon Innovatech.
 * TODO (Horizon Innovatech) : remplacer les coordonnées, photos et textes
 * marqués par les éléments officiels fournis (logo, photos de réalisations…).
 */

export const SITE = {
  name: "Horizon Innovatech",
  tagline: "Construction & Génie Civil",
  description:
    "Horizon Innovatech construit des bâtiments, des routes et des ouvrages de génie civil durables, avec rigueur technique et exigence qualité.",
  // À remplacer par les coordonnées officielles
  phoneDisplay: "+229 01 00 00 00 00",
  phoneHref: "tel:+2290100000000",
  whatsappNumber: "2290100000000", // format international sans "+"
  whatsappMessage:
    "Bonjour Horizon Innovatech, je souhaite des informations sur vos services.",
  email: "contact@horizoninnovatech.com",
  address: "Cotonou, Bénin",
  addressDetail: "Adresse exacte à confirmer (siège / bureau)",
  // Coordonnées du marqueur Mapbox (centre de Cotonou par défaut).
  // TODO : remplacer par les coordonnées exactes du siège dès disponibilité.
  latitude: 6.3654,
  longitude: 2.4383,
  hours: "Lun – Ven : 08h00 – 18h00 · Sam : 08h00 – 13h00",
  // Réseaux sociaux — à remplacer par les URL officielles des pages
  // (ou modifiables ensuite depuis le tableau de bord, section Paramètres).
  facebookUrl: "#",
  linkedinUrl: "#",
  tiktokUrl: "#",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "https://horizoninnovatech.com",
} as const;

export const NAV_LINKS = [
  { label: "Accueil", href: "/" },
  { label: "À propos", href: "/a-propos" },
  { label: "Services", href: "/services" },
  { label: "Réalisations", href: "/realisations" },
  { label: "Actualités", href: "/actualites" },
  { label: "Contact", href: "/contact" },
] as const;

export type Service = {
  slug: string;
  title: string;
  short: string;
  description: string;
  image: string;
  imageAlt: string;
  points: string[];
};

export const SERVICES: Service[] = [
  {
    slug: "construction-de-batiments",
    title: "Construction de bâtiments",
    short: "Résidentiel, tertiaire, industriel et institutionnel — de la fondation à la finition.",
    description:
      "Nous réalisons des bâtiments neufs clés en main : fondations, structure béton armé, maçonnerie, charpente, enveloppe et finitions. Chaque chantier est piloté avec un planning maîtrisé, un contrôle qualité à chaque étape et le respect des normes de sécurité.",
    image: "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?q=80&w=1600&auto=format&fit=crop",
    imageAlt: "Ouvriers et ingénieurs sur un chantier de construction",
    points: [
      "Bâtiments résidentiels et lotissements",
      "Bureaux, commerces et bâtiments institutionnels",
      "Entrepôts et bâtiments industriels",
      "Rénovation, extension et surélévation",
      "Gros œuvre, second œuvre et finitions",
    ],
  },
  {
    slug: "construction-de-routes",
    title: "Construction de routes",
    short: "Terrassements, chaussées, drainage et revêtements pour des infrastructures durables.",
    description:
      "De la piste rurale à la voirie urbaine, nous construisons des routes conçues pour durer : terrassements, couches de fondation et de base, revêtement bitumineux ou pavé, drainage, ouvrages d'assainissement et signalisation.",
    image: "https://images.unsplash.com/photo-1465447142348-e9952c393450?q=80&w=1600&auto=format&fit=crop",
    imageAlt: "Route traversant un paysage, vue aérienne",
    points: [
      "Routes bitumées et voiries urbaines",
      "Pistes rurales et accès agricoles",
      "Terrassements et plateformes",
      "Drainage, caniveaux et ouvrages d'assainissement",
      "Entretien et réhabilitation de chaussées",
    ],
  },
  {
    slug: "genie-civil",
    title: "Génie civil & ouvrages d'art",
    short: "Ponts, passerelles, réseaux et ouvrages hydrauliques dimensionnés aux règles de l'art.",
    description:
      "Notre pôle génie civil conçoit et réalise les ouvrages qui structurent le territoire : ponts et passerelles, ouvrages hydrauliques, réseaux, terrassements complexes et aménagements urbains, avec des matériaux contrôlés en laboratoire.",
    image: "https://images.unsplash.com/photo-1449034446853-66c86144b0ad?q=80&w=1600&auto=format&fit=crop",
    imageAlt: "Ouvrage d'art moderne traversant un cours d'eau",
    points: [
      "Ponts, passerelles et dalots",
      "Ouvrages hydrauliques et bassins de rétention",
      "Réseaux d'eau potable et d'assainissement",
      "Aménagements urbains et espaces publics",
      "Études techniques et contrôle qualité",
    ],
  },
  {
    slug: "amenagement-et-terrassement",
    title: "Aménagement & terrassement",
    short: "Préparation de plateformes, lotissements et aménagements extérieurs prêts à bâtir.",
    description:
      "Avant le premier coup de pioche, nous préparons le terrain : débroussaillage, terrassements, remblais compactés, viabilisation de lotissements et aménagements paysagers, dans le respect de l'environnement du site.",
    image: "https://images.unsplash.com/photo-1508450859948-4e04fabaa4ea?q=80&w=1600&auto=format&fit=crop",
    imageAlt: "Structure métallique en cours de montage sur un chantier",
    points: [
      "Terrassements généraux et en masse",
      "Viabilisation de parcelles et lotissements",
      "Clôtures, portails et aménagements extérieurs",
      "Parkings et plateformes logistiques",
    ],
  },
];

/** Nombre de services affichés par page sur la page Services. */
export const SERVICES_PER_PAGE = 4;

/** Numéro de page (1-based) d'un service dans la pagination. */
export function getServicePageIndex(slug: string): number {
  const idx = SERVICES.findIndex((s) => s.slug === slug);
  return idx < 0 ? 1 : Math.floor(idx / SERVICES_PER_PAGE) + 1;
}

export type ProjectCategory = "batiments" | "routes" | "genie-civil";

export const CATEGORY_LABELS: Record<ProjectCategory, string> = {
  batiments: "Bâtiments",
  routes: "Routes & voirie",
  "genie-civil": "Génie civil",
};

export type Project = {
  slug: string;
  title: string;
  category: ProjectCategory;
  location: string;
  year: string;
  client: string;
  surface?: string;
  description: string;
  challenge: string;
  result: string;
  image: string;
  imageAlt: string;
  gallery: string[];
  featured?: boolean;
};

/** TODO : remplacer par les photos officielles des réalisations. */
export const PROJECTS: Project[] = [
  {
    slug: "immeuble-bureaux-agora",
    title: "Immeuble de bureaux Agora",
    category: "batiments",
    location: "Cotonou",
    year: "2025",
    client: "Client privé",
    surface: "4 200 m² — R+4",
    description:
      "Construction d'un immeuble de bureaux R+4 en structure béton armé, avec façade vitrée, parkings au sous-sol et aménagements paysagers.",
    challenge:
      "Livrer un bâtiment tertiaire exigeant en pleine saison des pluies, sur une parcelle urbaine contrainte, sans interrompre l'activité du quartier.",
    result:
      "Ouvrage livré avec 6 jours d'avance et une consommation énergétique maîtrisée grâce à l'isolation thermique des façades.",
    image: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1600&auto=format&fit=crop",
    imageAlt: "Façade d'un immeuble de bureaux moderne",
    gallery: [
      "https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=1600&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1449157291145-7efd050a4d0e?q=80&w=1600&auto=format&fit=crop",
    ],
    featured: true,
  },
  {
    slug: "route-urbaine-pavee-akpakpa",
    title: "Voirie urbaine pavée — Akpakpa",
    category: "routes",
    location: "Cotonou",
    year: "2024",
    client: "Collectivité locale",
    surface: "3,8 km de voirie",
    description:
      "Aménagement complet de 3,8 km de voirie urbaine : terrassements, pavage, caniveaux béton, éclairage solaire et trottoirs accessibles.",
    challenge:
      "Réaliser un pavage durable sur un sol hydromorphe, avec un drainage dimensionné pour les épisodes de fortes pluies.",
    result:
      "Voirie livrée en 7 mois, écoulement des eaux pluviales rétabli pour tout le quartier et temps de trajet réduit de moitié pour les riverains.",
    image: "https://images.unsplash.com/photo-1465447142348-e9952c393450?q=80&w=1600&auto=format&fit=crop",
    imageAlt: "Voie aménagée traversant un paysage verdoyant",
    gallery: [
      "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?q=80&w=1600&auto=format&fit=crop",
    ],
    featured: true,
  },
  {
    slug: "groupe-scolaire-les-lauriers",
    title: "Groupe scolaire Les Lauriers",
    category: "batiments",
    location: "Abomey-Calavi",
    year: "2024",
    client: "Enseignement privé",
    surface: "2 800 m² — 18 salles",
    description:
      "Construction d'un groupe scolaire complet : salles de classe, bibliothèque, réfectoire, bloc sanitaire et cour de jeux ombragée.",
    challenge:
      "Tenir un délai impératif de rentrée scolaire tout en garantissant la ventilation naturelle et la sécurité des enfants.",
    result:
      "Livraison deux semaines avant la rentrée, avec des salles lumineuses et ventilées naturellement, appréciées des équipes pédagogiques.",
    image: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=1600&auto=format&fit=crop",
    imageAlt: "Plans et maquette architecturale d'un bâtiment scolaire",
    gallery: [
      "https://images.unsplash.com/photo-1431576901776-e539bd916ba2?q=80&w=1600&auto=format&fit=crop",
    ],
    featured: true,
  },
  {
    slug: "pont-passerelle-semi",
    title: "Pont-dalle sur marigot",
    category: "genie-civil",
    location: "Ouidah",
    year: "2023",
    client: "Maître d'ouvrage public",
    surface: "Portée 24 m",
    description:
      "Ouvrage de franchissement de 24 m : pont-dalle en béton armé, culées, garde-corps métalliques et protection des berges contre l'érosion.",
    challenge:
      "Fonder l'ouvrage dans un sol alluvionnaire instable et travailler en période d'étiage pour limiter l'impact sur le milieu aquatique.",
    result:
      "Pont ouvert à la circulation en 5 mois ; la protection de berge a stabilisé le marigot et sécurisé la traversée des piétons et motocyclistes.",
    image: "https://images.unsplash.com/photo-1449034446853-66c86144b0ad?q=80&w=1600&auto=format&fit=crop",
    imageAlt: "Pont moderne au-dessus d'un cours d'eau",
    gallery: [
      "https://images.unsplash.com/photo-1501594907352-04cda38ebc29?q=80&w=1600&auto=format&fit=crop",
    ],
  },
  {
    slug: "entrepot-logistique-glo-djigbe",
    title: "Plateforme logistique",
    category: "batiments",
    location: "Zone de Glo-Djigbé",
    year: "2025",
    client: "Opérateur logistique",
    surface: "6 500 m²",
    description:
      "Entrepôt industriel de 6 500 m² en charpente métallique : plateforme, quais de chargement, bureau annexe et clôture périphérique.",
    challenge:
      "Respecter des tolérances de planéité très strictes pour les chariots élévateurs et un délai de mise en service incompressible.",
    result:
      "Plateforme livrée dans les délais contractuels, certifiée conforme aux exigences de planéité du client et prête à l'exploitation.",
    image: "https://images.unsplash.com/photo-1508450859948-4e04fabaa4ea?q=80&w=1600&auto=format&fit=crop",
    imageAlt: "Charpente métallique d'un bâtiment industriel en montage",
    gallery: [
      "https://images.unsplash.com/photo-1487958449943-2429e8be8625?q=80&w=1600&auto=format&fit=crop",
    ],
  },
  {
    slug: "rehabilitation-route-departementale",
    title: "Réhabilitation de route départementale",
    category: "routes",
    location: "Atlantique",
    year: "2023",
    client: "Direction des infrastructures",
    surface: "12 km",
    description:
      "Reprofilage et recharge de 12 km de route départementale : terrassements, couche de base graveleuse, revêtement et signalisation horizontale.",
    challenge:
      "Maintenir la circulation alternée pendant les travaux pour ne pas isoler les villages traversés.",
    result:
      "Chaussée remise à niveau sur 12 km, accès aux centres de santé et aux marchés rétabli en toute saison.",
    image: "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?q=80&w=1600&auto=format&fit=crop",
    imageAlt: "Trafic urbain sur une grande avenue",
    gallery: [
      "https://images.unsplash.com/photo-1465447142348-e9952c393450?q=80&w=1600&auto=format&fit=crop",
    ],
    featured: true,
  },
  {
    slug: "reseau-assainissement-fidjrosse",
    title: "Réseau d'assainissement pluvial",
    category: "genie-civil",
    location: "Fidjrossè, Cotonou",
    year: "2024",
    client: "Commune",
    surface: "5,2 km de caniveaux",
    description:
      "Pose de 5,2 km de caniveaux béton et d'ouvrages de traversée pour résorber les inondations récurrentes d'un quartier bas.",
    challenge:
      "Travailler en milieu urbain dense, avec des riverains à chaque mètre, et évacuer les déblais sans bloquer l'accès aux domiciles.",
    result:
      "Premier hivernage sans inondation majeure dans le quartier ; retour d'expérience salué par les élus et les habitants.",
    image: "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?q=80&w=1600&auto=format&fit=crop",
    imageAlt: "Équipe de chantier en tenue de sécurité",
    gallery: [
      "https://images.unsplash.com/photo-1508450859948-4e04fabaa4ea?q=80&w=1600&auto=format&fit=crop",
    ],
  },
];

export type Article = {
  slug: string;
  title: string;
  excerpt: string;
  body: string[];
  date: string; // ISO
  tag: string;
  image: string;
  imageAlt: string;
};

const articleDate = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(
    new Date(iso + "T00:00:00"),
  );
export { articleDate };

/** TODO : remplacer par les actualités officielles de l'entreprise. */
export const ARTICLES: Article[] = [
  {
    slug: "lancement-plateforme-logistique-glo-djigbe",
    title: "Livraison de la plateforme logistique de Glo-Djigbé",
    excerpt:
      "6 500 m² d'entrepôt livrés dans les délais : retour sur un chantier industriel exigeant, mené en charpente métallique.",
    body: [
      "Horizon Innovatech a livré la plateforme logistique de 6 500 m² en zone de Glo-Djigbé. L'ouvrage comprend un entrepôt en charpente métallique, une plateforme béton de haute planéité, des quais de chargement et un bloc bureaux annexe.",
      "Le principal défi : garantir une planéité de dalle compatible avec l'exploitation par chariots élévateurs, tout en respectant un calendrier de mise en service incompressible. Notre équipe a travaillé en phasage continu, avec des contrôles topographiques à chaque coulée.",
      "Nous remercions le client pour sa confiance et nos équipes pour la rigueur déployée. La réception provisoire a été prononcée sans réserve majeure.",
    ],
    date: "2025-11-18",
    tag: "Réalisations",
    image: "https://images.unsplash.com/photo-1508450859948-4e04fabaa4ea?q=80&w=1600&auto=format&fit=crop",
    imageAlt: "Montage de charpente métallique industrielle",
  },
  {
    slug: "securite-sur-les-chantiers",
    title: "Sécurité sur les chantiers : nos engagements au quotidien",
    excerpt:
      "EPI, quart d'heure sécurité, visites HSE : comment nous protégeons nos équipes et les riverains sur chaque chantier.",
    body: [
      "La sécurité n'est pas une option chez Horizon Innovatech : c'est la condition première de tout démarrage de chantier. Chaque collaborateur reçoit ses équipements de protection individuelle et participe aux formations de poste.",
      "Nous organisons un quart d'heure sécurité chaque matin, des visites HSE hebdomadaires et une signalisation complète des zones de chantier pour protéger les riverains, notamment aux abords des écoles et des marchés.",
      "Notre objectif est simple : que chacun rentre chez lui en pleine forme chaque soir. C'est un engagement collectif, porté par nos conducteurs de travaux comme par chaque ouvrier sur le terrain.",
    ],
    date: "2025-10-07",
    tag: "Engagements",
    image: "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?q=80&w=1600&auto=format&fit=crop",
    imageAlt: "Ouvriers en équipements de protection sur un chantier",
  },
  {
    slug: "pavage-voirie-akpakpa-bilan",
    title: "Voirie pavée d'Akpakpa : un an après la livraison",
    excerpt:
      "Écoulement des eaux rétabli, trajets raccourcis : les riverains tirent le bilan de 3,8 km de voirie réaménagée.",
    body: [
      "Un an après sa livraison, la voirie pavée d'Akpakpa a traversé sa première grande saison des pluies sans inondation majeure. Le dimensionnement du drainage et la qualité du compactage ont fait leurs preuves.",
      "Les riverains constatent une baisse nette des temps de trajet et une reprise des activités commerciales le long des axes réaménagés. Les caniveaux béton sont entretenus par la collectivité, avec notre appui technique au besoin.",
      "Ce projet illustre notre conviction : une infrastructure durable est une infrastructure bien conçue, bien exécutée et bien entretenue.",
    ],
    date: "2025-09-02",
    tag: "Projets",
    image: "https://images.unsplash.com/photo-1465447142348-e9952c393450?q=80&w=1600&auto=format&fit=crop",
    imageAlt: "Route aménagée traversant un paysage verdoyant",
  },
  {
    slug: "recrutement-conducteurs-de-travaux",
    title: "Horizon Innovatech renforce ses équipes chantier",
    excerpt:
      "Conducteurs de travaux, topographes et maçons confirmés : rejoignez une entreprise en croissance dans le BTP.",
    body: [
      "Avec plusieurs chantiers en cours dans le Sud du pays, Horizon Innovatech recrute des conducteurs de travaux, un topographe et des maçons confirmés.",
      "Nous cherchons des profils rigoureux, autonomes et attachés à la qualité d'exécution. En retour : des chantiers variés, une formation continue et un environnement de travail exigeant mais bienveillant.",
      "Envoyez votre candidature via la page Contact en précisant le poste visé. Les dossiers sont étudiés sous deux semaines.",
    ],
    date: "2025-08-12",
    tag: "Entreprise",
    image: "https://images.unsplash.com/photo-1521791136064-7986c2920216?q=80&w=1600&auto=format&fit=crop",
    imageAlt: "Poignée de main entre professionnels du bâtiment",
  },
];

export const STATS = [
  { value: "120+", label: "Projets réalisés" },
  { value: "15", label: "Années d'expérience" },
  { value: "98%", label: "Clients satisfaits" },
] as const;

export const PROCESS_STEPS = [
  {
    title: "Étude & devis gratuit",
    text: "Visite du site, relevés et étude de faisabilité. Vous recevez un devis détaillé, transparent et sans engagement.",
  },
  {
    title: "Planification",
    text: "Planning détaillé, approvisionnement des matériaux contrôlés et organisation des équipes chantier.",
  },
  {
    title: "Réalisation",
    text: "Exécution des travaux avec contrôle qualité à chaque étape et reporting régulier pour le client.",
  },
  {
    title: "Réception & suivi",
    text: "Réception des ouvrages, remise des documents et garantie de parfait achèvement.",
  },
] as const;

export type Testimonial = {
  id: string;
  quote: string;
  author: string;
  context: string;
};

/** TODO : remplacer par les témoignages clients officiels. */
export const TESTIMONIALS: Testimonial[] = [
  {
    id: "temoignage-1",
    quote:
      "Horizon Innovatech a livré notre immeuble avec six jours d'avance, avec un suivi de chantier impeccable. C'est simple : nous ne travaillons plus qu'avec eux.",
    author: "Client privé",
    context: "Immeuble de bureaux Agora, Cotonou",
  },
  {
    id: "temoignage-2",
    quote:
      "La voirie pavée a changé le quotidien du quartier : plus d'inondations pendant l'hivernage, et des trajets deux fois plus rapides. Un chantier propre et bien organisé du début à la fin.",
    author: "Collectivité locale",
    context: "Voirie urbaine d'Akpakpa, Cotonou",
  },
  {
    id: "temoignage-3",
    quote:
      "Un devis détaillé, des délais tenus et une communication transparente à chaque étape. La plateforme a été livrée exactement comme prévu, prête à exploiter.",
    author: "Opérateur logistique",
    context: "Plateforme logistique de Glo-Djigbé",
  },
];

export const VALUES = [
  {
    title: "Qualité d'exécution",
    text: "Des matériaux contrôlés, des équipes qualifiées et un contrôle à chaque étape : nos ouvrages sont faits pour durer.",
  },
  {
    title: "Respect des délais",
    text: "Un planning tenu, des points d'avancement réguliers et une transparence totale avec le client.",
  },
  {
    title: "Sécurité d'abord",
    text: "Aucun chantier ne démarre sans plan de sécurité. La protection des équipes et des riverains prime toujours.",
  },
  {
    title: "Transparence",
    text: "Devis détaillés, prix justifiés et communication continue : vous savez exactement où va votre investissement.",
  },
] as const;

/* ------------------------------------------------------------------ */
/* Phase D : FAQ + offres d'emploi (contenu provisoire, voir PLAN.md B) */
/* ------------------------------------------------------------------ */

export type Faq = {
  id: string;
  question: string;
  answer: string;
};

/** TODO (Phase B) : remplacer par les questions/réponses officielles. */
export const DEFAULT_FAQS: Faq[] = [
  {
    id: "reponse-devis",
    question: "Sous quel délai recevrai-je une réponse à ma demande de devis ?",
    answer:
      "Chaque demande envoyée via le formulaire Devis reçoit une référence de suivi immédiate. Un conseiller Horizon Innovatech vous recontacte sous 48 h ouvrées pour étudier votre projet et vous proposer une visite de site si nécessaire.",
  },
  {
    id: "zones-intervention",
    question: "Dans quelles zones intervenez-vous ?",
    answer:
      "Nous intervenons dans tout le Bénin, avec une présence renforcée sur Cotonou et ses environs (Abomey-Calavi, Ouidah, Atlantique, Glo-Djigbé). Pour les projets éloignés, contactez-nous : nous étudions chaque demande au cas par cas.",
  },
  {
    id: "devis-gratuit",
    question: "Le devis est-il gratuit ?",
    answer:
      "Oui, l'étude de votre projet et l'établissement d'un devis détaillé sont gratuits et sans engagement. Le devis précise les prestations, les matériaux et le planning envisagé, en toute transparence.",
  },
];

export type JobOffer = {
  slug: string;
  title: string;
  location: string;
  type: string;
  description: string;
};

/** TODO (Phase B) : remplacer par les offres officielles de l'entreprise. */
export const JOBS: JobOffer[] = [
  {
    slug: "conducteur-de-travaux",
    title: "Conducteur de travaux",
    location: "Cotonou et chantiers au Bénin",
    type: "CDI",
    description:
      "Pilotage de chantiers de bâtiments et de voirie : planification, coordination des équipes et des sous-traitants, suivi qualité et sécurité, relation client.",
  },
  {
    slug: "macon-qualifie",
    title: "Maçon qualifié",
    location: "Cotonou et chantiers au Bénin",
    type: "CDI / chantier",
    description:
      "Réalisation d'ouvrages en béton armé et maçonnerie sur nos chantiers de bâtiments et d'aménagements, dans le respect des plans et des règles de sécurité.",
  },
];
