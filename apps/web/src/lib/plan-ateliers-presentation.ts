/** Ateliers stratégiques (PLA-15) : libellés, présentation des centièmes du moteur et droits d'affichage. */
import {
  METHODE_ATELIER_LIBELLES,
  OPTIONS_ATELIER_MIN,
  STATUT_ATELIER_LIBELLES,
  aPermission,
  creerTraduire,
  type Langue,
  type MethodeAtelier,
  type Role,
  type StatutAtelier,
  traduireValeurs,
} from "@missionpilot/shared";
import type { TonaliteStatut } from "../components/ui/BadgeStatut";
import { formaterNombre } from "./format";
import type { DroitsPlan } from "./plan-strategique";
import type { AtelierDetail, ParticipationAtelier } from "./plan-ateliers-types";

/* ----- Présentation ----- */

export const TONALITE_STATUT_ATELIER: Record<StatutAtelier, TonaliteStatut> = {
  brouillon: "neutre",
  ouvert: "succes",
  clos: "neutre",
};
export const STATUT_ATELIER_LIBELLES_EN: Record<StatutAtelier, string> = {
  brouillon: "Draft",
  ouvert: "Open",
  clos: "Closed",
};
export const libelleStatutAtelier = (s: string, langue: Langue = "fr") =>
  creerTraduire(langue)(
    STATUT_ATELIER_LIBELLES[s as StatutAtelier],
    STATUT_ATELIER_LIBELLES_EN[s as StatutAtelier],
  ) ?? "—";
export const METHODE_ATELIER_LIBELLES_EN: Record<MethodeAtelier, string> = {
  vote: "Point voting",
  priorisation: "Ranking",
  matrice: "Impact / effort matrix",
};
export const libelleMethode = (m: string, langue: Langue = "fr") =>
  creerTraduire(langue)(
    METHODE_ATELIER_LIBELLES[m as MethodeAtelier],
    METHODE_ATELIER_LIBELLES_EN[m as MethodeAtelier],
  ) ?? m;

export const QUADRANT_LIBELLES: Record<string, string> = {
  gains_rapides: "Gains rapides",
  projets_majeurs: "Projets majeurs",
  complements: "Compléments",
  a_ecarter: "À écarter",
};
export const QUADRANT_LIBELLES_EN: Record<string, string> = {
  gains_rapides: "Quick wins",
  projets_majeurs: "Major projects",
  complements: "Fill-ins",
  a_ecarter: "To drop",
};
export const libelleQuadrant = (q: string | null, langue: Langue = "fr") => {
  if (q === null) return creerTraduire(langue)("Non placée", "Not placed");
  return traduireValeurs(langue, QUADRANT_LIBELLES, QUADRANT_LIBELLES_EN)[q] ?? q;
};

/** Centièmes de pourcent du moteur → « 66,67 % » (présentation seule). */
export function formaterTauxCentiemes(n: number | null | undefined, langue: Langue = "fr"): string {
  return n === null || n === undefined
    ? "—"
    : `${formaterNombre(n / 100, 2, langue)}${langue !== "fr" ? "%" : " %"}`;
}

/** Centièmes du moteur (moyenne, rang moyen) → « 4,00 » (présentation seule). */
export function formaterCentiemes(n: number | null | undefined, langue: Langue = "fr"): string {
  return n === null || n === undefined ? "—" : formaterNombre(n / 100, 2, langue);
}

/** Phrase de participation pendant l'atelier. */
export function phraseParticipation(p: ParticipationAtelier, langue: Langue = "fr"): string {
  if (langue !== "fr") {
    if (p.ayant_contribue === null)
      return `${p.invites} ${p.invites > 1 ? "people" : "person"} invited.`;
    return `${p.ayant_contribue} ${p.ayant_contribue > 1 ? "participants" : "participant"} out of ${p.invites} invited (${formaterTauxCentiemes(p.taux_centiemes_pourcent, langue)}).`;
  }
  if (p.ayant_contribue === null)
    return `${p.invites} personne${p.invites > 1 ? "s" : ""} invitée${p.invites > 1 ? "s" : ""}.`;
  return `${p.ayant_contribue} participant${p.ayant_contribue > 1 ? "s" : ""} sur ${p.invites} invité${p.invites > 1 ? "s" : ""} (${formaterTauxCentiemes(p.taux_centiemes_pourcent)}).`;
}

export const libelleOption = (
  options: readonly { id: string; libelle: string }[],
  id: string,
  langue: Langue = "fr",
) =>
  options.find((o) => o.id === id)?.libelle ??
  creerTraduire(langue)("Option retirée", "Option removed");

/** Lignes d'un tableau de résultats, dans l'ordre des rangs (le moteur a déjà tranché les égalités). */
export function lignesParRang<T extends { rang: number }>(lignes: readonly T[]): T[] {
  return [...lignes].sort((a, b) => a.rang - b.rang);
}

/* ----- Droits d'affichage (l'API décide) ----- */

export interface DroitsAtelier {
  lire: boolean;
  /** Créer, modifier, ouvrir, clore, inviter un membre du cabinet. */
  ecrire: boolean;
  /** Inviter un dirigeant du client. */
  inviterClient: boolean;
  /** Générer la synthèse IA d'un atelier clos. */
  synthese: boolean;
  /** La mission est clôturée : tout est en lecture seule. */
  cloturee: boolean;
}

export function droitsAtelier(roles: readonly Role[], droitsPlan: DroitsPlan): DroitsAtelier {
  return {
    lire: aPermission(roles, "plan.lire"),
    ecrire: droitsPlan.rediger,
    inviterClient: droitsPlan.rediger && aPermission(roles, "portail.gerer"),
    synthese: droitsPlan.rediger && aPermission(roles, "ia.utiliser"),
    cloturee: droitsPlan.cloturee,
  };
}

/** Le membre du cabinet est-il invité à cet atelier (et l'atelier ouvert) ? */
export function peutContribuerCabinet(
  a: Pick<AtelierDetail, "statut" | "participants">,
  moi: string,
) {
  return a.statut === "ouvert" && a.participants.some((p) => p.utilisateur_id === moi);
}

/** Pourquoi « Ouvrir » n'est pas proposé (null s'il l'est). */
export function raisonOuvertureImpossible(
  a: Pick<AtelierDetail, "statut" | "options" | "participants">,
  langue: Langue = "fr",
): string | null {
  const t = creerTraduire(langue);
  if (a.statut !== "brouillon")
    return t("Seul un atelier en brouillon s'ouvre.", "Only a draft workshop can be opened.");
  if (a.options.length < OPTIONS_ATELIER_MIN)
    return t("Ajoutez au moins deux options.", "Add at least two options.");
  if (a.participants.length < 1)
    return t("Invitez au moins un participant.", "Invite at least one participant.");
  return null;
}
