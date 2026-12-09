/**
 * Brief quotidien (AUT-07) : libellés, tonalités et formats d'affichage. Logique pure, testée dans
 * `brief.test.ts`. Le brief est un calcul du moteur servi par `GET /api/brief` : rien n'est
 * recalculé ici (gravité, ordre, bornage, total viennent de l'API), seulement mis en forme.
 */
import {
  creerTraduire,
  dateIsoBorneeSchema,
  LIBELLES_FAMILLE_BRIEF,
  LIBELLES_GRAVITE_BRIEF,
  type BriefApi,
  type ElementBriefApi,
  type FamilleBriefApi,
  type FamilleComposeeBriefApi,
  type GraviteBriefApi,
  type Langue,
  type Traduire,
  traduireValeurs,
} from "@missionpilot/shared";
import type { TonaliteStatut } from "../components/ui/BadgeStatut";
import type { NomIcone } from "../components/ui/Icone";
import { DEVISES, formaterDate, formaterMontantMineur, type Devise } from "./format";

export type {
  BriefApi,
  ElementBriefApi,
  FamilleBriefApi,
  FamilleComposeeBriefApi,
  GraviteBriefApi,
};

export const CHEMIN_BRIEF = "/brief";

/** Ordre d'affichage des trois cartes. */
export const FAMILLES_AFFICHEES: readonly FamilleBriefApi[] = ["decider", "deriver", "envoyer"];

interface PresentationFamille {
  titre: string;
  icone: NomIcone;
  /** Sous-titre de la carte : ce que la famille regroupe. */
  description: string;
  /** État vide de la carte (la famille n'a rien ce jour). */
  vide: string;
}

export const PRESENTATION_FAMILLE: Record<FamilleBriefApi, PresentationFamille> = {
  decider: {
    titre: LIBELLES_FAMILLE_BRIEF.decider,
    icone: "taches",
    description: "Ce qui attend votre décision : des validations que vous êtes habilité à faire.",
    vide: "Aucune décision n'attend votre réponse.",
  },
  deriver: {
    titre: LIBELLES_FAMILLE_BRIEF.deriver,
    icone: "attention",
    description: "Ce qui s'écarte de ce qui était prévu : indicateurs, budgets, retards.",
    vide: "Rien ne dérive dans votre périmètre.",
  },
  envoyer: {
    titre: LIBELLES_FAMILLE_BRIEF.envoyer,
    icone: "envoyer",
    description: "Ce qui est déjà validé et attend d'être envoyé ou transmis.",
    vide: "Rien n'attend d'être envoyé.",
  },
};

/** Titres anglais des cartes (le français est `LIBELLES_FAMILLE_BRIEF`, partagé avec l'API). */
const LIBELLES_FAMILLE_BRIEF_EN: Record<FamilleBriefApi, string> = {
  decider: "To decide",
  deriver: "Drifting",
  envoyer: "Ready to send",
};

const PRESENTATION_FAMILLE_EN: Record<FamilleBriefApi, PresentationFamille> = {
  decider: {
    titre: LIBELLES_FAMILLE_BRIEF_EN.decider,
    icone: "taches",
    description: "What awaits your decision: approvals you are authorized to give.",
    vide: "No decision is awaiting your answer.",
  },
  deriver: {
    titre: LIBELLES_FAMILLE_BRIEF_EN.deriver,
    icone: "attention",
    description: "What departs from the plan: indicators, budgets, delays.",
    vide: "Nothing is drifting in your scope.",
  },
  envoyer: {
    titre: LIBELLES_FAMILLE_BRIEF_EN.envoyer,
    icone: "envoyer",
    description: "What is already approved and waiting to be sent or passed on.",
    vide: "Nothing is waiting to be sent.",
  },
};

/**
 * Présentation d'une carte du brief, dans la langue demandée. Le titre est traduit à part : il vient
 * de `@missionpilot/shared`, trop loin dans la table pour que l'extracteur du catalogue le suive.
 */
export const presentationFamille = (
  f: FamilleBriefApi,
  langue: Langue = "fr",
): PresentationFamille => ({
  ...traduireValeurs(langue, PRESENTATION_FAMILLE, PRESENTATION_FAMILLE_EN)[f],
  titre: creerTraduire(langue)(LIBELLES_FAMILLE_BRIEF[f], LIBELLES_FAMILLE_BRIEF_EN[f]),
});

/** Texte de l'état vide du brief entier. */
export const MESSAGE_BRIEF_VIDE = "Rien à signaler";
export const DETAIL_BRIEF_VIDE =
  "Aucune décision en attente, rien qui dérive et rien à envoyer dans votre périmètre aujourd'hui.";
export const MESSAGE_BRIEF_VIDE_EN = "Nothing to report";
export const DETAIL_BRIEF_VIDE_EN =
  "No decision pending, nothing drifting and nothing to send in your scope today.";

/** Gravité calculée par le moteur → tonalité du badge (la couleur ne porte jamais seule le sens). */
export const TONALITE_GRAVITE: Record<GraviteBriefApi, TonaliteStatut> = {
  haute: "danger",
  moyenne: "attention",
  basse: "neutre",
};

const LIBELLES_GRAVITE_BRIEF_EN: Record<GraviteBriefApi, string> = {
  haute: "Urgent",
  moyenne: "To watch",
  basse: "Recent",
};

export const libelleGravite = (g: GraviteBriefApi, langue: Langue = "fr"): string => {
  const t = creerTraduire(langue);
  // Appel direct : la paire « Urgent » / « Urgent » est identique, une table l'écarterait du catalogue.
  if (g === "haute" && LIBELLES_GRAVITE_BRIEF.haute === "Urgent") return t("Urgent", "Urgent");
  return t(LIBELLES_GRAVITE_BRIEF[g], LIBELLES_GRAVITE_BRIEF_EN[g]);
};

/**
 * « Aujourd'hui », « Depuis 1 jour », « Depuis 12 jours ». Pour un brief rejoué à une date passée
 * (`rejoue`), l'ancienneté est relative à cette date : « Ce jour-là » et non « Aujourd'hui ».
 */
export function libelleAnciennete(jours: number, rejoue = false, langue: Langue = "fr"): string {
  const t = creerTraduire(langue);
  if (!Number.isFinite(jours) || jours <= 0) {
    return rejoue ? t("Ce jour-là", "That day") : t("Aujourd'hui", "Today");
  }
  const n = Math.floor(jours);
  return t(`Depuis ${n} jour${n > 1 ? "s" : ""}`, `For ${n} day${n > 1 ? "s" : ""}`);
}

/**
 * Lien interne seulement : le brief ne mène jamais hors de l'application, même si une réponse
 * contenait une autre adresse (« // », « http: », « javascript: »).
 */
export function lienInterne(lien: string): string | null {
  return lien.startsWith("/") && !lien.startsWith("//") && !/[\s\\]/.test(lien) ? lien : null;
}

/** Montant servi par l'API (`finance.lire` seulement) ; absent sans ce droit, jamais un zéro. */
export function libelleMontant(element: ElementBriefApi, langue: Langue = "fr"): string | null {
  if (element.montant === undefined || element.devise === undefined) return null;
  const devise = DEVISES.find((d) => d === element.devise) as Devise | undefined;
  return devise ? formaterMontantMineur(element.montant, devise, langue) : null;
}

/**
 * Libellés des types d'élément, une paire `t(fr, en)` chacun. Le moteur compose le libellé en
 * français (`LIBELLES_TYPE_BRIEF` de `packages/engines`, repris ici mot pour mot) : en, es et ar
 * remplacent ce type par sa traduction.
 */
export const libellesTypeBrief = (
  t: Traduire,
): Readonly<Record<ElementBriefApi["type"], string>> => ({
  facture_a_approuver: t("Facture à approuver", "Invoice to approve"),
  debours_a_valider: t("Débours à valider", "Expenses to approve"),
  feuille_a_valider: t("Feuille de temps à valider", "Timesheet to approve"),
  conge_a_valider: t("Demande de congé à valider", "Leave request to approve"),
  proposition_a_valider: t("Proposition à valider", "Proposal to approve"),
  notation_a_publier: t("Notation à publier", "Rating to publish"),
  livrable_a_relire: t("Livrable à relire", "Deliverable to review"),
  livrable_a_signer: t("Livrable à signer", "Deliverable to sign"),
  derogation_a_accorder: t("Dérogation à accorder", "Waiver to grant"),
  piece_a_examiner: t("Pièce du client à examiner", "Client document to examine"),
  brouillon_automatisation: t("Brouillon d'automatisation à décider", "Automation draft to decide"),
  retour_a_valider: t("Retour d'expérience à valider", "Lessons learned to approve"),
  cloture_en_attente: t("Clôture de mission en attente", "Engagement closure pending"),
  offre_technique_a_valider: t("Offre technique à valider", "Technical proposal to approve"),
  plan_a_valider: t("Plan stratégique à valider", "Strategic plan to approve"),
  revision_budget_a_valider: t("Révision de budget à valider", "Budget revision to approve"),
  kpi_rouge: t("KPI au rouge", "KPI in the red"),
  kpi_orange_consecutif: t(
    "KPI à l'orange deux périodes de suite",
    "KPI amber two periods in a row",
  ),
  atterrissage_depasse: t("Atterrissage au-delà du budget", "Landing above budget"),
  facture_echue: t("Facture échue", "Overdue invoice"),
  jalon_en_retard: t("Jalon en retard", "Late milestone"),
  tache_en_retard: t("Tâche en retard", "Late task"),
  feuille_non_soumise: t("Feuille de temps non soumise", "Timesheet not submitted"),
  questionnaire_sans_reponse: t("Questionnaire sans réponse", "Unanswered questionnaire"),
  voyant_rouge: t("Voyant de redressement au rouge", "Turnaround indicator in the red"),
  proposition_a_envoyer: t("Proposition validée à envoyer", "Approved proposal to send"),
  facture_a_emettre: t("Facture approuvée à émettre", "Approved invoice to issue"),
  facture_a_envoyer: t("Facture émise à envoyer", "Issued invoice to send"),
  relance_prete: t("Relance de facture prête", "Invoice reminder ready"),
  demande_salle_a_envoyer: t("Demande de pièces prête à envoyer", "Document request ready to send"),
  livrable_signe: t("Livrable signé à transmettre", "Signed deliverable to send"),
});

/** Entité composée par l'API en français (« Awa, semaine du 05/10/2026 ») : seuls les mots changent. */
function traduireEntiteBrief(entite: string, t: Traduire): string {
  // Date ou numéro : jusqu'à la première espace ou virgule (« n° F-2026-001, Titre »).
  return entite
    .replace(/^semaine du ([^\s,]+)/, (_, date: string) =>
      t(`semaine du ${date}`, `week of ${date}`),
    )
    .replace(/, semaine du ([^\s,]+)/, (_, date: string) =>
      t(`, semaine du ${date}`, `, week of ${date}`),
    )
    .replace(/, à partir du ([^\s,]+)/, (_, date: string) =>
      t(`, à partir du ${date}`, `, from ${date}`),
    )
    .replace(/^révision n° (\d+)/, (_, numero: string) =>
      t(`révision n° ${numero}`, `revision no. ${numero}`),
    )
    .replace(/^n° ([^\s,]+)/, (_, numero: string) => t(`n° ${numero}`, `no. ${numero}`));
}

/** Suite composée par le moteur : « (3 jours de retard) », « (+12,5 %) ». */
function traduireSuiteBrief(suite: string, langue: Langue): string {
  const t = creerTraduire(langue);
  const retard = /^ \((\d+) jours? de retard\)$/.exec(suite);
  if (retard) {
    const n = retard[1] ?? "";
    return Number(n) > 1
      ? t(` (${n} jours de retard)`, ` (${n} days overdue)`)
      : t(` (${n} jour de retard)`, ` (${n} day overdue)`);
  }
  // Pourcentage : virgule décimale en français et en espagnol, point ailleurs.
  return langue === "es" ? suite : suite.replace(/(\d),(\d)/g, "$1.$2");
}

/**
 * Libellé d'un élément dans la langue de l'interface. Le moteur le compose en français :
 * « <type>[ : <élément>][ (<suite>)] » ; ailleurs, le type est remplacé par sa traduction et les
 * gabarits connus de l'élément et de la suite sont traduits (les noms restent tels quels).
 */
export function libelleElementBrief(element: ElementBriefApi, langue: Langue = "fr"): string {
  if (langue === "fr") return element.libelle;
  const t = creerTraduire(langue);
  const base = libellesTypeBrief(t)[element.type] ?? element.libelle;
  const i = element.libelle.indexOf(" : ");
  let reste = i >= 0 ? element.libelle.slice(i + 3) : "";
  let suite = "";
  const m = /( \((?:\d+ jours? de retard|\+[^)]*%)\))$/.exec(i >= 0 ? reste : element.libelle);
  if (m) {
    suite = m[1] ?? "";
    if (i >= 0) reste = reste.slice(0, reste.length - suite.length);
  }
  const entite = traduireEntiteBrief(reste, t);
  return `${entite ? `${base}: ${entite}` : base}${suite ? traduireSuiteBrief(suite, langue) : ""}`;
}

/** Motifs d'un voyant de redressement au rouge (texte, sans montant) ; null s'il n'y en a pas. */
export function libelleMotifs(element: ElementBriefApi): string | null {
  return element.motifs && element.motifs.length > 0 ? element.motifs.join(" ") : null;
}

/** « 3 éléments », « 1 élément », « Aucun élément ». */
export function libelleNombre(n: number, langue: Langue = "fr"): string {
  const t = creerTraduire(langue);
  if (n <= 0) return t("Aucun élément", "No items");
  return t(`${n} élément${n > 1 ? "s" : ""}`, `${n} item${n > 1 ? "s" : ""}`);
}

/**
 * Note sous une carte tronquée : « 10 affichés sur 14 » (le total est celui du moteur). Quand tout
 * ce qui est connu est affiché mais que la famille est tronquée, c'est que certaines sources n'ont
 * pas pu être lues en entier : le total est un minimum, jamais un nombre exact.
 */
export function noteTroncature(
  famille: FamilleComposeeBriefApi,
  langue: Langue = "fr",
): string | null {
  const t = creerTraduire(langue);
  if (!famille.tronque) return null;
  if (famille.total === 0) {
    return t(
      "D'autres éléments peuvent exister au-delà de ceux qui ont pu être examinés.",
      "Other items may exist beyond those that could be examined.",
    );
  }
  if (famille.elements.length >= famille.total) {
    return t(
      `Au moins ${famille.total} élément${famille.total > 1 ? "s" : ""} : d'autres peuvent exister au-delà de ceux qui ont pu être examinés.`,
      `At least ${famille.total} item${famille.total > 1 ? "s" : ""}: others may exist beyond those that could be examined.`,
    );
  }
  const affiches = famille.elements.length;
  return affiches > 1
    ? t(
        `${affiches} affichés sur ${famille.total} : les plus urgents et les plus anciens d'abord.`,
        `${affiches} shown of ${famille.total}: the most urgent and the oldest first.`,
      )
    : t(
        `${affiches} affiché sur ${famille.total} : les plus urgents et les plus anciens d'abord.`,
        `${affiches} shown of ${famille.total}: the most urgent and the oldest first.`,
      );
}

/** Statut HTTP du plafond de débit du brief (`TROP_DE_REQUETES_BRIEF`). */
export const STATUT_TROP_DE_REQUETES = 429;

/** Message français quand le brief n'a pas pu être chargé : le plafond de débit a son propre texte. */
export function messageBriefIndisponible(
  statut: number,
  message: string,
  langue: Langue = "fr",
): string {
  if (statut === STATUT_TROP_DE_REQUETES) {
    return creerTraduire(langue)(
      "vous avez consulté le brief très souvent en peu de temps ; il sera de nouveau disponible dans quelques minutes.",
      "you have opened the brief very often in a short time; it will be available again in a few minutes.",
    );
  }
  return message;
}

/** Titre de l'erreur de la page « Mon brief ». */
export function titreErreurBrief(statut: number, langue: Langue = "fr"): string {
  const t = creerTraduire(langue);
  return statut === STATUT_TROP_DE_REQUETES
    ? t("Trop de consultations du brief.", "Too many brief views.")
    : t("Le brief n'a pas pu être chargé.", "The brief could not be loaded.");
}

/** « 4 » ou « au moins 4 » quand la famille est tronquée sans plus d'éléments connus à montrer. */
function nombreOuMinimum(f: FamilleComposeeBriefApi, langue: Langue): string {
  return f.tronque && f.total > 0 && f.elements.length >= f.total
    ? creerTraduire(langue)(`au moins ${f.total}`, `at least ${f.total}`)
    : String(f.total);
}

/** Résumé d'une ligne du brief (carte du tableau de bord). */
export function resumeBrief(brief: BriefApi, langue: Langue = "fr"): string {
  const t = creerTraduire(langue);
  if (brief.vide) return t(MESSAGE_BRIEF_VIDE, MESSAGE_BRIEF_VIDE_EN);
  const f = brief.familles;
  const deriver = nombreOuMinimum(f.deriver, langue);
  const envoyer = nombreOuMinimum(f.envoyer, langue);
  return [
    t(
      `${nombreOuMinimum(f.decider, langue)} à décider`,
      `${nombreOuMinimum(f.decider, langue)} to decide`,
    ),
    f.deriver.total > 1
      ? t(`${deriver} qui dérivent`, `${deriver} drifting`)
      : t(`${deriver} qui dérive`, `${deriver} drifting`),
    f.envoyer.total > 1
      ? t(`${envoyer} prêts à envoyer`, `${envoyer} ready to send`)
      : t(`${envoyer} prêt à envoyer`, `${envoyer} ready to send`),
  ].join(" · ");
}

/** Chemin de l'API (date de rejeu facultative, déjà validée). */
export function requeteBrief(date?: string): string {
  return date ? `/api/brief?date=${encodeURIComponent(date)}` : "/api/brief";
}

/** Date `?date=` de la page : valide et bornée (2000 à 2100), sinon ignorée. */
export function lireDateBrief(
  recherche: Record<string, string | string[] | undefined>,
): string | undefined {
  const brut = recherche.date;
  const valeur = Array.isArray(brut) ? brut[0] : brut;
  if (typeof valeur !== "string") return undefined;
  const lu = dateIsoBorneeSchema.safeParse(valeur);
  return lu.success ? lu.data : undefined;
}

/** Adresse de la page « Mon brief » (avec `?date=` si le brief est rejoué à une autre date). */
export function hrefBrief(date?: string): string {
  return date ? `${CHEMIN_BRIEF}?date=${encodeURIComponent(date)}` : CHEMIN_BRIEF;
}

/** « Brief du 12 oct. 2026 (rejeu) » ; sans date rejouée, le brief est celui du jour. */
export function libelleRejeuBrief(date?: string, langue: Langue = "fr"): string {
  const t = creerTraduire(langue);
  return date
    ? t(
        `Brief du ${formaterDate(date, "UTC", langue)} (rejeu)`,
        `Brief of ${formaterDate(date, "UTC", langue)} (replay)`,
      )
    : t("Brief du jour", "Today's brief");
}

/** Date saisie dans le sélecteur : valide et bornée (2000 à 2100), sinon undefined. */
export function dateSaisieBrief(valeur: string): string | undefined {
  const lu = dateIsoBorneeSchema.safeParse(valeur);
  return lu.success ? lu.data : undefined;
}
