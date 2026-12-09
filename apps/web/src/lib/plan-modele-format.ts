/** Modèle financier du plan : mise en forme des valeurs des états. */
import type { Langue } from "@missionpilot/shared";
import {
  formaterMontantMineur,
  formaterNombre,
  formaterPourcentage,
  VALEUR_ABSENTE,
  type Devise,
} from "./format";
import { JOURS_EXERCICE } from "./plan-modele-types";
import { creerTraduire } from "@missionpilot/shared";

const NBSP = " ";

export type FormatValeur = "montant" | "pourcentage" | "multiple" | "annees" | "jours";

/** Valeur d'une ligne, mise en forme sans calcul (« — » si absente ou non définie). */
export function formaterValeur(
  format: FormatValeur,
  valeur: number | null | undefined,
  devise: Devise,
  langue: Langue = "fr",
): string {
  if (typeof valeur !== "number" || !Number.isFinite(valeur)) return VALEUR_ABSENTE;
  switch (format) {
    case "montant":
      return formaterMontantMineur(valeur, devise, langue);
    case "pourcentage":
      return formaterPourcentage(valeur, 1, langue);
    case "multiple":
      return formaterNombre(valeur, 2, langue);
    case "annees":
      return `${formaterNombre(valeur, 2, langue)}${NBSP}${Math.abs(valeur) >= 2 ? creerTraduire(langue)("ans", "years") : creerTraduire(langue)("an", "year")}`;
    case "jours": {
      const t = creerTraduire(langue);
      const n = formaterNombre(valeur, 0, langue);
      // Espace insécable écrite dans le littéral (`\u00a0`, et non `${NBSP}`) : le gabarit du catalogue garde
      // l'unité, « {0} jours », au lieu d'un « {0}{1}jours » trop générique.
      return valeur > JOURS_EXERCICE
        ? t(
            `${n}\u00a0jours (non atteint dans l'exercice)`,
            `${n}\u00a0days (not reached within the year)`,
          )
        : t(`${n}\u00a0jours`, `${n}\u00a0days`);
    }
  }
}

/** Taux exprimé en points par le moteur (12 → « 12 % »). */
export function formaterPoints(points: number | null | undefined, langue: Langue = "fr"): string {
  if (typeof points !== "number" || !Number.isFinite(points)) return VALEUR_ABSENTE;
  return `${formaterNombre(points, 2, langue)}${NBSP}%`;
}

/** Nombre signé pour un écart (+5, −2, 0). */
export function formaterSigne(v: number, langue: Langue = "fr"): string {
  return v > 0 ? `+${formaterNombre(v, 2, langue)}` : formaterNombre(v, 2, langue);
}
