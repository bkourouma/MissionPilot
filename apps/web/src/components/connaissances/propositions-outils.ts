import { creerTraduire, type Langue } from "@missionpilot/shared";

/** Statut d'une proposition d'évolution du standard (valeurs de `propositions_standard.statut`). */
const STATUTS_PROPOSITION: Record<string, { fr: string; en: string }> = {
  proposee: { fr: "proposée", en: "proposed" },
  en_revue: { fr: "en revue", en: "under review" },
  acceptee: { fr: "acceptée", en: "accepted" },
  refusee: { fr: "refusée", en: "refused" },
  publiee: { fr: "publiée", en: "published" },
};

/** Libellé lisible d'un statut de proposition ; une valeur inconnue est rendue telle quelle. */
export function libelleStatutProposition(statut: string, langue: Langue): string {
  const l = Object.hasOwn(STATUTS_PROPOSITION, statut) ? STATUTS_PROPOSITION[statut] : undefined;
  return l ? creerTraduire(langue)(l.fr, l.en) : statut;
}
