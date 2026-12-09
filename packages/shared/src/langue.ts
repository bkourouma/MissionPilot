/**
 * Langue de l'interface (PRD, « Localisation » ; ADR-014 puis ADR-015 : français, anglais, espagnol,
 * arabe). Partagé par le web (sélecteur, rendu) et l'API (messages d'erreur) : même cookie, mêmes règles.
 * Le français reste la langue par défaut et la langue de référence des textes ; l'anglais est la
 * langue de repli de l'espagnol et de l'arabe (jamais le français).
 */
import { creerRechercheCatalogue, type Catalogue } from "./langue-catalogue";

export const LANGUES = ["fr", "en", "es", "ar"] as const;
export type Langue = (typeof LANGUES)[number];

export const LANGUE_PAR_DEFAUT: Langue = "fr";

/** Cookie posé par le sélecteur de langue ; lisible par le web et relayé à l'API (même origine). */
export const COOKIE_LANGUE = "mp_langue";

/** En-tête transmis par les appels serveur du web vers l'API (qui n'ont pas les cookies du navigateur). */
export const ENTETE_LANGUE = "x-mp-langue";

/** Autonymes : chaque langue s'écrit dans sa propre langue (sélecteur). */
export const LIBELLES_LANGUES: Record<Langue, string> = {
  fr: "Français",
  en: "English",
  es: "Español",
  ar: "العربية",
};

/** Locale `Intl` d'une langue : formats de dates et de nombres. */
export const LOCALES_INTL: Record<Langue, string> = {
  fr: "fr-FR",
  en: "en-GB",
  es: "es-ES",
  // Chiffres latins (0-9) même en arabe : montants et dates restent comparables et saisissables.
  ar: "ar-u-nu-latn",
};

/** Sens d'écriture ; l'arabe s'écrit de droite à gauche. */
export const DIRECTIONS: Record<Langue, "ltr" | "rtl"> = {
  fr: "ltr",
  en: "ltr",
  es: "ltr",
  ar: "rtl",
};

export function directionDe(langue: Langue): "ltr" | "rtl" {
  return DIRECTIONS[langue];
}

/** Langues sans texte écrit dans le code : elles passent par un catalogue généré (fr → traduction). */
export const LANGUES_A_CATALOGUE = ["es", "ar"] as const;
export type LangueACatalogue = (typeof LANGUES_A_CATALOGUE)[number];

export function estLangueACatalogue(langue: Langue): langue is LangueACatalogue {
  return (LANGUES_A_CATALOGUE as readonly string[]).includes(langue);
}

export function estLangue(valeur: unknown): valeur is Langue {
  return typeof valeur === "string" && (LANGUES as readonly string[]).includes(valeur);
}

/**
 * Langue retenue : le choix explicite (cookie ou en-tête) prime ; à défaut, la première langue
 * reconnue de `Accept-Language` (fr, en, es, ar, régions comprises) ; à défaut, le français.
 */
export function resoudreLangue(
  choix: string | null | undefined,
  acceptLanguage?: string | null,
): Langue {
  if (estLangue(choix)) return choix;
  if (acceptLanguage) {
    for (const morceau of acceptLanguage.split(",")) {
      const code = morceau.split(";")[0]?.trim().slice(0, 2).toLowerCase();
      if (estLangue(code)) return code;
    }
  }
  return LANGUE_PAR_DEFAUT;
}

/** Traduction en ligne : chaque texte porte ses versions fr et en là où il est écrit. */
export type Traduire = (fr: string, en: string) => string;

/**
 * `t(fr, en)` d'une langue. fr et en lisent leur argument ; es et ar cherchent le français dans le
 * catalogue généré (texte exact, puis motifs à placeholders) et retombent sur l'anglais, jamais sur
 * le français. Sans catalogue (non chargé), es et ar rendent l'anglais.
 */
export function creerTraduire(langue: Langue, catalogue?: Catalogue | null): Traduire {
  if (langue === "fr") return (fr) => fr;
  if (langue === "en" || !catalogue) return (_fr, en) => en;
  const chercher = creerRechercheCatalogue(catalogue);
  return (fr, en) => chercher(fr) ?? en;
}
