/**
 * Redressement, onglet « Clôture » (RED-08) : chemins d'API, libellés, textes fixes, mise en forme
 * des valeurs du bilan et messages d'erreur. Logique pure, testée dans `redressement-cloture.test.ts`.
 *
 * Aucun calcul métier : toutes les valeurs du bilan (points de base, jours, unités mineures,
 * dixièmes de point, variations signées) sortent du moteur et sont seulement mises en forme ici.
 * Aucun texte ne qualifie juridiquement la situation du client : une évolution est un constat sur
 * un écart entre l'état d'ouverture et l'état de fin.
 */
import {
  creerTraduire,
  type Langue,
  RED_CHANGEMENT_CLASSE_LIBELLES,
  RED_CONTROLES_CLOTURE,
  RED_EVOLUTION_CLOTURE_LIBELLES,
  RED_RATIO_LIBELLES,
  RED_STATUT_CLOTURE_LIBELLES,
  RED_STATUT_RENOTATION_LIBELLES,
  type RedChangementClasse,
  type RedCleRatio,
  type RedEvolutionCloture,
  type RedStatutCloture,
  type RedStatutReNotation,
  type RedVoyant,
} from "@missionpilot/shared";
import type { TonaliteStatut } from "../components/ui/BadgeStatut";
import { ErreurApi } from "./api";
import { formaterMontantMineur, formaterNombre, VALEUR_ABSENTE, type Devise } from "./format";
import { FORME_RATIO, libelleVoyant, messageRedressement } from "./redressement";

const enc = encodeURIComponent;

// --- Chemins d'API ----------------------------------------------------------------------------------

export const cheminClotures = (dossierId: string) =>
  `/api/redressement/dossiers/${enc(dossierId)}/clotures`;
export const cheminCloture = (id: string) => `/api/redressement/clotures/${enc(id)}`;
export const cheminValidationCloture = (id: string) => `${cheminCloture(id)}/validation`;
export const cheminRapportsCloture = (id: string) => `${cheminCloture(id)}/rapports`;

export const FORMATS_RAPPORT_CLOTURE = ["pdf", "docx"] as const;
export type FormatRapportCloture = (typeof FORMATS_RAPPORT_CLOTURE)[number];
export const FORMAT_RAPPORT_CLOTURE_LIBELLES: Record<FormatRapportCloture, string> = {
  pdf: "PDF",
  docx: "Word",
};

export const cheminGenerationRapportCloture = (id: string, format: FormatRapportCloture) =>
  `${cheminRapportsCloture(id)}?format=${format}`;

/** Réponse de la génération d'un rapport de clôture. */
export interface RapportClotureCree {
  rapport: { id: string; format: FormatRapportCloture; statut: "brouillon" | "valide" };
  fichier: { id: string; nom: string; type_mime: string; taille: number };
}

// --- Textes fixes -----------------------------------------------------------------------------------

export const TEXTE_CLOTURE_INTRO =
  "Le bilan de clôture compare l'état du dossier à l'ouverture et à la fin. Il est construit par le serveur à partir des calculs du dossier ; seul le directeur de la mission le valide, et un bilan validé est figé.";
export const TEXTE_CLOTURE_AUCUN =
  "Aucun bilan de clôture pour l'instant. Établissez-en un depuis l'état courant du dossier : les contrôles de complétude indiqueront ce qu'il reste à renseigner.";
export const TEXTE_CLOTURE_EVOLUTION =
  "Une évolution est un constat sur l'écart entre l'ouverture et la fin ; elle ne qualifie pas la situation du client.";
export const TEXTE_CLOTURE_VALIDE =
  "Bilan validé : il est figé. Les rapports de clôture se génèrent à partir de cette version.";
export const TEXTE_CLOTURE_RAPPORT_NON_VALIDE =
  "Le rapport de clôture se génère seulement à partir d'un bilan validé.";
export const TEXTE_CLOTURE_RAPPORT_CLOTUREE =
  "La mission est clôturée : la génération est désactivée. Les rapports déjà générés restent téléchargeables.";
export const TEXTE_CLOTURE_PERIMEE =
  "Le dossier a changé depuis la construction de ce bilan : il ne peut plus être validé.";
export const TEXTE_CLOTURE_LECTURE_SEULE =
  "Lecture seule : le bilan se construit tant que le dossier n'est pas clos.";
export const TEXTE_RENOTATION_NON_COMPARABLE =
  "La comparaison suppose deux versions publiées de la notation de la mission : sans elles, aucun écart n'est affiché.";

/** Textes fixes de l'onglet, dans la langue demandée (le français reste celui des constantes). */
export function textesCloture(langue: Langue = "fr") {
  const t = creerTraduire(langue);
  return {
    intro: t(
      TEXTE_CLOTURE_INTRO,
      "The close-out review compares the state of the file at opening and at the end. It is built by the server from the file's computations; only the engagement director approves it, and an approved review is frozen.",
    ),
    aucun: t(
      TEXTE_CLOTURE_AUCUN,
      "No close-out review yet. Create one from the current state of the file: the completeness checks will show what is still to be filled in.",
    ),
    evolution: t(
      TEXTE_CLOTURE_EVOLUTION,
      "A change is an observation on the gap between opening and end; it does not characterize the client's situation.",
    ),
    valide: t(
      TEXTE_CLOTURE_VALIDE,
      "Review approved: it is frozen. Close-out reports are generated from this version.",
    ),
    rapportNonValide: t(
      TEXTE_CLOTURE_RAPPORT_NON_VALIDE,
      "The close-out report can only be generated from an approved review.",
    ),
    rapportCloturee: t(
      TEXTE_CLOTURE_RAPPORT_CLOTUREE,
      "The engagement is closed: generation is disabled. Reports already generated remain available for download.",
    ),
    perimee: t(
      TEXTE_CLOTURE_PERIMEE,
      "The file has changed since this review was built: it can no longer be approved.",
    ),
    lectureSeule: t(
      TEXTE_CLOTURE_LECTURE_SEULE,
      "Read-only: the review can be built as long as the file is not closed.",
    ),
    renotationNonComparable: t(
      TEXTE_RENOTATION_NON_COMPARABLE,
      "The comparison requires two published versions of the engagement's rating: without them, no gap is shown.",
    ),
  };
}

const STATUT_CLOTURE_EN: Record<RedStatutCloture, string> = {
  brouillon: "Draft",
  valide: "Approved",
};
const EVOLUTION_EN: Record<RedEvolutionCloture, string> = {
  amelioration: "Improvement",
  degradation: "Deterioration",
  stable: "Stable",
  non_comparable: "Not comparable",
};
const CHANGEMENT_CLASSE_EN: Record<RedChangementClasse, string> = {
  amelioration: "Class improved",
  degradation: "Class lowered",
  inchangee: "Class unchanged",
  non_comparable: "Not comparable",
};
const STATUT_RENOTATION_EN: Record<RedStatutReNotation, string> = {
  compare: "Two published versions compared",
  une_seule_version: "Only one published version: no comparison",
  aucune_version_publiee: "No published version of the rating",
};
/**
 * Libellés des contrôles de complétude, en deux versions. Le français reprend mot pour mot
 * `RED_CONTROLES_CLOTURE` (garde : `i18n-recette-r7.test.ts`) : c'est lui, extrait au catalogue, qui
 * sert de clé à l'espagnol et à l'arabe ; le texte affiché en français reste celui du partagé.
 */
const CONTROLES_TRADUITS: Record<string, { fr: string; en: string }> = {
  ratios_fin: {
    fr: "Au moins un exercice financier accepté (état de fin)",
    en: "At least one accepted fiscal year (end state)",
  },
  alerte_fin: {
    fr: "Un score d'alerte calculé (état de fin)",
    en: "A computed alert score (end state)",
  },
  urgence_fin: {
    fr: "Une évaluation d'urgence enregistrée (état de fin)",
    en: "A recorded urgency assessment (end state)",
  },
  tresorerie_fin: {
    fr: "Une prévision de trésorerie à 13 semaines (état de fin)",
    en: "A 13-week cash forecast (end state)",
  },
  plan_present: { fr: "Un plan avec au moins une action", en: "A plan with at least one action" },
  causes_validees: {
    fr: "Une cartographie des causes racines validée par un consultant",
    en: "A root-cause map approved by a consultant",
  },
  ouverture_comparable: {
    fr: "Un état d'ouverture distinct de l'état de fin (ratios, alerte, urgence)",
    en: "An opening state distinct from the end state (ratios, alert, urgency)",
  },
  creanciers_saisis: { fr: "Des créanciers renseignés", en: "Creditors entered" },
  checklists_saisies: { fr: "Des check-lists renseignées", en: "Checklists filled in" },
  covenants_definis: { fr: "Des covenants définis", en: "Covenants defined" },
  notation_comparable: {
    fr: "Deux versions publiées de la notation de la mission",
    en: "Two published versions of the engagement rating",
  },
};
const RATIO_EN: Record<string, string> = {
  liquidite_generale: "Current ratio",
  liquidite_reduite: "Quick ratio",
  liquidite_immediate: "Cash ratio",
  autonomie_financiere: "Financial autonomy",
  solvabilite_generale: "General solvency",
  endettement: "Debt ratio",
  marge_brute: "Gross margin",
  marge_nette: "Net margin",
  couverture_charges_financieres: "Financial charges coverage",
  bfr_jours: "Working capital need in days of revenue",
};

export const libelleStatutCloture = (s: RedStatutCloture, langue: Langue = "fr") =>
  creerTraduire(langue)(RED_STATUT_CLOTURE_LIBELLES[s] ?? s, STATUT_CLOTURE_EN[s] ?? s);
export const libelleEvolution = (e: RedEvolutionCloture, langue: Langue = "fr") =>
  creerTraduire(langue)(RED_EVOLUTION_CLOTURE_LIBELLES[e] ?? e, EVOLUTION_EN[e] ?? e);
export const libelleChangementClasse = (c: RedChangementClasse, langue: Langue = "fr") =>
  creerTraduire(langue)(RED_CHANGEMENT_CLASSE_LIBELLES[c] ?? c, CHANGEMENT_CLASSE_EN[c] ?? c);
export const libelleStatutReNotation = (s: RedStatutReNotation, langue: Langue = "fr") =>
  creerTraduire(langue)(RED_STATUT_RENOTATION_LIBELLES[s] ?? s, STATUT_RENOTATION_EN[s] ?? s);

/** Libellé d'un code de contrôle (repli : le code lui-même). */
export function libelleControle(code: string, langue: Langue = "fr"): string {
  return creerTraduire(langue)(
    RED_CONTROLES_CLOTURE.find((c) => c.code === code)?.libelle ?? code,
    CONTROLES_TRADUITS[code]?.en ?? code,
  );
}

export function tonaliteStatutCloture(s: RedStatutCloture): TonaliteStatut {
  return s === "valide" ? "succes" : "neutre";
}

/** Une dégradation est signalée en « attention » : c'est un constat, pas un état de gravité. */
export function tonaliteEvolution(e: RedEvolutionCloture | RedChangementClasse): TonaliteStatut {
  if (e === "amelioration") return "succes";
  if (e === "degradation") return "attention";
  return "neutre";
}

// --- Mise en forme des valeurs du bilan -------------------------------------------------------------

const avecSigne = (texte: string, n: number) => (n > 0 ? `+${texte}` : texte);

/** Variation d'un score ou d'un compte : « +5 », « -3 », « 0 » ; `null` → « — ». */
export function formaterVariationEntier(
  n: number | null | undefined,
  langue: Langue = "fr",
): string {
  if (typeof n !== "number" || !Number.isFinite(n)) return VALEUR_ABSENTE;
  return avecSigne(formaterNombre(n, 0, langue), n);
}

/** Variation de points d'alerte : « +5 points ». */
export function formaterVariationPoints(
  n: number | null | undefined,
  langue: Langue = "fr",
): string {
  if (typeof n !== "number" || !Number.isFinite(n)) return VALEUR_ABSENTE;
  const t = creerTraduire(langue);
  const v = formaterVariationEntier(n, langue);
  // Singulier français jusqu'à 1 en valeur absolue ; l'anglais dit toujours « points ».
  return Math.abs(n) > 1 ? t(`${v} points`, `${v} points`) : t(`${v} point`, `${v} points`);
}

/**
 * Variation d'un ratio entre l'ouverture et la fin (points de base du moteur) :
 * pourcentages en POINTS de pourcentage (250 → « +2,50 points »), rapports en écart de rapport
 * (2500 → « +0,25 »), BFR en jours.
 */
export function formaterVariationRatio(
  cle: RedCleRatio,
  variation: number | null | undefined,
  langue: Langue = "fr",
): string {
  if (typeof variation !== "number" || !Number.isFinite(variation)) return VALEUR_ABSENTE;
  const forme = FORME_RATIO[cle];
  const t = creerTraduire(langue);
  // Valeur et unité dans une même phrase : l'espagnol et l'arabe traduisent l'unité (« días »).
  if (forme === "jours") {
    const v = avecSigne(formaterNombre(variation, 0, langue), variation);
    return Math.abs(variation) > 1 ? t(`${v} jours`, `${v} days`) : t(`${v} jour`, `${v} day`);
  }
  if (forme === "pourcentage") {
    const v = avecSigne(formaterNombre(variation / 100, 2, langue), variation);
    return t(`${v} points`, `${v} points`);
  }
  return avecSigne(formaterNombre(variation / 10_000, 2, langue), variation);
}

export const libelleRatioCloture = (cle: RedCleRatio, langue: Langue = "fr") =>
  creerTraduire(langue)(RED_RATIO_LIBELLES[cle] ?? cle, RATIO_EN[cle] ?? cle);

/** Montant signé en unités mineures : « +1 500 000 FCFA ». */
export function formaterVariationMontant(
  n: number | null | undefined,
  devise: Devise,
  langue: Langue = "fr",
): string {
  if (typeof n !== "number" || !Number.isFinite(n)) return VALEUR_ABSENTE;
  return avecSigne(formaterMontantMineur(n, devise, langue), n);
}

/** Score de notation en dixièmes de point : 75 → « 7,5 » ; `null` → « — ». */
export function formaterScoreDixiemes(d: number | null | undefined, langue: Langue = "fr"): string {
  if (typeof d !== "number" || !Number.isFinite(d)) return VALEUR_ABSENTE;
  return formaterNombre(d / 10, 1, langue);
}

export function formaterEcartDixiemes(d: number | null | undefined, langue: Langue = "fr"): string {
  if (typeof d !== "number" || !Number.isFinite(d)) return VALEUR_ABSENTE;
  return avecSigne(formaterNombre(d / 10, 1, langue), d);
}

/**
 * État d'urgence d'un instant du bilan : « Rouge, 2 domaines critiques ». Une phrase par nombre :
 * le pluriel collé au gabarit (« critical areas ») n'était pas extrait et restait anglais en es / ar.
 */
export function libelleUrgenceCloture(
  u: { voyant: RedVoyant; domaines_rouges: number },
  langue: Langue = "fr",
): string {
  const t = creerTraduire(langue);
  const voyant = libelleVoyant(u.voyant, langue);
  const nb = formaterNombre(u.domaines_rouges, 0, langue);
  return u.domaines_rouges > 1
    ? t(`${voyant}, ${nb} domaines critiques`, `${voyant}, ${nb} critical areas`)
    : t(`${voyant}, ${nb} domaine critique`, `${voyant}, ${nb} critical area`);
}

/** « Semaine 4 » ou « Aucune » pour la première semaine de tension. */
export function libelleSemaineTension(s: number | null | undefined, langue: Langue = "fr"): string {
  return creerTraduire(langue)(
    typeof s === "number" ? `semaine ${s}` : "aucune",
    typeof s === "number" ? `week ${s}` : "none",
  );
}

/** « 3 sur 8 » : décompte déjà calculé par le serveur. */
export const libelleSurTotal = (n: number, total: number, langue: Langue = "fr") =>
  `${formaterNombre(n, 0, langue)} ${creerTraduire(langue)("sur", "of")} ${formaterNombre(total, 0, langue)}`;

// --- Messages d'erreur ------------------------------------------------------------------------------

export function manquantsDe(details: unknown): string[] {
  if (typeof details !== "object" || details === null) return [];
  const m = (details as { manquants?: unknown }).manquants;
  return Array.isArray(m) ? m.filter((x): x is string => typeof x === "string") : [];
}

/** « Contrôles à satisfaire : Un plan avec au moins une action ; … ». */
export function messageClotureIncomplete(
  manquants: readonly string[],
  langue: Langue = "fr",
): string {
  const t = creerTraduire(langue);
  if (manquants.length === 0)
    return t(
      "Le bilan est incomplet : des contrôles bloquants restent à satisfaire.",
      "The review is incomplete: blocking checks remain to be satisfied.",
    );
  // Séparateur de liste : espace avant le point-virgule en français seulement (typographie).
  const liste = manquants
    .map((m) => libelleControle(m, langue))
    .join(langue === "fr" ? " ; " : "; ");
  return t(
    `Le bilan est incomplet. Contrôles bloquants à satisfaire : ${liste}.`,
    `The review is incomplete. Blocking checks to satisfy: ${liste}.`,
  );
}

/** Vrai quand le bilan ne reflète plus l'état du dossier (il faut en établir un nouveau). */
export const clotureEstPerimee = (e: unknown) =>
  e instanceof ErreurApi && e.code === "RED_CLOTURE_PERIMEE";

/**
 * Message affichable (français) d'une action sur le bilan. Les refus de l'API (403, 409, 429) sont
 * déjà en français et s'affichent tels quels, sauf l'incomplétude, détaillée par contrôle.
 */
export function messageCloture(e: unknown, langue: Langue = "fr"): string {
  if (e instanceof ErreurApi) {
    if (e.code === "RED_CLOTURE_INCOMPLETE")
      return messageClotureIncomplete(manquantsDe(e.details), langue);
    if (e.code === "RED_CLOTURE_PERIMEE")
      return `${textesCloture(langue).perimee} ${e.message}`.trim();
  }
  return messageRedressement(e, langue);
}
