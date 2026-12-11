/** Questionnaires du portail : libellés, états affichés, progression et phrase de soumission. */
import { creerTraduire, type Langue, type ModeEnvoiQuestionnaire } from "@missionpilot/shared";
import type { TonaliteStatut } from "../components/ui/BadgeStatut";
import { formaterDateHeure } from "./format";
import {
  echeance,
  type ProgressionPortail,
  type QuestionnairePortail,
} from "./portail-questionnaires-contrats";

// --- Libellés ------------------------------------------------------------------------------

export interface Libelle {
  libelle: string;
  tonalite: TonaliteStatut;
}

const MODES: Record<ModeEnvoiQuestionnaire, string> = {
  individuel: "Réponse individuelle",
  collectif: "Réponse partagée par l'entreprise",
  par_fonction: "Réponse par fonction",
};

const MODES_EN: Record<ModeEnvoiQuestionnaire, string> = {
  individuel: "Individual response",
  collectif: "Response shared by the company",
  par_fonction: "Response by role",
};

/** Mode de réponse, en termes simples pour le client. */
export function libelleMode(
  mode: string,
  fonction: string | null = null,
  langue: Langue = "fr",
): string {
  const t = creerTraduire(langue);
  if (mode === "par_fonction" && fonction) {
    return t(`Réponse en tant que ${fonction}`, `Response as ${fonction}`);
  }
  const m = mode as ModeEnvoiQuestionnaire;
  return t(MODES[m] ?? "Réponse individuelle", MODES_EN[m] ?? "Individual response");
}

/**
 * Le questionnaire accepte-t-il encore une saisie ? (l'API reste seule juge) Avec `aujourdhui`
 * (AAAA-MM-JJ), une date limite passée ferme aussi la saisie.
 */
export function estModifiable(
  q: Pick<QuestionnairePortail, "statut" | "reponse"> &
    Partial<Pick<QuestionnairePortail, "date_limite">>,
  aujourdhui?: string,
): boolean {
  if (q.statut !== "envoye" || q.reponse.statut === "soumise") return false;
  return !(aujourdhui !== undefined && q.date_limite && aujourdhui > q.date_limite);
}

/** Statut affiché d'un questionnaire reçu (liste et en-tête de la page de réponse). */
export function etatQuestionnaire(
  q: Pick<QuestionnairePortail, "statut" | "mode" | "date_limite" | "reponse">,
  aujourdhui: string,
  langue: Langue = "fr",
): Libelle {
  const t = creerTraduire(langue);
  if (q.reponse.statut === "soumise") {
    const partage = q.mode === "collectif" && q.reponse.soumission?.par_moi === false;
    return {
      libelle: partage
        ? t("Envoyé par votre entreprise", "Sent by your company")
        : t("Envoyé", "Sent"),
      tonalite: "succes",
    };
  }
  if (q.statut === "clos") {
    return {
      libelle: t("Clos, plus de réponse possible", "Closed, no more responses"),
      tonalite: "neutre",
    };
  }
  const depassee = echeance(q.date_limite, aujourdhui)?.depassee === true;
  if (q.reponse.statut === "brouillon") {
    return depassee
      ? {
          libelle: t("En cours, date limite dépassée", "In progress, due date passed"),
          tonalite: "danger",
        }
      : { libelle: t("En cours", "In progress"), tonalite: "attention" };
  }
  return depassee
    ? {
        libelle: t("À commencer, date limite dépassée", "To start, due date passed"),
        tonalite: "danger",
      }
    : { libelle: t("À commencer", "To start"), tonalite: "neutre" };
}

/** « 4 questions obligatoires sur 10 renseignées », d'après la progression calculée par l'API. */
export function texteProgression(p: ProgressionPortail, langue: Langue = "fr"): string {
  const t = creerTraduire(langue);
  if (p.obligatoires_visibles === 0) {
    return t("Aucune question obligatoire à renseigner", "No required question to answer");
  }
  const n = p.obligatoires_visibles;
  const r = p.obligatoires_repondues;
  return r > 1
    ? t(
        `${r} questions obligatoires sur ${n} renseignées`,
        `${r} of ${n} required questions answered`,
      )
    : t(
        `${r} question obligatoire sur ${n} renseignée`,
        `${r} of ${n} required questions answered`,
      );
}

/** Pourcentage borné 0..100 pour la barre de progression (valeur de l'API, jamais recalculée). */
export function pourcentageAffiche(p: Pick<ProgressionPortail, "pourcentage">): number {
  const v = Number.isFinite(p.pourcentage) ? Math.trunc(p.pourcentage) : 0;
  return Math.min(100, Math.max(0, v));
}

/** Phrase de soumission : « Vos réponses ont été envoyées le 12 janv. 2027 à 14:05. » */
export function texteSoumission(
  q: Pick<QuestionnairePortail, "mode" | "reponse">,
  fuseau = "Africa/Abidjan",
  langue: Langue = "fr",
): string | null {
  const s = q.reponse.soumission;
  if (q.reponse.statut !== "soumise" || !s) return null;
  const quand = formaterDateHeure(s.le, fuseau, langue);
  const t = creerTraduire(langue);
  if (q.mode === "collectif") {
    return s.par_moi
      ? t(
          `Vous avez envoyé la réponse de votre entreprise le ${quand}.`,
          `You sent your company's response on ${quand}.`,
        )
      : t(
          `Un collègue a envoyé la réponse de votre entreprise le ${quand}.`,
          `A colleague sent your company's response on ${quand}.`,
        );
  }
  return t(`Vos réponses ont été envoyées le ${quand}.`, `Your responses were sent on ${quand}.`);
}
