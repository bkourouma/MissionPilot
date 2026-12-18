/**
 * Catalogue de traduction (espagnol, arabe) : texte français → traduction. Format figé (ADR-015),
 * produit par les scripts `scripts/i18n-*.cjs` et lu tel quel par le web et l'API.
 *
 * - `exact` : le texte français complet est la clé.
 * - `motifs` : la clé est un gabarit français contenant des placeholders `{0}`, `{1}`… (valeurs
 *   variables d'un `t(\`…${x}…\`, …)`) ; la valeur est le gabarit traduit, qui peut réordonner ou
 *   répéter les placeholders. Chaque valeur capturée est rendue telle quelle, ou traduite si elle
 *   figure dans `exact` (ex. « Mission »).
 *
 * Fonction pure, sans état global : la recherche est mémoïsée par objet Catalogue (WeakMap), et par chaîne (plafonnée à `MEMO_MAX`).
 */

export interface Catalogue {
  exact: Readonly<Record<string, string>>;
  motifs?: Readonly<Record<string, string>>;
}

/** Recherche : traduction du texte français, ou `undefined` si inconnu (l'appelant retombe sur l'anglais). */
export type RechercheCatalogue = (fr: string) => string | undefined;

interface Motif {
  regex: RegExp;
  rendu: string;
  /** Longueur du texte littéral du gabarit : le plus précis (le plus long) passe en premier. */
  precision: number;
}

const PLACEHOLDER = /\{(\d+)\}/g;

function echapper(texte: string): string {
  return texte.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Gabarit français → RegExp ancrée ; les placeholders capturent (paresseux), dans l'ordre du gabarit.
 *
 * Un placeholder peut capter la chaîne vide (`*?`) quand il est collé à un caractère littéral non
 * blanc qui le précède (`jour{1}`, `mission{2}` : suffixe de pluriel vide au singulier, « 1 jour »)
 * ou quand il termine le gabarit ; ailleurs il exige au moins un caractère (`+?`), pour que
 * `Mission {0} introuvable` ne reconnaisse pas « Mission  introuvable ».
 */
export function compilerMotif(gabarit: string): { regex: RegExp; prefixe: string } {
  let source = "";
  let dernier = 0;
  let prefixe: string | null = null;
  for (const m of gabarit.matchAll(PLACEHOLDER)) {
    const litteral = gabarit.slice(dernier, m.index);
    if (prefixe === null) prefixe = litteral;
    dernier = (m.index ?? 0) + m[0].length;
    const videPermis = /\S$/.test(litteral) || dernier === gabarit.length;
    source += echapper(litteral) + (videPermis ? "([\\s\\S]*?)" : "([\\s\\S]+?)");
  }
  source += echapper(gabarit.slice(dernier));
  return { regex: new RegExp(`^${source}$`), prefixe: prefixe ?? gabarit };
}

/** Nombre de placeholders distincts d'un gabarit (contrôle de cohérence des catalogues). */
export function placeholdersDe(gabarit: string): string[] {
  return [...new Set([...gabarit.matchAll(PLACEHOLDER)].map((m) => m[1] ?? ""))].sort();
}

/** Taille maximale du memo par catalogue : au-delà, il est vidé (messages à parties variables, côté API). */
export const MEMO_MAX = 5000;

function construireRecherche(catalogue: Catalogue): RechercheCatalogue {
  const exact = catalogue.exact;
  // Index par préfixe littéral (texte avant le premier placeholder) ; préfixe vide : liste à part.
  const parPrefixe = new Map<string, Motif[]>();
  const sansPrefixe: Motif[] = [];
  const longueurs = new Set<number>();
  for (const [gabarit, rendu] of Object.entries(catalogue.motifs ?? {})) {
    const { regex, prefixe } = compilerMotif(gabarit);
    const motif = { regex, rendu, precision: gabarit.replace(PLACEHOLDER, "").length };
    if (prefixe === "") {
      sansPrefixe.push(motif);
      continue;
    }
    longueurs.add(prefixe.length);
    const liste = parPrefixe.get(prefixe);
    if (liste) liste.push(motif);
    else parPrefixe.set(prefixe, [motif]);
  }
  const parPrecision = (a: Motif, b: Motif) => b.precision - a.precision;
  for (const liste of parPrefixe.values()) liste.sort(parPrecision);
  sansPrefixe.sort(parPrecision);
  const longueursTriees = [...longueurs].sort((a, b) => b - a);
  const memo = new Map<string, string | undefined>();

  const traduireValeur = (valeur: string): string =>
    Object.prototype.hasOwnProperty.call(exact, valeur) ? (exact[valeur] as string) : valeur;

  const appliquer = (motif: Motif, fr: string): string | undefined => {
    const m = motif.regex.exec(fr);
    if (!m) return undefined;
    return motif.rendu.replace(PLACEHOLDER, (_tout, i: string) =>
      traduireValeur(m[Number(i) + 1] ?? ""),
    );
  };

  const chercher = (fr: string): string | undefined => {
    if (Object.prototype.hasOwnProperty.call(exact, fr)) return exact[fr];
    for (const longueur of longueursTriees) {
      if (longueur > fr.length) continue;
      for (const motif of parPrefixe.get(fr.slice(0, longueur)) ?? []) {
        const rendu = appliquer(motif, fr);
        if (rendu !== undefined) return rendu;
      }
    }
    for (const motif of sansPrefixe) {
      const rendu = appliquer(motif, fr);
      if (rendu !== undefined) return rendu;
    }
    return undefined;
  };

  return (fr) => {
    if (memo.has(fr)) return memo.get(fr);
    const rendu = chercher(fr);
    if (memo.size >= MEMO_MAX) memo.clear();
    memo.set(fr, rendu);
    return rendu;
  };
}

const recherches = new WeakMap<Catalogue, RechercheCatalogue>();

/**
 * Recherche d'un catalogue, compilée une seule fois par objet `Catalogue` (WeakMap) : appeler
 * `creerTraduire` à chaque rendu ne recompile pas les motifs.
 */
export function creerRechercheCatalogue(catalogue: Catalogue): RechercheCatalogue {
  let recherche = recherches.get(catalogue);
  if (!recherche) {
    recherche = construireRecherche(catalogue);
    recherches.set(catalogue, recherche);
  }
  return recherche;
}

/** Valide la forme d'un JSON de catalogue (entrées non-chaînes refusées, `motifs` facultatif). */
export function estCatalogue(valeur: unknown): valeur is Catalogue {
  if (typeof valeur !== "object" || valeur === null) return false;
  const v = valeur as Record<string, unknown>;
  const dico = (x: unknown) =>
    typeof x === "object" &&
    x !== null &&
    !Array.isArray(x) &&
    Object.values(x).every((e) => typeof e === "string");
  return dico(v["exact"]) && (v["motifs"] === undefined || dico(v["motifs"]));
}
