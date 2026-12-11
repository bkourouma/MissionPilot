/** Sous-module de `questionnaires.ts` : libellés, statuts et résumés d'un envoi. */
import {
  MODE_QUESTIONNAIRE_LIBELLES,
  MODES_QUESTIONNAIRE,
  type Langue,
  type ModeEnvoiQuestionnaire,
  creerTraduire,
  traduireValeurs,
} from "@missionpilot/shared";
import type { TonaliteStatut } from "../components/ui/BadgeStatut";
import { formaterDate, formaterDateHeure } from "./format";
import {
  type OrigineModele,
  type StatutVersion,
  type StatutEnvoi,
  type StatutReponse,
  type ProgressionReponse,
  type EnvoiResume,
} from "./questionnaires-types";

// --- Libellés ---------------------------------------------------------------------------------

interface Libelle {
  libelle: string;
  /** Libellé anglais (le français reste `libelle`) ; `libelleEn` : paire relevée par l'extracteur. */
  libelleEn?: string;
  tonalite: TonaliteStatut;
}

export const ORIGINE_MODELE: Record<OrigineModele, string> = {
  cabinet: "Créé par le cabinet",
  gabarit: "Copie d'un gabarit CabinetPilot",
  copie: "Copie d'un modèle du cabinet",
};

export const ORIGINE_MODELE_EN: Record<OrigineModele, string> = {
  cabinet: "Created by the firm",
  gabarit: "Copy of a CabinetPilot template",
  copie: "Copy of a firm questionnaire",
};

export const STATUT_VERSION: Record<StatutVersion, Libelle> = {
  brouillon: { libelle: "Brouillon", libelleEn: "Draft", tonalite: "attention" },
  valide: { libelle: "Validée", libelleEn: "Approved", tonalite: "succes" },
};

export const STATUT_ENVOI: Record<StatutEnvoi, Libelle> = {
  brouillon: {
    libelle: "Brouillon, non envoyé",
    libelleEn: "Draft, not sent",
    tonalite: "attention",
  },
  envoye: { libelle: "Envoyé", libelleEn: "Sent", tonalite: "succes" },
  clos: { libelle: "Clos", libelleEn: "Closed", tonalite: "neutre" },
};

export const STATUT_REPONSE: Record<StatutReponse, Libelle> = {
  non_commence: { libelle: "Non commencé", libelleEn: "Not started", tonalite: "neutre" },
  brouillon: { libelle: "En cours de saisie", libelleEn: "In progress", tonalite: "attention" },
  soumise: { libelle: "Soumis", libelleEn: "Submitted", tonalite: "succes" },
};

const inconnu: Libelle = { libelle: "Statut inconnu", tonalite: "neutre" };

/** Libellé d'un statut reçu de l'API ; repli neutre pour une valeur inconnue. */
export function libelleStatut<S extends string>(
  table: Record<S, Libelle>,
  statut: string,
  langue: Langue = "fr",
): Libelle {
  if (!Object.prototype.hasOwnProperty.call(table, statut)) {
    return traduireValeurs(langue, inconnu, { libelle: "Unknown status", tonalite: "neutre" });
  }
  const l = table[statut as S];
  return { ...l, libelle: creerTraduire(langue)(l.libelle, l.libelleEn ?? l.libelle) };
}

export const origineModele = (o: string, langue: Langue = "fr") =>
  Object.prototype.hasOwnProperty.call(ORIGINE_MODELE, o)
    ? creerTraduire(langue)(
        ORIGINE_MODELE[o as OrigineModele],
        ORIGINE_MODELE_EN[o as OrigineModele],
      )
    : creerTraduire(langue)("Origine inconnue", "Unknown origin");

export const MODE_QUESTIONNAIRE_LIBELLES_EN: Record<ModeEnvoiQuestionnaire, string> = {
  individuel: "Individual",
  collectif: "Collective (shared response)",
  par_fonction: "By role",
};

export const libelleMode = (m: string, langue: Langue = "fr") =>
  (MODES_QUESTIONNAIRE as readonly string[]).includes(m)
    ? creerTraduire(langue)(
        MODE_QUESTIONNAIRE_LIBELLES[m as ModeEnvoiQuestionnaire],
        MODE_QUESTIONNAIRE_LIBELLES_EN[m as ModeEnvoiQuestionnaire],
      )
    : m;

export const AIDE_MODE: Record<ModeEnvoiQuestionnaire, string> = {
  individuel: "Chaque répondant remplit son propre questionnaire.",
  collectif:
    "Une seule réponse partagée : les répondants complètent le même questionnaire, verrouillé dès la première soumission.",
  par_fonction:
    "Chaque répondant répond en son nom avec sa fonction (obligatoire) : les écarts entre fonctions ressortent à la lecture.",
};

export const AIDE_MODE_EN: Record<ModeEnvoiQuestionnaire, string> = {
  individuel: "Each respondent fills in their own questionnaire.",
  collectif:
    "A single shared response: respondents complete the same questionnaire, locked on the first submission.",
  par_fonction:
    "Each respondent answers in their own name with their role (required): differences between roles stand out when reading the responses.",
};

export const OPTIONS_MODES = MODES_QUESTIONNAIRE.map((m) => ({
  valeur: m,
  libelle: MODE_QUESTIONNAIRE_LIBELLES[m],
}));

/** Options de mode d'envoi dans la langue demandée. */
export const optionsModes = (langue: Langue = "fr") =>
  MODES_QUESTIONNAIRE.map((m) => ({ valeur: m, libelle: libelleMode(m, langue) }));

/** « 12 / 20 questions obligatoires renseignées ». */
export function texteProgression(p: ProgressionReponse, langue: Langue = "fr"): string {
  const t = creerTraduire(langue);
  if (p.obligatoires_visibles === 0) {
    const n = p.questions_repondues;
    return n > 1
      ? t(
          `${n} réponses, aucune question obligatoire affichée`,
          `${n} answers, no required question shown`,
        )
      : t(
          `${n} réponse, aucune question obligatoire affichée`,
          `${n} answer, no required question shown`,
        );
  }
  return t(
    `${p.obligatoires_repondues} / ${p.obligatoires_visibles} questions obligatoires renseignées`,
    `${p.obligatoires_repondues} / ${p.obligatoires_visibles} required questions answered`,
  );
}

/** « 1 relance » / « 3 relances » / « Aucune relance ». */
export function texteRelances(n: number, langue: Langue = "fr"): string {
  const t = creerTraduire(langue);
  if (n <= 0) return t("Aucune relance", "No reminders");
  return n === 1 ? t("1 relance", "1 reminder") : t(`${n} relances`, `${n} reminders`);
}

/** Suivi d'un envoi dans la liste de la mission : désignés, réponses soumises. */
export function resumeEnvoi(
  e: Pick<EnvoiResume, "statut" | "mode" | "repondants" | "reponses_soumises">,
  langue: Langue = "fr",
): string {
  const t = creerTraduire(langue);
  const r = e.repondants;
  if (e.statut === "brouillon") {
    return r > 1
      ? t(`${r} répondants désignés, non envoyé`, `${r} respondents designated, not sent`)
      : t(`${r} répondant désigné, non envoyé`, `${r} respondent designated, not sent`);
  }
  if (e.mode === "collectif") {
    const etat =
      e.reponses_soumises > 0
        ? t("Réponse partagée soumise", "Shared response submitted")
        : t("Réponse partagée non soumise", "Shared response not submitted");
    const repondants =
      r > 1 ? t(`${r} répondants`, `${r} respondents`) : t(`${r} répondant`, `${r} respondent`);
    return `${etat} · ${repondants}`;
  }
  const n = e.reponses_soumises;
  return n > 1
    ? t(`${n} réponses soumises sur ${r}`, `${n} responses submitted out of ${r}`)
    : t(`${n} réponse soumise sur ${r}`, `${n} response submitted out of ${r}`);
}

/** Dates et relances d'un envoi : « envoyé le …, date limite …, relances automatiques actives ». */
export function datesEnvoi(
  e: Pick<
    EnvoiResume,
    "statut" | "cree_le" | "envoye_le" | "clos_le" | "date_limite" | "relances_auto"
  >,
  langue: Langue = "fr",
): string {
  const t = creerTraduire(langue);
  return [
    e.envoye_le
      ? t(
          `envoyé le ${formaterDateHeure(e.envoye_le, undefined, langue)}`,
          `sent on ${formaterDateHeure(e.envoye_le, undefined, langue)}`,
        )
      : t(
          `créé le ${formaterDateHeure(e.cree_le, undefined, langue)}`,
          `created on ${formaterDateHeure(e.cree_le, undefined, langue)}`,
        ),
    e.date_limite
      ? t(
          `date limite : ${formaterDate(e.date_limite, undefined, langue)}`,
          `due date: ${formaterDate(e.date_limite, undefined, langue)}`,
        )
      : null,
    e.clos_le
      ? t(
          `clos le ${formaterDateHeure(e.clos_le, undefined, langue)}`,
          `closed on ${formaterDateHeure(e.clos_le, undefined, langue)}`,
        )
      : null,
    e.statut === "envoye"
      ? e.relances_auto
        ? t("relances automatiques actives", "automatic reminders on")
        : t("relances automatiques désactivées", "automatic reminders off")
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
}
