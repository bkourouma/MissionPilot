/**
 * Lecture des saisies de formulaire (sans React), testée dans `saisie.test.ts`.
 * Ces fonctions convertissent un texte saisi en valeur ; elles ne calculent aucun chiffre métier.
 */
import { creerTraduire, type Langue } from "@missionpilot/shared";
import type { Devise } from "./format";
import { langueNavigateur } from "./langue-navigateur";

export const FORMAT_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Texte saisi → chaîne nettoyée, ou `null` si vide. */
export function texteOuNull(v: string): string | null {
  const t = v.trim();
  return t === "" ? null : t;
}

/** Groupes de milliers à l'anglaise : « 1,500 », « -1,250,000.75 », « 15,5 % » exclu. */
const MILLIERS_ANGLAIS = /^[^\d,]*\d{1,3}(,\d{3})+(\.\d+)?[^\d,]*$/;

/** Groupes de milliers à l'espagnole (point) : « 12.345 », « -1.250.000,75 ». */
const MILLIERS_ESPAGNOLS = /^(-?)(\d{1,3}(?:\.\d{3})+)(?:,(\d+))?$/;

/** Groupes de milliers arabes : entier sans zéro initial (« 0,500 » est 0,5), un seul séparateur répété. */
const MILLIERS_ARABES = /^(-?)([1-9]\d{0,2}(?:([,\u060C\u066C])\d{3}(?:\3\d{3})*)?)$/;

/** Texte volontairement illisible : `lireNombre` le refuse (NaN) plutôt que de deviner. */
const ILLISIBLE = "NaN";

/** Chiffres arabo-indiens (U+0660-0669) et persans (U+06F0-06F9) → chiffres latins. */
function enChiffresLatins(v: string): string {
  return v.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (c) => {
    const code = c.charCodeAt(0);
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
  });
}

/** Arabe : voir `normaliserNombreSaisi`. Renvoie un texte à point décimal, ou `ILLISIBLE`. */
function normaliserNombreArabe(brut: string): string {
  let s = brut.replace(/\u066B/g, ".");
  const points = s.split(".").length - 1;
  if (points > 1) return ILLISIBLE;
  if (points === 1) {
    const [entier = "", decimales = ""] = s.split(".");
    // Partie entière : aucun séparateur, ou groupes de milliers valides ; décimales : chiffres seuls.
    if (!/^\d+$/.test(decimales)) return ILLISIBLE;
    const m = /^(-?)(\d+)$/.exec(entier);
    if (m) return `${m[1]}${m[2]}.${decimales}`;
    const g = MILLIERS_ARABES.exec(entier);
    return g ? `${g[1]}${(g[2] ?? "").replace(/[,\u060C\u066C]/g, "")}.${decimales}` : ILLISIBLE;
  }
  // Pas de séparateur décimal explicite.
  const g = MILLIERS_ARABES.exec(s);
  if (g) return `${g[1]}${(g[2] ?? "").replace(/[,\u060C\u066C]/g, "")}`;
  // Une seule virgule (latine ou arabe) qui n'est pas un groupe de milliers : décimale (« 2,5 »).
  const virgules = s.match(/[,\u060C]/g)?.length ?? 0;
  if (virgules === 1 && !s.includes("\u066C")) {
    s = s.replace(/[,\u060C]/, ".");
    return /^-?\d+\.\d+$/.test(s) ? s : ILLISIBLE;
  }
  return /^-?\d+$/.test(s) ? s : ILLISIBLE;
}

/**
 * Normalise un nombre saisi (sans espaces, point décimal) selon la langue de l'interface. Les chiffres
 * arabo-indiens et persans sont d'abord convertis en chiffres latins, quelle que soit la langue ;
 * `\s` couvre aussi les espaces insécables (U+00A0, U+202F) des nombres copiés-collés.
 * - français : la virgule est le séparateur décimal (« 1 500,5 » → « 1500.5 ») ;
 * - espagnol : même règle (virgule décimale), plus les groupes de milliers au point quand ils sont
 *   sans ambiguïté (« 12.345,5 » → « 12345.5 », « 1.250.000 » → « 1250000 »). Un point isolé suivi de
 *   exactement 3 chiffres (« 1.500 ») est refusé : décimal pour un anglophone, milliers en es-ES ;
 * - anglais : la virgule ne sépare que des milliers (« 1,500.5 » → « 1500.5 ») ; toute autre
 *   virgule est laissée telle quelle pour que la lecture échoue (« 2,5 » est refusé, jamais
 *   lu comme 2,5 ou 25), afin qu'un montant ne soit jamais mal interprété en silence ;
 * - arabe : décimale « . » ou « ٫ » (U+066B) ; milliers « , », « ، » (U+060C) ou « ٬ » (U+066C) à
 *   condition de former des groupes de 3 chiffres exacts (« 1,500 », « ١٬٢٥٠٬٠٠٠ »), même séparateur
 *   partout, premier groupe de 1 à 3 chiffres sans zéro initial. Sans point décimal, UNE seule
 *   virgule « , » ou « ، » qui n'est pas un tel groupe se lit comme décimale (« 2,5 », « ١٫٥ ») ;
 *   « 1,500 » reste donc des milliers (comme l'affiche l'interface). Tout le reste (deux séparateurs
 *   décimaux, séparateurs mêlés, « ٬ » mal placé, « 1,5,5 ») est refusé.
 */
export function normaliserNombreSaisi(v: string, langue: Langue = langueNavigateur()): string {
  const sansEspaces = enChiffresLatins(v).replace(/\s/g, "");
  if (langue === "en") {
    return MILLIERS_ANGLAIS.test(sansEspaces) ? sansEspaces.replace(/,/g, "") : sansEspaces;
  }
  if (langue === "ar") return sansEspaces === "" ? "" : normaliserNombreArabe(sansEspaces);
  if (langue === "es") {
    const m = MILLIERS_ESPAGNOLS.exec(sansEspaces);
    if (m) {
      const entier = m[2] ?? "";
      // « 1.500 » seul : ambigu (décimal pour un anglophone, milliers en es-ES), refusé.
      if (m[3] === undefined && entier.split(".").length === 2) return ILLISIBLE;
      return `${m[1]}${entier.replace(/\./g, "")}${m[3] === undefined ? "" : `.${m[3]}`}`;
    }
  }
  return sansEspaces.replace(",", ".");
}

/**
 * Nombre saisi : « 2,5 », « 1 500 », « 1 500,5 » en français et espagnol ; « 2.5 », « 1,500.5 » en
 * anglais (langue du navigateur par défaut) ; voir `normaliserNombreSaisi` pour l'arabe.
 * `null` si vide, `Number.NaN` si illisible.
 */
export function lireNombre(v: string, langue: Langue = langueNavigateur()): number | null {
  const brut = normaliserNombreSaisi(v, langue);
  if (brut === "") return null;
  if (!/^-?\d+(\.\d+)?$/.test(brut)) return Number.NaN;
  return Number(brut);
}

/** « audit, finance ; RH » → ["audit", "finance", "RH"], sans doublon ni élément vide. */
export function decouperListe(v: string): string[] {
  const elements = v
    .split(/[,;\n]/)
    .map((e) => e.trim())
    .filter((e) => e !== "");
  return [...new Set(elements)];
}

/** Liste → texte modifiable dans un champ (« audit, finance »). */
export function joindreListe(liste: readonly string[] | null | undefined): string {
  return (liste ?? []).join(", ");
}

/** Le franc CFA n'a pas de subdivision ; l'euro et le dollar se stockent en centimes. */
const FACTEUR_MINEUR: Record<Devise, number> = { XOF: 1, XAF: 1, EUR: 100, USD: 100 };

/**
 * Montant saisi (unités usuelles) → entier en unités mineures attendu par l'API.
 * `null` si vide ; `Number.NaN` si illisible, négatif ou trop précis pour la devise.
 */
export function lireMontant(
  v: string,
  devise: Devise,
  langue: Langue = langueNavigateur(),
): number | null {
  const n = lireNombre(v, langue);
  if (n === null) return null;
  if (Number.isNaN(n) || n < 0) return Number.NaN;
  const facteur = FACTEUR_MINEUR[devise];
  const mineur = Math.round(n * facteur);
  if (Math.abs(n * facteur - mineur) > 1e-6) return Number.NaN;
  if (!Number.isSafeInteger(mineur)) return Number.NaN;
  return mineur;
}

/** Montant de l'API (unités mineures) → unités usuelles (saisie ; l'affichage passe par `formaterMontantMineur`). */
export function montantUsuel(mineur: number | null | undefined, devise: Devise): number | null {
  if (mineur === null || mineur === undefined) return null;
  return mineur / FACTEUR_MINEUR[devise];
}

/** Montant de l'API → texte modifiable (« 150000 », « 1500,5 »). */
export function montantVersSaisie(mineur: number | null | undefined, devise: Devise): string {
  const usuel = montantUsuel(mineur, devise);
  return usuel === null ? "" : String(usuel).replace(".", ",");
}

/** Message d'aide sur la précision attendue d'un montant. */
export function aideMontant(devise: Devise, langue: Langue = "fr"): string {
  const entier = FACTEUR_MINEUR[devise] === 1;
  const t = creerTraduire(langue);
  if (langue === "fr") {
    return entier
      ? "Montant entier, sans décimale (ex. 150 000)."
      : "Deux décimales au plus (ex. 1 500,50).";
  }
  // Exemple dans la convention de saisie de la langue (`normaliserNombreSaisi`) ; phrase traduite
  // par le catalogue en es et en ar (gabarit à placeholder : l'exemple n'est pas un mot).
  const exemples: Record<Exclude<Langue, "fr">, [string, string]> = {
    en: ["150,000", "1,500.50"],
    es: ["150 000", "1500,50"],
    ar: ["150000", "1500.50"],
  };
  const [exempleEntier, exempleDecimal] = exemples[langue];
  return entier
    ? t(
        `Montant entier, sans décimale (ex. ${exempleEntier}).`,
        `Whole amount, no decimals (e.g. ${exempleEntier}).`,
      )
    : t(
        `Deux décimales au plus (ex. ${exempleDecimal}).`,
        `Up to two decimals (e.g. ${exempleDecimal}).`,
      );
}

/** Supprime les clés dont la valeur est `undefined` (corps de modification partiel). */
export function sansIndefinis<T extends Record<string, unknown>>(objet: T): Partial<T> {
  return Object.fromEntries(Object.entries(objet).filter(([, v]) => v !== undefined)) as Partial<T>;
}

/** Résultat d'une validation : erreurs par champ, ou charge utile prête pour l'API. */
export type Resultat<C, K extends string = string> =
  { ok: true; charge: C } | { ok: false; erreurs: Partial<Record<K, string>> };
