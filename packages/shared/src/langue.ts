/**
 * Langue de l'interface (PRD, « Localisation » ; ADR-014 puis ADR-015 : français, anglais, espagnol,
 * arabe). Partagé par le web (sélecteur, rendu) et l'API (messages d'erreur) : même cookie, mêmes règles.
 * Le français reste la langue par défaut et la langue de référence des textes ; l'anglais est la
 * langue de repli de l'espagnol et de l'arabe (jamais le français).
 */
import { creerRechercheCatalogue, estCatalogue, type Catalogue } from "./langue-catalogue";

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

// Validation de forme faite une seule fois par objet global (un catalogue complet compte ~10 000 entrées).
const catalogueValide = new WeakMap<object, boolean>();

/**
 * Catalogue d'une langue posé dans `globalThis.__MP_CATALOGUE__` : par le script `/i18n/<langue>.js`
 * dans le navigateur, par `publierCatalogueServeur` au rendu serveur du web (ADR-015, décision 7).
 * `null` s'il est absent ou de forme invalide (l'API ne le pose jamais : elle a ses propres catalogues).
 */
export function catalogueGlobal(langue: Langue): Catalogue | null {
  const tous = (globalThis as { __MP_CATALOGUE__?: Partial<Record<string, unknown>> })
    .__MP_CATALOGUE__;
  const brut = tous?.[langue];
  if (typeof brut !== "object" || brut === null) return null;
  let valide = catalogueValide.get(brut);
  if (valide === undefined) {
    valide = estCatalogue(brut);
    catalogueValide.set(brut, valide);
  }
  return valide ? (brut as Catalogue) : null;
}

const anglais: Traduire = (_fr, en) => en;
const francais: Traduire = (fr) => fr;

/**
 * `t(fr, en)` d'une langue. fr et en lisent leur argument ; es et ar cherchent le français dans le
 * catalogue généré (texte exact, puis motifs à placeholders) et retombent sur l'anglais, jamais sur
 * le français.
 *
 * Catalogue : celui passé en argument ; `null` force « sans catalogue » (anglais) ; omis (`undefined`),
 * celui de `globalThis.__MP_CATALOGUE__[langue]`, lu à CHAQUE appel du `t` rendu (et non à sa
 * création) : un `t` créé avant la publication du catalogue (premier rendu serveur, module chargé
 * tôt) traduit dès que le catalogue est posé. POURQUOI : quelque 670 appels `creerTraduire(langue)`
 * des bibliothèques du web n'ont pas de catalogue sous la main ; sans ce repli ils rendaient
 * l'anglais en es et en ar. La recherche reste compilée une fois par catalogue (WeakMap).
 */
export function creerTraduire(langue: Langue, catalogue?: Catalogue | null): Traduire {
  if (langue === "fr") return francais;
  if (langue === "en" || catalogue === null) return anglais;
  if (catalogue) {
    const chercher = creerRechercheCatalogue(catalogue);
    return (fr, en) => chercher(fr) ?? en;
  }
  return (fr, en) => {
    const global = catalogueGlobal(langue);
    return global ? (creerRechercheCatalogue(global)(fr) ?? en) : en;
  };
}

type Memo = WeakMap<object, WeakMap<object, unknown>>;
// Par catalogue, puis par objet anglais, puis par objet français : une table traduite une seule fois.
const memoValeurs = new WeakMap<Catalogue, Memo>();

function estObjetSimple(v: unknown): v is Record<string, unknown> {
  if (typeof v !== "object" || v === null) return false;
  const proto = Object.getPrototypeOf(v) as unknown;
  return proto === Object.prototype || proto === null;
}

function traduireProfond(t: Traduire, fr: unknown, en: unknown): unknown {
  if (typeof en === "string") {
    // Même valeur des deux côtés : code, classe, identifiant… pas un texte à traduire.
    return typeof fr === "string" && fr !== en ? t(fr, en) : en;
  }
  if (Array.isArray(en)) {
    return Array.isArray(fr) ? en.map((e, i) => traduireProfond(t, fr[i], e)) : en;
  }
  if (estObjetSimple(en)) {
    if (!estObjetSimple(fr)) return en;
    const sortie: Record<string, unknown> = {};
    for (const [cle, valeur] of Object.entries(en)) {
      sortie[cle] = Object.hasOwn(fr, cle) ? traduireProfond(t, fr[cle], valeur) : valeur;
    }
    return sortie;
  }
  return en;
}

/**
 * Choisit entre une valeur française et sa version anglaise de même forme (table de libellés,
 * objet de textes, liste d'options) : fr rend `fr`, en rend `en` ; es et ar rendent `en` dont chaque
 * texte est traduit par le catalogue à partir du texte français au même emplacement (même clé,
 * même indice), l'anglais restant le repli. Remplace `langue !== "fr" ? TABLE_EN : TABLE`.
 *
 * Objets simples et tableaux sont parcourus ; une clé absente du français, une valeur identique des
 * deux côtés, une fonction ou une instance de classe sont rendues telles quelles (version anglaise).
 * Résultat mémoïsé par (catalogue, objet anglais, objet français) : ne pas le muter.
 */
export function traduireValeurs<F, E>(
  langue: Langue,
  fr: F,
  en: E,
  catalogue?: Catalogue | null,
): F | E {
  if (langue === "fr") return fr;
  if (langue === "en") return en;
  const cat = catalogue === undefined ? catalogueGlobal(langue) : catalogue;
  if (!cat) return en;
  const t = creerTraduire(langue, cat);
  if (typeof en !== "object" || en === null || typeof fr !== "object" || fr === null) {
    return traduireProfond(t, fr, en) as E;
  }
  let parEn = memoValeurs.get(cat);
  if (!parEn) memoValeurs.set(cat, (parEn = new WeakMap()));
  let parFr = parEn.get(en);
  if (!parFr) parEn.set(en, (parFr = new WeakMap()));
  if (parFr.has(fr)) return parFr.get(fr) as E;
  const rendu = traduireProfond(t, fr, en) as E;
  parFr.set(fr, rendu);
  return rendu;
}

/** Marque de droite à gauche (U+200F), invisible. */
const RLM = "‏";

/**
 * Flèche « vers » d'une plage ou d'une transition (« 3 → 7 », « brouillon → validé ») : elle suit le
 * sens de lecture, donc pointe à gauche en arabe. La flèche est un caractère neutre pour l'algorithme
 * bidirectionnel : entre deux termes latins (« V1 », « 2,5 j ») elle prendrait leur sens et l'ordre
 * s'inverserait ; encadrée de marques RLM, elle reste de droite à gauche et le premier terme reste
 * à droite (« V2 ← V1 » se lit V1 puis V2).
 */
export function flecheFin(langue: Langue): string {
  return directionDe(langue) === "rtl" ? `${RLM}←${RLM}` : "→";
}
