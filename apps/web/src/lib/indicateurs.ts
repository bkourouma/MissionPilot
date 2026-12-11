/**
 * Indicateurs de pilotage du cabinet (PRD, table « Indicateurs de pilotage du cabinet ») :
 * logique d'affichage pure, testée dans `indicateurs.test.ts`.
 *
 * AUCUN indicateur n'est calculé ici : chaque valeur vient de `GET /api/indicateurs/cabinet`
 * (moteurs de `@missionpilot/engines`). Ce module choisit le libellé, la mise en forme et le
 * statut d'affichage (comparaison de la valeur servie à des seuils de lecture). Les champs
 * financiers sont ABSENTS de la réponse sans le droit requis : ils restent absents ici.
 *
 * Sous-modules ré-exportés ici : `indicateurs-types` (contrat de l'API), `-definitions`,
 * `-statuts` (seuils et statuts) et `-affichage` (valeurs affichées).
 */
import {
  INDICATEURS_MAX_JOURS,
  NIVEAUX_INDICATEURS,
  type Langue,
  type NiveauIndicateurs,
  creerTraduire,
} from "@missionpilot/shared";
import { aujourdhui, lirePeriode, type Periode } from "./periode";
import { ajouterJoursIso, lundiDe } from "./semaine";
import { statutEcart, type StatutAffiche } from "./indicateurs-statuts";
import type { ElementMission } from "./indicateurs-types";

export * from "./indicateurs-types";
export * from "./indicateurs-definitions";
export * from "./indicateurs-statuts";
export * from "./indicateurs-affichage";

// --- Alertes de dérive (parcours C) --------------------------------------------------------

export interface AlerteDerive {
  mission_id: string;
  intitule: string;
  ecart_jours: number;
  ecart_relatif: number | null;
  jours_budget: number;
  jours_atterrissage: number;
  statut: StatutAffiche;
}

/**
 * Missions dont l'atterrissage (servi par l'API) dépasse le budget, les plus fortes dérives
 * d'abord. Lecture d'une réponse de niveau « mission ».
 */
export function alertesDerive(
  elements: readonly ElementMission[],
  langue: Langue = "fr",
): AlerteDerive[] {
  return elements
    .filter((m) => m.ecart_terminaison.jours > 0)
    .map((m) => ({
      mission_id: m.mission_id,
      intitule: m.intitule,
      ecart_jours: m.ecart_terminaison.jours,
      ecart_relatif: m.ecart_terminaison.relatif_jours,
      jours_budget: m.jours_budget,
      jours_atterrissage: m.jours_atterrissage,
      statut: statutEcart(m.ecart_terminaison.relatif_jours, m.ecart_terminaison.jours, langue),
    }))
    .sort(
      (a, b) =>
        (b.ecart_relatif ?? Number.POSITIVE_INFINITY) -
          (a.ecart_relatif ?? Number.POSITIVE_INFINITY) || b.ecart_jours - a.ecart_jours,
    );
}

// --- Filtres -------------------------------------------------------------------------------

/** Niveaux de lecture proposés à l'écran (PRD : cabinet, associé/directeur, grade, collaborateur). */
export const NIVEAU_LIBELLES: Record<NiveauIndicateurs, string> = {
  cabinet: "Cabinet",
  associe: "Associé ou directeur de mission",
  grade: "Grade",
  collaborateur: "Collaborateur",
  mission: "Mission",
  client: "Client",
};

export const NIVEAU_LIBELLES_EN: Record<NiveauIndicateurs, string> = {
  cabinet: "Firm",
  associe: "Partner or engagement director",
  grade: "Grade",
  collaborateur: "Consultant",
  mission: "Engagement",
  client: "Client",
};

export const OPTIONS_NIVEAUX = NIVEAUX_INDICATEURS.map((n) => ({
  valeur: n,
  libelle: NIVEAU_LIBELLES[n],
}));

/** Niveaux de lecture proposés, dans la langue demandée. */
export const optionsNiveaux = (langue: Langue = "fr") =>
  NIVEAUX_INDICATEURS.map((n) => ({
    valeur: n,
    libelle: creerTraduire(langue)(NIVEAU_LIBELLES[n], NIVEAU_LIBELLES_EN[n]),
  }));

export interface FiltresIndicateurs extends Periode {
  niveau: NiveauIndicateurs;
  corrigee: boolean;
}

const un = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/**
 * Période par défaut : semaine ISO en cours, du lundi au dimanche (tableau de bord et
 * /indicateurs).
 */
export function periodeParDefaut(jour: string = aujourdhui()): Periode {
  const lundi = lundiDe(jour);
  return { du: lundi, au: ajouterJoursIso(lundi, 6) };
}

/** Date d'évaluation des jalons et des feuilles : fin de période, jamais après aujourd'hui. */
export function dateReferenceIndicateurs(p: Periode, jour: string = aujourdhui()): string {
  return p.au < jour ? p.au : jour;
}

/** Lien vers /indicateurs qui garde la période affichée (et le niveau, s'il est donné). */
export function lienIndicateurs(p: Periode, niveau?: NiveauIndicateurs): string {
  const requete = new URLSearchParams({ du: p.du, au: p.au });
  if (niveau) requete.set("niveau", niveau);
  return `/indicateurs?${requete.toString()}`;
}

export function lireFiltresIndicateurs(
  p: Record<string, string | string[] | undefined>,
  jour: string = aujourdhui(),
): FiltresIndicateurs {
  const n = un(p.niveau);
  const periode = lirePeriode(p, periodeParDefaut(jour), INDICATEURS_MAX_JOURS);
  return {
    ...periode,
    niveau: (NIVEAUX_INDICATEURS as readonly string[]).includes(n)
      ? (n as NiveauIndicateurs)
      : "cabinet",
  };
}

/** Requête de l'API des indicateurs ; `date_reference` n'y figure que s'il est fourni. */
export function requeteIndicateurs(
  f: Periode & { niveau: NiveauIndicateurs; date_reference?: string },
): string {
  const requete = new URLSearchParams({ du: f.du, au: f.au, niveau: f.niveau });
  if (f.date_reference) requete.set("date_reference", f.date_reference);
  return requete.toString();
}
