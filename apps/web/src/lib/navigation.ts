import {
  aPermission,
  type Langue,
  type Permission,
  type Role,
  type Traduire,
  creerTraduire,
} from "@missionpilot/shared";
import type { NomIcone } from "../components/ui/Icone";

/**
 * Table unique de la navigation. Une entrée `disponible: false` est affichée désactivée
 * (aria-disabled) au lieu de pointer vers une page absente : passer `disponible` à `true`
 * quand l'écran existe.
 */
/** Sous-page d'une rubrique, affichée en onglets en tête de la rubrique. */
export interface SousPage {
  id: string;
  libelle: string;
  /** Version anglaise du libellé (le français reste la clé du catalogue es / ar). */
  libelleEn?: string;
  href: string;
  /** Une permission, ou une liste dont l'une suffit. */
  permission: Permission | readonly Permission[];
}

export interface EntreeNavigation {
  id: string;
  libelle: string;
  /** Versions anglaises (le français reste la clé du catalogue es / ar, ADR-015). */
  libelleEn?: string;
  /** Libellé de la barre basse du téléphone, si `libelle` est trop long. */
  libelleCourt?: string;
  libelleCourtEn?: string;
  href: string;
  /**
   * `null` : visible de tout utilisateur connecté ; une liste : visible avec l'une de ces
   * permissions (rubrique dont les sous-pages relèvent de droits différents).
   */
  permission: Permission | readonly Permission[] | null;
  disponible: boolean;
  icone: NomIcone;
  /** Ce que l'écran permettra de faire, affiché sur le tableau de bord. */
  description: string;
  descriptionEn?: string;
  sousPages?: readonly SousPage[];
}

export const NAVIGATION: readonly EntreeNavigation[] = [
  {
    id: "tableau-de-bord",
    libelle: "Tableau de bord",
    libelleEn: "Dashboard",
    libelleCourt: "Accueil",
    libelleCourtEn: "Home",
    href: "/",
    permission: null,
    disponible: true,
    icone: "accueil",
    description: "Vue d'ensemble et accès à vos modules.",
    descriptionEn: "Overview and access to your modules.",
  },
  {
    id: "mon-planning",
    libelle: "Mon planning",
    libelleEn: "My schedule",
    libelleCourt: "Planning",
    libelleCourtEn: "Schedule",
    href: "/planning",
    permission: "temps.saisir",
    disponible: true,
    icone: "calendrier",
    description: "Vos tâches, jours alloués, absences et jours fériés de la semaine ; vos congés.",
    descriptionEn:
      "Your tasks, allocated days, absences and public holidays for the week; your leave.",
    sousPages: [
      {
        id: "semaine",
        libelle: "Ma semaine",
        libelleEn: "My week",
        href: "/planning",
        permission: "temps.saisir",
      },
      {
        id: "conges",
        libelle: "Mes congés",
        libelleEn: "My leave",
        href: "/planning/conges",
        permission: "conges.demander",
      },
      {
        id: "conges-validation",
        libelle: "Congés à valider",
        libelleEn: "Leave to approve",
        href: "/planning/conges/validation",
        permission: "conges.valider",
      },
    ],
  },
  {
    id: "feuille-de-temps",
    libelle: "Feuille de temps",
    libelleEn: "Timesheet",
    libelleCourt: "Temps",
    libelleCourtEn: "Time",
    href: "/temps",
    permission: "temps.saisir",
    disponible: true,
    icone: "horloge",
    description:
      "Saisie hebdomadaire par tâche, reste à faire, débours et notes de frais, validation et corrections.",
    descriptionEn:
      "Weekly entry by task, remaining work, expenses and expense reports, approval and corrections.",
    sousPages: [
      {
        id: "feuille",
        libelle: "Ma feuille",
        libelleEn: "My timesheet",
        href: "/temps",
        permission: "temps.saisir",
      },
      {
        id: "validation",
        libelle: "À valider",
        libelleEn: "To approve",
        href: "/temps/validation",
        permission: "temps.valider",
      },
      {
        id: "corrections",
        libelle: "Corrections",
        libelleEn: "Corrections",
        href: "/temps/corrections",
        permission: "temps.saisir",
      },
      {
        id: "discipline",
        libelle: "Discipline de saisie",
        libelleEn: "Time entry discipline",
        href: "/temps/discipline",
        permission: "temps.saisir",
      },
      {
        id: "debours",
        libelle: "Mes débours",
        libelleEn: "My expenses",
        href: "/temps/debours",
        permission: "debours.saisir",
      },
    ],
  },
  {
    id: "missions",
    libelle: "Missions",
    libelleEn: "Engagements",
    href: "/missions",
    permission: "mission.lire",
    disponible: true,
    icone: "dossier",
    description: "Fiches mission, découpage, planning et versions de budget.",
    descriptionEn: "Engagement files, work breakdown, schedule and budget versions.",
  },
  {
    id: "mes-taches",
    libelle: "Mes tâches",
    libelleEn: "My tasks",
    libelleCourt: "Tâches",
    libelleCourtEn: "Tasks",
    href: "/mes-taches",
    // Tout utilisateur connecté peut se voir assigner une tâche (SOC-08).
    permission: null,
    disponible: true,
    icone: "taches",
    description:
      "Les tâches qui vous sont assignées et celles que vous avez confiées, avec leur échéance.",
    descriptionEn: "Tasks assigned to you and those you delegated, with their due dates.",
  },
  {
    // Brief quotidien (AUT-07, vague 2) : ce qui demande l'attention de l'utilisateur, selon son rôle.
    id: "mon-brief",
    libelle: "Mon brief",
    libelleEn: "My brief",
    libelleCourt: "Brief",
    libelleCourtEn: "Brief",
    href: "/brief",
    permission: "brief.lire",
    disponible: true,
    icone: "cloche",
    description: "Votre brief du jour : ce qui demande votre attention, selon votre rôle.",
    descriptionEn: "Your daily brief: what needs your attention, based on your role.",
  },
  {
    // Copilote conversationnel (AGT-08, vague 2) : questions en français dans les droits de l'utilisateur.
    id: "copilote",
    libelle: "Copilote",
    libelleEn: "Copilot",
    href: "/copilote",
    permission: "copilote.utiliser",
    disponible: true,
    icone: "bulle",
    description:
      "Posez vos questions en français : réponses dans vos droits, actions proposées que vous confirmez.",
    descriptionEn:
      "Ask your questions in plain language: answers within your rights, proposed actions you confirm.",
  },
  {
    id: "pipeline",
    libelle: "Pipeline",
    libelleEn: "Pipeline",
    href: "/pipeline",
    permission: "pipeline.gerer",
    disponible: true,
    icone: "entonnoir",
    description: "Opportunités commerciales, propositions et passage en mission.",
    descriptionEn: "Sales opportunities, proposals and conversion to an engagement.",
  },
  {
    // Lot AO-A (AO-01 à AO-03, AO-08) : pipeline, fiche, go/no-go, matrice, rétro-planning.
    id: "appels-offres",
    libelle: "Appels d'offres",
    libelleEn: "Tenders",
    libelleCourt: "AO",
    libelleCourtEn: "Tenders",
    href: "/appels-offres",
    permission: "ao.lire",
    disponible: true,
    icone: "drapeau",
    description:
      "Appels d'offres repérés, go/no-go de l'associé, matrice de conformité et rétro-planning.",
    descriptionEn: "Tenders spotted, partner go/no-go, compliance matrix and reverse schedule.",
  },
  {
    // Lot AO-B (AO-04 à AO-07) ; sous-pages dans la rubrique (lib/banque-ao.ts).
    id: "banques-ao",
    libelle: "Banques et offres",
    libelleEn: "Banks and bids",
    libelleCourt: "Offres",
    libelleCourtEn: "Bids",
    href: "/appels-offres/banques",
    permission: "ao.lire",
    disponible: true,
    icone: "copie",
    description:
      "CV et références pour les appels d'offres, offres techniques validées et offres financières.",
    descriptionEn: "CVs and references for tenders, approved technical bids and financial bids.",
  },
  {
    id: "clients",
    libelle: "Clients",
    libelleEn: "Clients",
    href: "/clients",
    permission: "clients.lire",
    disponible: true,
    icone: "immeuble",
    description: "Annuaire des clients et de leurs contacts.",
    descriptionEn: "Directory of clients and their contacts.",
  },
  {
    id: "collaborateurs",
    libelle: "Collaborateurs",
    libelleEn: "Team members",
    libelleCourt: "Équipe",
    libelleCourtEn: "Team",
    href: "/collaborateurs",
    permission: "collaborateurs.lire",
    disponible: true,
    icone: "personnes",
    description: "Référentiel de l'équipe : grades, compétences, capacité.",
    descriptionEn: "Team framework: grades, skills, capacity.",
  },
  {
    id: "catalogue",
    libelle: "Catalogue",
    libelleEn: "Catalog",
    href: "/catalogue",
    permission: "catalogue.lire",
    disponible: true,
    icone: "livre",
    description: "Types de missions, découpages et jours par grade.",
    descriptionEn: "Engagement types, work breakdowns and days per grade.",
    sousPages: [
      {
        id: "types",
        libelle: "Types de mission",
        libelleEn: "Engagement types",
        href: "/catalogue",
        permission: "catalogue.lire",
      },
      {
        id: "grades",
        libelle: "Grades",
        libelleEn: "Grades",
        href: "/catalogue/grades",
        permission: "catalogue.lire",
      },
    ],
  },
  {
    // Services candidats : diagnostic flash, business plan bancable, guichets de financement.
    id: "services-candidats",
    libelle: "Services candidats",
    libelleEn: "Candidate services",
    libelleCourt: "Services",
    libelleCourtEn: "Services",
    href: "/services-candidats",
    permission: "services_candidats.lire",
    disponible: true,
    icone: "monnaie",
    description:
      "Diagnostic flash et business plan bancable : prix fixe, création de mission et guichets de financement.",
    descriptionEn:
      "Flash diagnostic and bankable business plan: fixed price, engagement creation and funding windows.",
    sousPages: [
      {
        id: "services",
        libelle: "Services",
        libelleEn: "Services",
        href: "/services-candidats",
        permission: "services_candidats.lire",
      },
      {
        id: "guichets",
        libelle: "Guichets de financement",
        libelleEn: "Funding windows",
        href: "/services-candidats/guichets",
        permission: "services_candidats.lire",
      },
    ],
  },
  {
    id: "questionnaires",
    libelle: "Questionnaires",
    libelleEn: "Questionnaires",
    href: "/questionnaires",
    permission: "questionnaire.lire",
    disponible: true,
    icone: "bulle",
    description:
      "Modèles de questionnaires du cabinet, gabarits génériques, versions validées à envoyer aux clients.",
    descriptionEn:
      "The firm's questionnaire templates, generic models, approved versions to send to clients.",
  },
  {
    id: "notation",
    libelle: "Notation",
    libelleEn: "Rating",
    href: "/notation",
    permission: ["notation.gerer", "notation.publier"],
    disponible: true,
    icone: "drapeau",
    description:
      "Grilles de notation du cabinet : pondérations par dimension et par secteur, validation par un expert métier.",
    descriptionEn:
      "The firm's rating grids: weightings by dimension and by sector, approval by a subject-matter expert.",
  },
  // Vague 1 (V3) : rubriques déclarées avant leurs écrans, affichées désactivées (aucun lien
  // mort) ; chaque lot passe `disponible` à `true` quand son écran existe.
  {
    id: "methodes",
    libelle: "Méthodes",
    libelleEn: "Methods",
    href: "/methodes",
    permission: "standard.lire",
    disponible: true,
    icone: "livre",
    description:
      "Référentiel de méthodes : briques, facteurs de contexte, règles de modulation et dérogations.",
    descriptionEn:
      "Method framework: building blocks, context factors, tailoring rules and exceptions.",
  },
  {
    id: "dossiers-clients",
    libelle: "Dossiers clients",
    libelleEn: "Client files",
    libelleCourt: "Dossiers",
    libelleCourtEn: "Files",
    href: "/dossiers",
    permission: "dossier.lire",
    disponible: true,
    icone: "trombone",
    description: "Dossier vivant de chaque client : faits datés et sourcés, finances, frise.",
    descriptionEn: "Living file for each client: dated, sourced facts, finances, timeline.",
  },
  {
    // Service #5, lot 3a (RED-01, 02, 05 à 07, 10 à 12, 14) ; le dossier d'une mission est un
    // onglet de la mission (missions/[id]/redressement).
    id: "redressement",
    libelle: "Redressement",
    libelleEn: "Turnaround",
    libelleCourt: "Redressement",
    libelleCourtEn: "Turnaround",
    href: "/redressement",
    permission: "redressement.lire",
    disponible: true,
    icone: "attention",
    description:
      "Redressement : score d'alerte précoce indicatif, trésorerie à 13 semaines, créanciers et plan d'actions.",
    descriptionEn:
      "Turnaround: indicative early-warning score, 13-week cash, creditors and action plan.",
    sousPages: [
      {
        id: "dossiers",
        libelle: "Dossiers",
        libelleEn: "Cases",
        href: "/redressement",
        permission: "redressement.lire",
      },
      {
        id: "seuils",
        libelle: "Seuils d'alerte",
        libelleEn: "Alert thresholds",
        href: "/redressement/seuils",
        permission: "redressement.lire",
      },
      {
        id: "checklists",
        libelle: "Check-lists",
        libelleEn: "Checklists",
        href: "/redressement/checklists",
        permission: "redressement.lire",
      },
      {
        id: "tableau-de-bord",
        libelle: "Tableau de bord",
        libelleEn: "Dashboard",
        href: "/redressement/tableau-de-bord",
        permission: "redressement.lire",
      },
    ],
  },
  {
    id: "agents-ia",
    libelle: "Agents IA",
    libelleEn: "AI agents",
    libelleCourt: "Agents",
    libelleCourtEn: "Agents",
    href: "/agents",
    permission: "agent.lire",
    disponible: true,
    icone: "nuage",
    description: "Équipe d'agents IA : niveaux d'autonomie par brique et contribution mesurée.",
    descriptionEn:
      "Team of AI agents: autonomy levels per building block and measured contribution.",
  },
  {
    id: "qualite",
    libelle: "Qualité",
    libelleEn: "Quality",
    href: "/qualite",
    permission: "qualite.relire",
    disponible: true,
    icone: "signature",
    description: "Revues guidées, quatre yeux et signature des livrables engageants.",
    descriptionEn: "Guided reviews, four-eyes check and sign-off of binding deliverables.",
  },
  {
    // Lot CAP (CAP-01, 02, 05 à 07) ; sous-pages dans la rubrique (lib/capitalisation.ts).
    id: "connaissances",
    libelle: "Connaissances",
    libelleEn: "Knowledge",
    libelleCourt: "Savoirs",
    libelleCourtEn: "Knowledge",
    href: "/connaissances",
    // Liste identique à PERMISSIONS_RUBRIQUE (lib/capitalisation.ts, verrouillée par un test) :
    // chaque onglet a sa permission, `temps.saisir` ouvre « Compétences » (« Mes compétences »).
    permission: [
      "connaissance.lire",
      "temps.saisir",
      "competence.lire",
      "competence.gerer",
      "standard.gerer",
    ],
    disponible: true,
    icone: "recherche",
    description:
      "Recherche unifiée, retours d'expérience des missions, base d'estimation et compétences.",
    descriptionEn: "Unified search, engagement lessons learned, estimation base and skills.",
  },
  {
    // Lot 5b (CAP-04) : observatoire inter-cabinets, cabinets contributeurs seulement (adhésion volontaire).
    id: "observatoire",
    libelle: "Observatoire",
    libelleEn: "Observatory",
    libelleCourt: "Observ.",
    libelleCourtEn: "Observ.",
    href: "/observatoire",
    permission: "observatoire.lire",
    disponible: true,
    icone: "barres",
    description:
      "Repères anonymes par secteur et par taille, réservés aux cabinets qui contribuent (adhésion volontaire).",
    descriptionEn:
      "Anonymous benchmarks by sector and size, reserved for contributing firms (voluntary membership).",
  },
  {
    id: "plan-de-charge",
    libelle: "Plan de charge",
    libelleEn: "Workload",
    libelleCourt: "Charge",
    libelleCourtEn: "Workload",
    href: "/charge",
    permission: "charge.lire",
    disponible: true,
    icone: "barres",
    description: "Occupation des équipes, surcharges et disponibilités.",
    descriptionEn: "Team utilization, overloads and availability.",
  },
  {
    id: "previsions",
    libelle: "Prévisions",
    libelleEn: "Forecasts",
    href: "/previsions",
    permission: "finance.lire",
    disponible: true,
    icone: "courbe",
    description:
      "Chiffre d'affaires et charge des 12 prochains mois : carnet signé et pipeline pondéré.",
    descriptionEn:
      "Revenue and workload for the next 12 months: signed backlog and weighted pipeline.",
  },
  {
    id: "facturation",
    libelle: "Facturation",
    libelleEn: "Invoicing",
    href: "/facturation",
    permission: ["facture.lire", "encaissement.gerer"],
    disponible: true,
    icone: "facture",
    description:
      "Factures et avoirs, encaissements et imputations, créances, balance âgée et relances.",
    descriptionEn:
      "Invoices and credit notes, payments received and allocations, receivables, aging balance and reminders.",
    sousPages: [
      {
        id: "factures",
        libelle: "Factures",
        libelleEn: "Invoices",
        href: "/facturation",
        permission: "facture.lire",
      },
      {
        id: "encaissements",
        libelle: "Encaissements",
        libelleEn: "Payments received",
        href: "/facturation/encaissements",
        permission: "encaissement.gerer",
      },
      {
        id: "creances",
        libelle: "Créances",
        libelleEn: "Receivables",
        href: "/facturation/creances",
        permission: ["encaissement.gerer", "indicateurs.cabinet"],
      },
    ],
  },
  {
    id: "finance",
    libelle: "Finance",
    libelleEn: "Finance",
    href: "/finance",
    permission: ["facture.lire", "indicateurs.cabinet", "finance.lire", "export.comptable"],
    disponible: true,
    icone: "monnaie",
    description: "Encours de production, rentabilité des missions et export comptable.",
    descriptionEn: "Work in progress, engagement profitability and accounting export.",
    sousPages: [
      {
        id: "encours",
        libelle: "Encours de production",
        libelleEn: "Work in progress",
        href: "/finance/encours",
        permission: ["facture.lire", "indicateurs.cabinet"],
      },
      {
        id: "rentabilite",
        libelle: "Rentabilité",
        libelleEn: "Profitability",
        href: "/finance/rentabilite",
        permission: "finance.lire",
      },
      {
        id: "export",
        libelle: "Export comptable",
        libelleEn: "Accounting export",
        href: "/finance/export",
        permission: "export.comptable",
      },
    ],
  },
  {
    id: "indicateurs",
    libelle: "Indicateurs",
    libelleEn: "KPIs",
    href: "/indicateurs",
    permission: "indicateurs.cabinet",
    disponible: true,
    icone: "courbe",
    description:
      "Les onze indicateurs de pilotage : occupation, marge, encours, carnet de commandes, dérives.",
    descriptionEn:
      "The eleven management KPIs: utilization, margin, work in progress, order book, variances.",
  },
  {
    id: "parametres",
    libelle: "Paramètres",
    libelleEn: "Settings",
    href: "/parametres",
    permission: [
      "cabinet.gerer",
      "facture.emettre",
      "temps.cloturer",
      "temps.importer",
      "canaux.lire",
      "dd.referentiel.gerer",
    ],
    disponible: true,
    icone: "reglages",
    description:
      "Cabinet, utilisateurs, sécurité, canaux de messagerie simulés, temps, facturation, clôture mensuelle, import, due diligence et journal d'audit.",
    descriptionEn:
      "Firm, users, security, simulated messaging channels, time, invoicing, monthly close, import, due diligence and audit log.",
    sousPages: [
      {
        id: "cabinet",
        libelle: "Cabinet",
        libelleEn: "Firm",
        href: "/parametres",
        permission: "cabinet.gerer",
      },
      {
        id: "utilisateurs",
        libelle: "Utilisateurs",
        libelleEn: "Users",
        href: "/parametres/utilisateurs",
        permission: "cabinet.gerer",
      },
      {
        id: "securite",
        libelle: "Sécurité",
        libelleEn: "Security",
        href: "/parametres/securite",
        permission: "cabinet.gerer",
      },
      {
        id: "portail",
        libelle: "Portail client",
        libelleEn: "Client portal",
        href: "/parametres/portail",
        permission: "cabinet.gerer",
      },
      {
        // Canaux externes SIMULÉS (lot 3c) : comptes, consentements, journal des envois.
        id: "canaux",
        libelle: "Canaux",
        libelleEn: "Channels",
        href: "/parametres/canaux",
        permission: "canaux.lire",
      },
      {
        id: "temps",
        libelle: "Temps",
        libelleEn: "Time",
        href: "/parametres/temps",
        permission: "cabinet.gerer",
      },
      {
        id: "facturation",
        libelle: "Facturation",
        libelleEn: "Invoicing",
        href: "/parametres/facturation",
        permission: "facture.emettre",
      },
      {
        id: "cloture",
        libelle: "Clôture des temps",
        libelleEn: "Time close",
        href: "/parametres/cloture",
        permission: "temps.cloturer",
      },
      {
        id: "cloture-mission",
        libelle: "Clôture de mission",
        libelleEn: "Engagement close-out",
        href: "/parametres/cloture-mission",
        permission: "cabinet.gerer",
      },
      {
        id: "import",
        libelle: "Import des temps",
        libelleEn: "Time import",
        href: "/parametres/import-temps",
        permission: "temps.importer",
      },
      {
        id: "notation",
        libelle: "Notation",
        libelleEn: "Rating",
        href: "/parametres/notation",
        permission: "cabinet.gerer",
      },
      {
        // Vague 4, service #2 (SPEC-3b §10.1) : bibliothèque de signaux et listes d'exclusion.
        id: "due-diligence",
        libelle: "Due diligence",
        libelleEn: "Due diligence",
        href: "/parametres/due-diligence",
        permission: "dd.referentiel.gerer",
      },
      {
        id: "journal",
        libelle: "Journal d'audit",
        libelleEn: "Audit log",
        href: "/parametres/journal",
        permission: "audit.lire",
      },
      {
        id: "ia",
        libelle: "IA",
        libelleEn: "AI",
        href: "/parametres/ia",
        permission: "ia.configurer",
      },
    ],
  },
];

/** Onglet de mission ajouté par les canaux simulés (lot 3c). */
export interface OngletMissionCanaux {
  id: "signatures" | "transcriptions";
  libelle: string;
  href: string;
}

/**
 * Onglets de mission « Signatures » (`signature.lire`) et « Transcriptions » (`transcription.lire`),
 * à insérer dans la mise en page de la mission (`base` : `/missions/<id>`).
 */
export function ongletsMissionCanaux(
  roles: readonly Role[],
  base: string,
  langue: Langue = "fr",
): OngletMissionCanaux[] {
  const t = creerTraduire(langue);
  return [
    ...(aPermission(roles, "signature.lire")
      ? [
          {
            id: "signatures" as const,
            libelle: t("Signatures", "Signatures"),
            href: `${base}/signatures`,
          },
        ]
      : []),
    ...(aPermission(roles, "transcription.lire")
      ? [
          {
            id: "transcriptions" as const,
            libelle: t("Transcriptions", "Transcripts"),
            href: `${base}/transcriptions`,
          },
        ]
      : []),
  ];
}

/** Sécurité de son propre compte (double authentification) : tout utilisateur connecté. */
export const CHEMIN_SECURITE_COMPTE = "/compte/securite";

/** Nombre d'entrées dans la barre basse du téléphone (le reste passe dans « Menu »). */
export const ENTREES_BARRE_BASSE = 4;

/**
 * Entrées de la barre basse du téléphone : les premières entrées disponibles (un écran pas
 * encore livré n'occupe pas une place précieuse), le reste passe dans « Menu ».
 */
export function entreesBarreBasse(
  entrees: readonly EntreeNavigation[],
  nombre: number = ENTREES_BARRE_BASSE,
): EntreeNavigation[] {
  return entrees.filter((e) => e.disponible).slice(0, nombre);
}

/** Entrées visibles pour ces rôles, dans l'ordre de la table. */
export function entreesAutorisees(
  roles: readonly Role[],
  table: readonly EntreeNavigation[] = NAVIGATION,
): EntreeNavigation[] {
  return table.filter((e) => autorise(roles, e.permission));
}

/** `null` : tout utilisateur ; liste : l'une des permissions suffit. */
export function autorise(
  roles: readonly Role[],
  permission: EntreeNavigation["permission"],
): boolean {
  if (permission === null) return true;
  if (typeof permission === "string") return aPermission(roles, permission);
  return permission.some((p) => aPermission(roles, p));
}

/** Entrée active pour un chemin : correspondance exacte pour « / », par préfixe sinon. */
export function estActive(entree: Pick<EntreeNavigation, "href">, chemin: string): boolean {
  if (entree.href === "/") return chemin === "/";
  return chemin === entree.href || chemin.startsWith(`${entree.href}/`);
}

/**
 * Entrée à marquer active pour un chemin : parmi celles qui correspondent, la plus spécifique
 * (chemin le plus long). `/appels-offres/banques` ne rend donc pas aussi « Appels d'offres » actif.
 */
export function entreeActive<T extends Pick<EntreeNavigation, "href">>(
  entrees: readonly T[],
  chemin: string,
): T | null {
  let meilleure: T | null = null;
  for (const e of entrees) {
    if (!estActive(e, chemin)) continue;
    if (!meilleure || e.href.length > meilleure.href.length) meilleure = e;
  }
  return meilleure;
}

/** Sous-pages d'une rubrique visibles pour ces rôles. */
export function sousPagesAutorisees(id: string, roles: readonly Role[]): SousPage[] {
  const entree = NAVIGATION.find((e) => e.id === id);
  return (entree?.sousPages ?? []).filter((p) => autorise(roles, p.permission));
}

/** Sous-page active : celle dont le chemin est le plus long préfixe du chemin courant. */
export function sousPageActive(
  pages: readonly Pick<SousPage, "id" | "href">[],
  chemin: string,
): string | null {
  let meilleure: Pick<SousPage, "id" | "href"> | null = null;
  for (const p of pages) {
    if (!estActive(p, chemin)) continue;
    if (!meilleure || p.href.length > meilleure.href.length) meilleure = p;
  }
  return meilleure?.id ?? null;
}

/** Groupe de la navigation par métier du cabinet (rail latéral et menu du téléphone). */
export interface GroupeNavigation {
  id: string;
  libelle: string;
  entrees: EntreeNavigation[];
}

/**
 * Regroupement par métier : l'ordre des identifiants est l'ordre d'affichage dans le groupe.
 * La table NAVIGATION reste la source des entrées, des droits et des chemins ; une entrée
 * absente d'ici tombe dans le dernier groupe plutôt que de disparaître.
 */
const GROUPES: readonly {
  id: string;
  libelle: string;
  libelleEn: string;
  ids: readonly string[];
}[] = [
  {
    id: "piloter",
    libelle: "Piloter",
    libelleEn: "Manage",
    ids: ["tableau-de-bord", "mon-planning", "feuille-de-temps", "plan-de-charge", "indicateurs"],
  },
  {
    id: "produire",
    libelle: "Produire",
    libelleEn: "Deliver",
    ids: [
      "missions",
      "mes-taches",
      "mon-brief",
      "copilote",
      "dossiers-clients",
      "methodes",
      "qualite",
      "connaissances",
    ],
  },
  {
    id: "conseil-ia",
    libelle: "Conseil IA",
    libelleEn: "AI advisory",
    ids: [
      "notation",
      "redressement",
      "questionnaires",
      "services-candidats",
      "agents-ia",
      "observatoire",
    ],
  },
  {
    id: "vendre",
    libelle: "Vendre",
    libelleEn: "Sell",
    ids: ["pipeline", "appels-offres", "banques-ao", "clients"],
  },
  {
    id: "facturer",
    libelle: "Facturer",
    libelleEn: "Bill",
    ids: ["facturation", "finance", "previsions"],
  },
  {
    id: "cabinet",
    libelle: "Cabinet",
    libelleEn: "Firm",
    ids: ["collaborateurs", "catalogue", "parametres"],
  },
];

/** Répartit les entrées visibles par groupe ; un groupe sans entrée visible disparaît. */
export function grouperEntrees(
  entrees: readonly EntreeNavigation[],
  langue: Langue = "fr",
): GroupeNavigation[] {
  const t = creerTraduire(langue);
  const parId = new Map(entrees.map((e) => [e.id, e]));
  const connus = new Set(GROUPES.flatMap((g) => g.ids));
  const groupes = GROUPES.map((g) => ({
    id: g.id,
    libelle: t(g.libelle, g.libelleEn),
    entrees: g.ids.flatMap((id) => parId.get(id) ?? []),
  }));
  const orphelines = entrees.filter((e) => !connus.has(e.id));
  if (orphelines.length > 0) groupes[groupes.length - 1]?.entrees.push(...orphelines);
  return groupes.filter((g) => g.entrees.length > 0);
}

/*
 * Libellés affichés : le français de la table est la clé du catalogue es / ar (ADR-015), l'anglais
 * est porté à côté (`libelleEn`, `libelleCourtEn`, `descriptionEn`). Sans version anglaise (objet
 * construit ailleurs), le français sert aussi de repli anglais.
 */

/**
 * Libellés identiques en français et en anglais (« Finance », « Corrections », « KPI »…) :
 * l'extracteur du catalogue es / ar écarte une paire identique d'une table ou d'un objet
 * `libelle` / `libelleEn` (il la prend pour un code), et es / ar restaient en anglais. Ces appels
 * directs les y font entrer ; `traduireLibelle` les emploie quand les deux versions coïncident.
 */
const libellesIdentiques = (t: Traduire): Readonly<Record<string, string>> => ({
  Brief: t("Brief", "Brief"),
  Pipeline: t("Pipeline", "Pipeline"),
  Clients: t("Clients", "Clients"),
  Grades: t("Grades", "Grades"),
  Services: t("Services", "Services"),
  Questionnaires: t("Questionnaires", "Questionnaires"),
  Agents: t("Agents", "Agents"),
  "Observ.": t("Observ.", "Observ."),
  Finance: t("Finance", "Finance"),
  Corrections: t("Corrections", "Corrections"),
  "Due diligence": t("Due diligence", "Due diligence"),
});

/** `t(fr, en)`, en passant par `libellesIdentiques` quand le français et l'anglais coïncident. */
function traduireLibelle(t: Traduire, fr: string, en: string): string {
  return fr === en ? (libellesIdentiques(t)[fr] ?? t(fr, en)) : t(fr, en);
}

/** Libellé d'une entrée du menu (`court` : version de la barre basse du téléphone). */
export function libelleEntree(
  entree: Pick<EntreeNavigation, "libelle" | "libelleEn" | "libelleCourt" | "libelleCourtEn">,
  langue: Langue = "fr",
  court = false,
): string {
  const t = creerTraduire(langue);
  if (court && entree.libelleCourt)
    return traduireLibelle(
      t,
      entree.libelleCourt,
      entree.libelleCourtEn ?? entree.libelleEn ?? entree.libelleCourt,
    );
  return traduireLibelle(t, entree.libelle, entree.libelleEn ?? entree.libelle);
}

/** Description d'une entrée (tableau de bord). */
export function descriptionEntree(
  entree: Pick<EntreeNavigation, "description" | "descriptionEn">,
  langue: Langue = "fr",
): string {
  return creerTraduire(langue)(entree.description, entree.descriptionEn ?? entree.description);
}

/**
 * Libellé d'une sous-page de la table de navigation (français et `libelleEn`). À appeler UNE fois,
 * sur la sous-page d'origine : appliqué à un libellé déjà traduit, la recherche du catalogue
 * échoue et l'anglais s'affiche en es et en ar (recette R3, onglets « Transcripts », « My
 * timesheet »). `Onglets` affiche les libellés tels qu'il les reçoit.
 */
export function libelleSousPage(
  page: Pick<SousPage, "libelle" | "libelleEn">,
  langue: Langue = "fr",
): string {
  return traduireLibelle(creerTraduire(langue), page.libelle, page.libelleEn ?? page.libelle);
}

/** Sous-pages autorisées d'une rubrique, libellés traduits (prêtes pour `Onglets`). */
export function sousPagesTraduites(
  id: string,
  roles: readonly Role[],
  langue: Langue = "fr",
): { id: string; libelle: string; href: string }[] {
  return sousPagesAutorisees(id, roles).map((p) => ({
    id: p.id,
    libelle: libelleSousPage(p, langue),
    href: p.href,
  }));
}
