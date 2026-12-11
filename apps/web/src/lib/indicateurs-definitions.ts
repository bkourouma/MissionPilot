/** Indicateurs : définitions du PRD (libellé, définition, niveaux, fréquence, droit requis). */
import type { Langue } from "@missionpilot/shared";
import { creerTraduire, traduireValeurs } from "@missionpilot/shared";

// --- Définitions (PRD) ---------------------------------------------------------------------

export type IdIndicateur =
  | "occupation"
  | "facturabilite"
  | "consommation"
  | "ecart"
  | "marge"
  | "realisation"
  | "encours"
  | "delai"
  | "carnet"
  | "jalons"
  | "discipline";

/** Droit qui conditionne la présence de l'indicateur dans la réponse. */
export type DroitIndicateur = "finance" | "montants" | null;

export interface DefinitionIndicateur {
  id: IdIndicateur;
  libelle: string;
  definition: string;
  niveaux: string;
  frequence: string;
  droit: DroitIndicateur;
}

type TextesIndicateur = Pick<
  DefinitionIndicateur,
  "libelle" | "definition" | "niveaux" | "frequence"
>;

/** Textes français des définitions, par identifiant (ordre d'affichage). */
const TEXTES_FR: Record<IdIndicateur, TextesIndicateur> = {
  occupation: {
    libelle: "Taux d'occupation",
    definition: "Jours affectés / jours disponibles",
    niveaux: "Collaborateur, grade, cabinet",
    frequence: "Hebdomadaire",
  },
  facturabilite: {
    libelle: "Taux de facturabilité",
    definition: "Jours facturables réalisés / jours disponibles",
    niveaux: "Collaborateur, grade, cabinet",
    frequence: "Mensuelle",
  },
  consommation: {
    libelle: "Consommation budgétaire",
    definition: "Jours réalisés / jours budgétés",
    niveaux: "Tâche, phase, mission",
    frequence: "Hebdomadaire",
  },
  ecart: {
    libelle: "Écart à terminaison",
    definition: "Atterrissage − budget, en jours et en FCFA",
    niveaux: "Mission, portefeuille d'un directeur",
    frequence: "Hebdomadaire",
  },
  marge: {
    libelle: "Marge de mission",
    definition:
      "(Honoraires − coûts internes − débours non refacturés − sous-traitance) / honoraires",
    niveaux: "Mission, client, type, associé",
    frequence: "Mensuelle",
  },
  realisation: {
    libelle: "Taux de réalisation",
    definition: "Honoraires facturés / valeur des temps au taux standard",
    niveaux: "Mission, associé",
    frequence: "À la clôture",
  },
  encours: {
    libelle: "Encours de production",
    definition: "Valeur des temps réalisés non encore facturés",
    niveaux: "Mission, cabinet",
    frequence: "Mensuelle",
  },
  delai: {
    libelle: "Délai moyen d'encaissement",
    definition: "Jours entre émission et encaissement des factures",
    niveaux: "Client, cabinet",
    frequence: "Mensuelle",
  },
  carnet: {
    libelle: "Carnet de commandes",
    definition: "Honoraires signés restant à produire",
    niveaux: "Cabinet, associé",
    frequence: "Mensuelle",
  },
  jalons: {
    libelle: "Respect des jalons",
    definition: "Jalons tenus / jalons prévus",
    niveaux: "Mission",
    frequence: "Mensuelle",
  },
  discipline: {
    libelle: "Discipline de saisie",
    definition: "Feuilles de temps soumises dans les délais / feuilles attendues",
    niveaux: "Collaborateur, équipe",
    frequence: "Hebdomadaire",
  },
};

const DROITS: Record<IdIndicateur, DroitIndicateur> = {
  occupation: null,
  facturabilite: null,
  consommation: null,
  ecart: null,
  marge: "finance",
  realisation: "finance",
  encours: "finance",
  delai: null,
  carnet: "montants",
  jalons: null,
  discipline: null,
};

export const DEFINITIONS: readonly DefinitionIndicateur[] = (
  Object.keys(TEXTES_FR) as IdIndicateur[]
).map((id) => ({ id, ...TEXTES_FR[id], droit: DROITS[id] }));

export const MESSAGE_RESERVE = "Réservé aux associés et gestionnaires.";

export const MESSAGE_RESERVE_EN = "Reserved for partners and managers.";

/** Textes anglais des définitions (le français est dans `TEXTES_FR`). */
export const DEFINITIONS_EN: Record<IdIndicateur, TextesIndicateur> = {
  occupation: {
    libelle: "Utilization rate",
    definition: "Assigned days / available days",
    niveaux: "Consultant, grade, firm",
    frequence: "Weekly",
  },
  facturabilite: {
    libelle: "Billability rate",
    definition: "Billable days worked / available days",
    niveaux: "Consultant, grade, firm",
    frequence: "Monthly",
  },
  consommation: {
    libelle: "Budget consumption",
    definition: "Days worked / budgeted days",
    niveaux: "Task, phase, engagement",
    frequence: "Weekly",
  },
  ecart: {
    libelle: "Variance at completion",
    definition: "Landing − budget, in days and in FCFA",
    niveaux: "Engagement, director's portfolio",
    frequence: "Weekly",
  },
  marge: {
    libelle: "Engagement margin",
    definition: "(Fees − internal costs − non-rebilled expenses − subcontracting) / fees",
    niveaux: "Engagement, client, type, partner",
    frequence: "Monthly",
  },
  realisation: {
    libelle: "Realization rate",
    definition: "Fees invoiced / value of time at standard rate",
    niveaux: "Engagement, partner",
    frequence: "At close-out",
  },
  encours: {
    libelle: "Work in progress",
    definition: "Value of time worked not yet invoiced",
    niveaux: "Engagement, firm",
    frequence: "Monthly",
  },
  delai: {
    libelle: "Average collection time",
    definition: "Days between invoice issue and payment received",
    niveaux: "Client, firm",
    frequence: "Monthly",
  },
  carnet: {
    libelle: "Order book",
    definition: "Signed fees still to be produced",
    niveaux: "Firm, partner",
    frequence: "Monthly",
  },
  jalons: {
    libelle: "Milestone compliance",
    definition: "Milestones met / milestones planned",
    niveaux: "Engagement",
    frequence: "Monthly",
  },
  discipline: {
    libelle: "Time entry discipline",
    definition: "Timesheets submitted on time / timesheets expected",
    niveaux: "Consultant, team",
    frequence: "Weekly",
  },
};

/** Définition d'un indicateur dans la langue demandée (français : inchangée). */
export function definitionLocalisee(
  d: DefinitionIndicateur,
  langue: Langue = "fr",
): DefinitionIndicateur {
  return { ...d, ...traduireValeurs(langue, TEXTES_FR, DEFINITIONS_EN)[d.id] };
}

export const messageReserve = (langue: Langue = "fr") =>
  creerTraduire(langue)(MESSAGE_RESERVE, MESSAGE_RESERVE_EN);
