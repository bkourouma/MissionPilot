/** Sous-module de `questionnaires-definition.ts` : contrôle de forme local et localisation des anomalies. */
import {
  definitionQuestionnaireSchema,
  type Langue,
  creerTraduire,
  traduireValeurs,
} from "@missionpilot/shared";
import { tronquer } from "./questionnaires-definition-utilitaires";
import {
  type Definition,
  type Section,
  type Question,
  type Anomalie,
} from "./questionnaires-definition-socle";

// --- Contrôle de forme local --------------------------------------------------------------------

type Probleme = NonNullable<
  ReturnType<typeof definitionQuestionnaireSchema.safeParse>["error"]
>["issues"][number];

/** ["sections", 0, "questions", 2, "libelle"] → « sections[0].questions[2].libelle ». */
export function cheminDepuisSegments(segments: readonly (string | number)[]): string {
  return segments.reduce<string>(
    (acc, s) => (typeof s === "number" ? `${acc}[${s}]` : acc === "" ? s : `${acc}.${s}`),
    "",
  );
}

/** Tableau vide ou trop court, selon le nom du tableau : code et message dans les deux langues. */
const TABLEAUX: Record<string, { code: string; fr: string; en: string }> = {
  sections: {
    code: "SECTIONS_VIDES",
    fr: "Le questionnaire doit contenir au moins une section.",
    en: "The questionnaire must contain at least one section.",
  },
  questions: {
    code: "QUESTIONS_VIDES",
    fr: "La section doit contenir au moins une question.",
    en: "The section must contain at least one question.",
  },
  options: {
    code: "OPTIONS_INSUFFISANTES",
    fr: "Au moins deux options sont attendues.",
    en: "At least two options are expected.",
  },
  libelles: {
    code: "ECHELLE_INVALIDE",
    fr: "Chaque niveau de l'échelle doit avoir un libellé.",
    en: "Each level of the scale must have a label.",
  },
  conditions: {
    code: "CONDITION_VIDE",
    fr: "La combinaison doit contenir au moins une condition.",
    en: "The combination must contain at least one condition.",
  },
  valeurs: {
    code: "CONDITION_VIDE",
    fr: "Choisissez au moins une valeur.",
    en: "Choose at least one value.",
  },
};

function traduire(p: Probleme, langue: Langue = "fr"): [code: string, message: string] {
  const t = creerTraduire(langue);
  const dernier = [...p.path].reverse().find((s) => typeof s === "string") as string | undefined;
  switch (p.code) {
    case "too_small": {
      if (p.type === "string")
        return ["LIBELLE_VIDE", t("Ce texte est obligatoire.", "This text is required.")];
      if (p.type === "array") {
        const tableau = Object.hasOwn(TABLEAUX, dernier ?? "")
          ? TABLEAUX[dernier ?? ""]
          : undefined;
        if (tableau) return [tableau.code, t(tableau.fr, tableau.en)];
        const minimum = String(p.minimum);
        return ["TROP_COURT", t(`Au moins ${minimum} éléments.`, `At least ${minimum} items.`)];
      }
      const minimum = String(p.minimum);
      return [
        "VALEUR_HORS_BORNES",
        t(`La valeur doit être au moins ${minimum}.`, `The value must be at least ${minimum}.`),
      ];
    }
    case "too_big": {
      const maximum = String(p.maximum);
      if (p.type === "string")
        return [
          "TEXTE_TROP_LONG",
          t(`${maximum} caractères au plus.`, `${maximum} characters at most.`),
        ];
      if (p.type === "array")
        return ["TROP_D_ELEMENTS", t(`${maximum} éléments au plus.`, `${maximum} items at most.`)];
      return [
        "VALEUR_HORS_BORNES",
        t(`La valeur doit être au plus ${maximum}.`, `The value must be at most ${maximum}.`),
      ];
    }
    case "invalid_string":
      if (dernier === "min" || dernier === "max" || dernier === "valeur") {
        return [
          "DATE_INVALIDE",
          t("Date au format AAAA-MM-JJ attendue.", "Date in YYYY-MM-DD format expected."),
        ];
      }
      return [
        "IDENTIFIANT_INVALIDE",
        t(
          "Identifiant invalide : minuscules, chiffres, « _ », « . » ou « - », 80 caractères au plus.",
          'Invalid identifier: lowercase letters, digits, "_", "." or "-", 80 characters at most.',
        ),
      ];
    case "not_finite":
    case "invalid_type":
      return [
        "VALEUR_MANQUANTE",
        t("Valeur manquante ou de type inattendu.", "Missing value or unexpected type."),
      ];
    case "not_multiple_of":
      return [
        "VALEUR_HORS_BORNES",
        t("Un nombre entier est attendu.", "A whole number is expected."),
      ];
    case "custom":
      return ["VALEUR_INVALIDE", p.message];
    default:
      return ["FORME_INVALIDE", t("Valeur refusée.", "Value rejected.")];
  }
}

/**
 * Contrôle de FORME local (types, longueurs, bornes) par le schéma partagé, avant tout envoi :
 * messages en français, chemins au format du moteur. La cohérence reste jugée par l'API.
 */
export function verifierForme(def: Definition, langue: Langue = "fr"): Anomalie[] {
  const r = definitionQuestionnaireSchema.safeParse(def);
  if (r.success) return [];
  const vues = new Set<string>();
  const anomalies: Anomalie[] = [];
  for (const p of r.error.issues) {
    const [code, message] = traduire(p, langue);
    const chemin = cheminDepuisSegments(p.path);
    const cle = `${chemin}|${code}`;
    if (vues.has(cle)) continue;
    vues.add(cle);
    anomalies.push({ code, chemin, message });
  }
  return anomalies;
}

// --- Localisation des anomalies -----------------------------------------------------------------

const CHAMPS: Record<string, string> = {
  id: "identifiant",
  version: "version",
  titre: "titre",
  description: "description",
  libelle: "libellé",
  aide: "aide",
  points: "nombre de niveaux",
  options: "options",
  minSelections: "sélections minimales",
  maxSelections: "sélections maximales",
  longueurMax: "longueur maximale",
  min: "minimum",
  max: "maximum",
  unite: "unité",
  code: "code",
  condition: "condition d'affichage",
  question: "question citée",
  valeur: "valeur",
  valeurs: "valeurs",
};

const CHAMPS_EN: Record<string, string> = {
  id: "identifier",
  version: "version",
  titre: "title",
  description: "description",
  libelle: "label",
  aide: "help",
  points: "number of levels",
  options: "options",
  minSelections: "minimum selections",
  maxSelections: "maximum selections",
  longueurMax: "maximum length",
  min: "minimum",
  max: "maximum",
  unite: "unit",
  code: "code",
  condition: "display condition",
  question: "referenced question",
  valeur: "value",
  valeurs: "values",
};

/**
 * Chemin du moteur (« sections[1].questions[0].condition.conditions[2] ») → emplacement lisible
 * (« Section 2 « Stratégie » › Question 1 « … » › condition d'affichage › élément 3 »).
 */
export function localiserChemin(
  chemin: string,
  def: Definition | null,
  langue: Langue = "fr",
): string {
  if (chemin === "") return "Questionnaire";
  const parties: string[] = [];
  let section: Section | undefined;
  let question: Question | undefined;
  for (const segment of chemin.split(".")) {
    const m = /^([A-Za-z]+)((?:\[\d+\])*)$/.exec(segment);
    if (!m) {
      parties.push(segment);
      continue;
    }
    const nom = m[1] as string;
    const indices = [...(m[2] ?? "").matchAll(/\[(\d+)\]/g)].map((x) => Number(x[1]));
    const i = indices[0];
    if (nom === "sections" && i !== undefined) {
      section = def?.sections[i];
      parties.push(
        `${creerTraduire(langue)("Section", "Section")} ${i + 1}${section?.titre.trim() ? ` « ${tronquer(section.titre.trim(), 40)} »` : ""}`,
      );
    } else if (nom === "questions" && i !== undefined) {
      question = section?.questions[i];
      parties.push(
        `${creerTraduire(langue)("Question", "Question")} ${i + 1}${question?.libelle.trim() ? ` « ${tronquer(question.libelle.trim(), 50)} »` : ""}`,
      );
    } else if (nom === "options" && i !== undefined) {
      parties.push(`${creerTraduire(langue)("option", "option")} ${i + 1}`);
    } else if (nom === "libelles" && i !== undefined) {
      parties.push(creerTraduire(langue)(`libellé du niveau ${i + 1}`, `label of level ${i + 1}`));
    } else if ((nom === "conditions" || nom === "valeurs") && i !== undefined) {
      parties.push(
        `${nom === "conditions" ? creerTraduire(langue)("élément", "item") : creerTraduire(langue)("valeur", "value")} ${i + 1}`,
      );
    } else {
      parties.push(traduireValeurs(langue, CHAMPS, CHAMPS_EN)[nom] ?? nom);
    }
  }
  return parties.join(" › ");
}

export const idAncreSection = (si: number) => `qe-s${si}`;
export const idAncreQuestion = (si: number, qi: number) => `qe-s${si}-q${qi}`;

/** Élément de l'éditeur à atteindre pour une anomalie (section ou question), s'il existe. */
export function ancreChemin(chemin: string): string | null {
  const s = /^sections\[(\d+)\]/.exec(chemin);
  if (!s) return null;
  const q = /^sections\[\d+\]\.questions\[(\d+)\]/.exec(chemin);
  return q ? idAncreQuestion(Number(s[1]), Number(q[1])) : idAncreSection(Number(s[1]));
}
