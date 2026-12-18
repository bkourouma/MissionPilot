/** Modèle financier du plan : forme des lignes des états et accesseurs des exercices. */
import type { Langue } from "@missionpilot/shared";
import type { FormatValeur } from "./plan-modele-format";
import type { ExercicePlan } from "./plan-modele-types";
import { creerTraduire, traduireValeurs } from "@missionpilot/shared";

export interface LigneEtat {
  cle: string;
  libelle: string;
  /** Libellé anglais (le français reste la référence). */
  libelleEn?: string;
  /** Code de poste SYSCOHADA révisé, INDICATIF. */
  code: string | null;
  format: FormatValeur;
  /** Solde ou total mis en évidence. */
  total?: boolean;
  /** Intertitre affiché avant la ligne (Actif, Passif…). */
  groupe?: string;
  groupeEn?: string;
  valeur: (a: ExercicePlan) => number | null;
}

export interface EtatFinancier {
  cle: "compte_resultat" | "bilan" | "flux_tresorerie" | "indicateurs";
  titre: string;
  titreEn?: string;
  lignes: readonly LigneEtat[];
}

export const libelleLigne = (l: LigneEtat, langue: Langue = "fr") =>
  creerTraduire(langue)(l.libelle, l.libelleEn ?? l.libelle);
export const groupeLigne = (l: LigneEtat, langue: Langue = "fr") =>
  traduireValeurs(langue, l.groupe, l.groupeEn ?? l.groupe);
export const titreEtat = (e: EtatFinancier, langue: Langue = "fr") =>
  creerTraduire(langue)(e.titre, e.titreEn ?? e.titre);

export const cr = (a: ExercicePlan) => a.compteResultat;
export const bi = (a: ExercicePlan) => a.bilan;
export const fl = (a: ExercicePlan) => a.fluxTresorerie;
export const ind = (a: ExercicePlan) => a.indicateurs;
