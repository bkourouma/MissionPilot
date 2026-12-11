/** Plan vivant (PLA-18) : lignes des tableaux d'écarts et phrase d'explication de l'écart d'EBE. */
import { creerTraduire, type Langue } from "@missionpilot/shared";
import { formaterMontantMineur, formaterPourcentage, type Devise } from "./format";
import {
  formaterEcart,
  formaterEcartRelatif,
  libelleMesures,
  libelleNonSaisi,
  libelleNonSignificatif,
  libelleSignificatif,
  montantOuNonSaisi,
} from "./plan-vivant-libelles";
import type {
  EcartMesure,
  EcartsAnnuels,
  EcartsCumules,
  EcartsTrimestre,
  ExplicationEcartEbe,
} from "./plan-vivant-types";

// --- Tableaux d'écarts ------------------------------------------------------------------------

export interface LigneEcart {
  cle: string;
  mesure: string;
  prevu: string;
  reel: string;
  ecart: string;
  ecartRelatif: string;
  significatif: boolean;
  /** Texte de la colonne « Seuil » : le marqueur ne repose jamais sur la couleur seule. */
  marqueur: string;
}

function ligneDe(
  cle: string,
  mesure: string,
  m: EcartMesure,
  devise: Devise,
  langue: Langue,
  reelLibelle?: (v: number | null) => string,
): LigneEcart {
  return {
    cle,
    mesure,
    prevu: formaterMontantMineur(m.prevu, devise, langue),
    reel: reelLibelle ? reelLibelle(m.reel) : montantOuNonSaisi(m.reel, devise, langue),
    ecart: formaterEcart(m.ecart, devise, langue),
    ecartRelatif: formaterEcartRelatif(m.ecartRelatifPointsDeBase, langue),
    significatif: m.significatif,
    marqueur:
      m.reel === null
        ? libelleNonSaisi(langue)
        : m.significatif
          ? libelleSignificatif(langue)
          : libelleNonSignificatif(langue),
  };
}

export function lignesTrimestre(
  e: EcartsTrimestre,
  devise: Devise,
  langue: Langue = "fr",
): LigneEcart[] {
  const c = `t${e.trimestre}`;
  const L = libelleMesures(langue);
  return [
    ligneDe(`${c}-ca`, L.chiffreAffaires, e.chiffreAffaires, devise, langue),
    ligneDe(`${c}-ebe`, L.excedentBrutExploitation, e.excedentBrutExploitation, devise, langue),
    ligneDe(`${c}-rn`, L.resultatNet, e.resultatNet, devise, langue),
    ligneDe(`${c}-tr`, L.tresorerieFin, e.tresorerieFin, devise, langue),
  ];
}

export function lignesCumul(e: EcartsCumules, devise: Devise, langue: Langue = "fr"): LigneEcart[] {
  const c = `cumul${e.trimestre}`;
  const L = libelleMesures(langue);
  return [
    ligneDe(`${c}-ca`, L.chiffreAffaires, e.chiffreAffaires, devise, langue),
    ligneDe(`${c}-ebe`, L.excedentBrutExploitation, e.excedentBrutExploitation, devise, langue),
    ligneDe(`${c}-rn`, L.resultatNet, e.resultatNet, devise, langue),
  ];
}

export function lignesAnnuelles(
  e: EcartsAnnuels,
  devise: Devise,
  langue: Langue = "fr",
): LigneEcart[] {
  const L = libelleMesures(langue);
  return [
    ligneDe("an-ca", L.chiffreAffaires, e.chiffreAffaires, devise, langue),
    ligneDe("an-ebe", L.excedentBrutExploitation, e.excedentBrutExploitation, devise, langue),
    ligneDe("an-rn", L.resultatNet, e.resultatNet, devise, langue),
    ligneDe("an-tr", L.tresorerieCloture, e.tresorerieCloture, devise, langue),
  ];
}

/** Titre du tableau cumulé : « Cumul à fin du trimestre 2 ». */
export const titreCumul = (trimestre: number, langue: Langue = "fr") =>
  creerTraduire(langue)(
    `Cumul depuis le début de l'exercice, à fin du trimestre ${trimestre}`,
    `Cumulative since the start of the fiscal year, at the end of quarter ${trimestre}`,
  );

/** Nombre de lignes significatives d'une série d'écarts (pour le résumé annoncé). */
export function compterSignificatifs(lignes: readonly Pick<LigneEcart, "significatif">[]): number {
  return lignes.filter((l) => l.significatif).length;
}

// --- Explication de l'écart d'EBE -------------------------------------------------------------

/**
 * Phrase rédigée à partir des FAITS du moteur (effet volume, effet de marge, taux de marge), sans
 * aucun calcul : elle ne fait que nommer le sens des montants signés fournis. Chaque phrase est un
 * `t(fr, en)` complet (es et ar passent par le catalogue) ; le sens (supérieur, favorable…) choisit
 * la phrase, il n'est jamais inséré comme un mot.
 */
export function phraseEcartEbe(
  e: ExplicationEcartEbe | null,
  trimestres: number,
  devise: Devise,
  langue: Langue = "fr",
): string {
  const t = creerTraduire(langue);
  if (!e) {
    return t(
      "La décomposition de l'écart d'EBE n'est pas disponible : le chiffre d'affaires prévu est nul.",
      "The EBITDA variance breakdown is not available: planned revenue is zero.",
    );
  }
  const m = (v: number) => formaterMontantMineur(Math.abs(v), devise, langue);
  const periode =
    trimestres <= 1
      ? t("le premier trimestre", "the first quarter")
      : t(`les ${trimestres} premiers trimestres`, `the first ${trimestres} quarters`);
  const ebeReel = m(e.ebeReel);
  const ebePrevu = m(e.ebePrevu);
  const ecartEbe = m(e.ecartEbe);
  const effetVolume = m(e.effetVolume);
  const caReel = m(e.chiffreAffairesReel);
  const caPrevu = m(e.chiffreAffairesPrevu);
  const effetMarge = m(e.effetMarge);
  const tauxReel = formaterPourcentage((e.tauxMargeReelPointsDeBase ?? 0) / 10_000, 2, langue);
  const tauxPrevu = formaterPourcentage(e.tauxMargePrevuPointsDeBase / 10_000, 2, langue);
  const caSuperieur = e.chiffreAffairesReel >= e.chiffreAffairesPrevu;

  const phraseEbe =
    e.ecartEbe === 0
      ? t(
          `Sur ${periode}, l'EBE réalisé (${ebeReel}) est égal à l'EBE prévu.`,
          `Over ${periode}, actual EBITDA (${ebeReel}) is equal to planned EBITDA.`,
        )
      : e.ecartEbe > 0
        ? t(
            `Sur ${periode}, l'EBE réalisé (${ebeReel}) est supérieur de ${ecartEbe} à l'EBE prévu (${ebePrevu}).`,
            `Over ${periode}, actual EBITDA (${ebeReel}) is ${ecartEbe} higher than planned EBITDA (${ebePrevu}).`,
          )
        : t(
            `Sur ${periode}, l'EBE réalisé (${ebeReel}) est inférieur de ${ecartEbe} à l'EBE prévu (${ebePrevu}).`,
            `Over ${periode}, actual EBITDA (${ebeReel}) is ${ecartEbe} lower than planned EBITDA (${ebePrevu}).`,
          );

  let phraseVolume: string;
  if (e.effetVolume === 0) {
    phraseVolume = t("L'effet volume est nul.", "The volume effect is zero.");
  } else if (e.effetVolume > 0) {
    phraseVolume = caSuperieur
      ? t(
          `L'effet volume est favorable de ${effetVolume} : le chiffre d'affaires réalisé (${caReel}) est supérieur au prévu (${caPrevu}).`,
          `The volume effect is favorable by ${effetVolume}: actual revenue (${caReel}) is higher than planned (${caPrevu}).`,
        )
      : t(
          `L'effet volume est favorable de ${effetVolume} : le chiffre d'affaires réalisé (${caReel}) est inférieur au prévu (${caPrevu}).`,
          `The volume effect is favorable by ${effetVolume}: actual revenue (${caReel}) is lower than planned (${caPrevu}).`,
        );
  } else {
    phraseVolume = caSuperieur
      ? t(
          `L'effet volume est défavorable de ${effetVolume} : le chiffre d'affaires réalisé (${caReel}) est supérieur au prévu (${caPrevu}).`,
          `The volume effect is unfavorable by ${effetVolume}: actual revenue (${caReel}) is higher than planned (${caPrevu}).`,
        )
      : t(
          `L'effet volume est défavorable de ${effetVolume} : le chiffre d'affaires réalisé (${caReel}) est inférieur au prévu (${caPrevu}).`,
          `The volume effect is unfavorable by ${effetVolume}: actual revenue (${caReel}) is lower than planned (${caPrevu}).`,
        );
  }

  const phraseMarge =
    e.effetMarge === 0
      ? t("L'effet de marge est nul.", "The margin effect is zero.")
      : e.effetMarge > 0
        ? t(
            `L'effet de marge est favorable de ${effetMarge} : le taux de marge d'EBE est de ${tauxReel} contre ${tauxPrevu} prévu.`,
            `The margin effect is favorable by ${effetMarge}: the EBITDA margin is ${tauxReel} versus ${tauxPrevu} planned.`,
          )
        : t(
            `L'effet de marge est défavorable de ${effetMarge} : le taux de marge d'EBE est de ${tauxReel} contre ${tauxPrevu} prévu.`,
            `The margin effect is unfavorable by ${effetMarge}: the EBITDA margin is ${tauxReel} versus ${tauxPrevu} planned.`,
          );

  return [phraseEbe, phraseVolume, phraseMarge].join(" ");
}
