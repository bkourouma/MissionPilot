/**
 * Géométrie du graphique de trésorerie du modèle financier (SVG). Logique pure, testée dans
 * `plan-graphique.test.ts`.
 *
 * Ce module ne fait que PLACER des points : il convertit les valeurs du moteur (trésorerie
 * nette de clôture, inchangée) en coordonnées d'écran. Aucun repère chiffré n'est inventé :
 * l'axe ne porte que le zéro, les valeurs exactes sont dans le tableau qui accompagne le
 * graphique (alternative accessible) et dans l'infobulle de chaque point.
 */
import type { Langue } from "@missionpilot/shared";
import type { NomScenario, ResultatScenarios } from "./plan-modele";
import { exercicesTresorerieNegative, libelleScenario, SCENARIOS } from "./plan-modele";
import { creerTraduire } from "@missionpilot/shared";

export interface PointTresorerie {
  exercice: number;
  valeur: number;
}

export interface SerieTresorerie {
  scenario: NomScenario;
  libelle: string;
  points: PointTresorerie[];
}

export interface MarqueurGraphique extends PointTresorerie {
  x: number;
  y: number;
}

export interface GeometrieTresorerie {
  largeur: number;
  hauteur: number;
  /** Zone de tracé. */
  gauche: number;
  droite: number;
  haut: number;
  bas: number;
  /** Ordonnée de la ligne du zéro. */
  yZero: number;
  abscisses: { exercice: number; x: number }[];
  series: {
    scenario: NomScenario;
    libelle: string;
    points: string;
    marqueurs: MarqueurGraphique[];
  }[];
}

/** Trésorerie nette de clôture de chaque scénario, telle que rendue par le moteur. */
export function seriesTresorerie(
  r: Pick<ResultatScenarios, NomScenario>,
  langue: Langue = "fr",
): SerieTresorerie[] {
  return SCENARIOS.map((s) => ({
    scenario: s,
    libelle: libelleScenario(s, langue),
    points: (r[s]?.annees ?? []).map((a) => ({
      exercice: a.exercice,
      valeur: a.bilan.tresorerieNette,
    })),
  }));
}

const arrondi = (v: number) => Math.round(v * 10) / 10;

/**
 * Place les séries dans un repère `largeur × hauteur` (unités du viewBox) ; le zéro est
 * toujours visible. `null` sans aucun point à tracer.
 */
export function geometrieTresorerie(
  series: readonly SerieTresorerie[],
  dimensions: { largeur?: number; hauteur?: number } = {},
): GeometrieTresorerie | null {
  const largeur = dimensions.largeur ?? 400;
  const hauteur = dimensions.hauteur ?? 220;
  const valeurs = series.flatMap((s) => s.points.map((p) => p.valeur));
  const reference = series.find((s) => s.points.length > 0);
  if (!reference || valeurs.length === 0) return null;
  const gauche = 24;
  const droite = largeur - 16;
  const haut = 12;
  const bas = hauteur - 28;
  const min = Math.min(0, ...valeurs);
  const max = Math.max(0, ...valeurs);
  const etendue = max - min || 1;
  const y = (v: number) => arrondi(haut + ((max - v) / etendue) * (bas - haut));
  const n = reference.points.length;
  const pas = n > 1 ? (droite - gauche) / (n - 1) : 0;
  const x = (i: number) => arrondi(n > 1 ? gauche + i * pas : (gauche + droite) / 2);
  return {
    largeur,
    hauteur,
    gauche,
    droite,
    haut,
    bas,
    yZero: y(0),
    abscisses: reference.points.map((p, i) => ({ exercice: p.exercice, x: x(i) })),
    series: series.map((s) => {
      const marqueurs = s.points.map((p, i) => ({ ...p, x: x(i), y: y(p.valeur) }));
      return {
        scenario: s.scenario,
        libelle: s.libelle,
        points: marqueurs.map((m) => `${m.x},${m.y}`).join(" "),
        marqueurs,
      };
    }),
  };
}

/** Forme d'un marqueur par scénario (la couleur ne porte pas seule la distinction). */
export const MARQUEURS: Record<NomScenario, "cercle" | "carre" | "triangle"> = {
  base: "cercle",
  optimiste: "carre",
  pessimiste: "triangle",
};

/** Points d'un triangle centré en (x, y). */
export function pointsTriangle(x: number, y: number, r = 5): string {
  return `${arrondi(x)},${arrondi(y - r)} ${arrondi(x + r)},${arrondi(y + r)} ${arrondi(x - r)},${arrondi(y + r)}`;
}

/** Motif de chaque série, écrit dans la légende et la description. */
export const TRAITS: Record<NomScenario, string> = {
  base: "trait plein et points ronds",
  optimiste: "tirets et points carrés",
  pessimiste: "pointillés et points triangulaires",
};

/**
 * Description du graphique pour les lecteurs d'écran : motif de chaque scénario et années de
 * trésorerie négative (d'après les alertes du moteur, sans calcul).
 */
export const TRAITS_EN: Record<NomScenario, string> = {
  base: "solid line and round points",
  optimiste: "dashes and square points",
  pessimiste: "dotted line and triangular points",
};

export const libelleTrait = (s: NomScenario, langue: Langue = "fr") =>
  creerTraduire(langue)(TRAITS[s], TRAITS_EN[s]);

export function descriptionGraphique(
  r: Pick<ResultatScenarios, NomScenario>,
  langue: Langue = "fr",
): string {
  const t = creerTraduire(langue);
  // Espace avant le point-virgule en français seulement (typographie).
  const sep = langue === "fr" ? " ; " : "; ";
  // Phrases écrites en entier par scénario (noms « base », « optimiste », « pessimiste » de
  // SCENARIO_LIBELLES, en minuscules) : un gabarit « {0} en {1} » serait trop générique pour le
  // catalogue es / ar. plan-graphique.test.ts vérifie l'accord avec SCENARIO_LIBELLES et TRAITS.
  const phraseNegative = (s: NomScenario, annees: string): string => {
    switch (s) {
      case "base":
        return t(`base en ${annees}`, `base in ${annees}`);
      case "optimiste":
        return t(`optimiste en ${annees}`, `optimistic in ${annees}`);
      case "pessimiste":
        return t(`pessimiste en ${annees}`, `pessimistic in ${annees}`);
    }
  };
  const phrasesTraits: Record<NomScenario, string> = {
    base: t("base en trait plein et points ronds", "base as solid line and round points"),
    optimiste: t("optimiste en tirets et points carrés", "optimistic as dashes and square points"),
    pessimiste: t(
      "pessimiste en pointillés et points triangulaires",
      "pessimistic as dotted line and triangular points",
    ),
  };
  const negatifs = SCENARIOS.map((s) => ({ s, annees: exercicesTresorerieNegative(r[s]) }))
    .filter((x) => x.annees.length > 0)
    .map((x) => phraseNegative(x.s, x.annees.join(", ")));
  const traits = SCENARIOS.map((s) => phrasesTraits[s]);
  const tresorerie = negatifs.length
    ? t(`Trésorerie négative : ${negatifs.join(sep)}.`, `Negative cash: ${negatifs.join(sep)}.`)
    : t(
        "La trésorerie reste positive ou nulle dans les trois scénarios.",
        "Cash stays positive or zero in all three scenarios.",
      );
  return t(
    `Scénarios : ${traits.join(sep)}. ${tresorerie} Les valeurs exactes figurent dans le tableau qui suit.`,
    `Scenarios: ${traits.join(sep)}. ${tresorerie} Exact values are in the table that follows.`,
  );
}
