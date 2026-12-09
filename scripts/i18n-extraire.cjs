#!/usr/bin/env node
/**
 * Extracteur des textes à traduire de apps/web/src et packages/shared/src (ADR-015).
 *
 * Parse l'AST (compilateur `typescript`, sans type-checker) des .ts/.tsx hors tests et .d.ts, et
 * relève les paires (fr, en) de :
 *   - `t("fr", "en")` : appel de l'identifiant exact `t` à 2 arguments (`useT()` / `obtenirT()`
 *     renvoient `t`) ; `foo.t(...)` et `t` à un autre nombre d'arguments sont ignorés ;
 *   - `creerTraduire(l)("fr", "en")`, et `tr("fr", "en")` pour un raccourci local
 *     `const tr = creerTraduire(l)` ;
 *   - `traduireValeurs(l, FR, EN)` : deux valeurs de même forme (tables de libellés, listes) ;
 *   - `<T fr="…" en="…" />` (attributs chaîne, `{"…"}` ou gabarits) ;
 *   - les objets qui portent leurs deux versions côte à côte : `{ libelle: "…", libelleEn: "…" }`,
 *     `{ fr: "…", en: "…" }`.
 * Les deux versions sont appariées par leur forme : ternaires et `??` / `||` branche à branche ;
 * références à des tables (`LIB`, `LIB[k]`, `LIB.a`, constantes du fichier ou importées en relatif
 * ou depuis `@missionpilot/shared`) clé à clé et indice à indice.
 * Les gabarits `${expr}` deviennent `{0}`, `{1}`… dans l'ordre du français ; l'anglais est
 * ré-indexé sur la même expression côté français (réordonnancement géré).
 *
 * Sorties (dossier `--sortie`, défaut apps/web/src/i18n/source) : web.json, non-extractibles.json,
 * accolades.json, et avec `--decouper [N]` chunks/web-NNN.json.
 *
 * Usage : node scripts/i18n-extraire.cjs [--decouper [N]] [--racine <dossier>] [--sortie <dossier>]
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const TAILLE_DECOUPAGE_DEFAUT = 350;
const DOSSIERS_SOURCE = ["apps/web/src", "packages/shared/src"];
const LONGUEUR_SOURCE_MAX = 160;

/* ------------------------------------------------------------------ analyse d'un fichier --- */

function normaliser(texte) {
  return texte.replace(/\s+/g, " ").trim();
}

function tronquer(texte) {
  const s = normaliser(texte);
  return s.length > LONGUEUR_SOURCE_MAX ? s.slice(0, LONGUEUR_SOURCE_MAX) : s;
}

/**
 * Expression → segments `[{ lit } | { expr }]`, ou null si elle n'est pas statique (variable,
 * ternaire, appel…). Littéraux, gabarits, concaténations `+` et parenthèses sont aplatis.
 */
function segmentsDe(noeud, sf) {
  switch (noeud.kind) {
    case ts.SyntaxKind.StringLiteral:
    case ts.SyntaxKind.NoSubstitutionTemplateLiteral:
      return [{ lit: noeud.text }];
    case ts.SyntaxKind.TemplateExpression: {
      const segments = [{ lit: noeud.head.text }];
      for (const span of noeud.templateSpans) {
        segments.push({ expr: normaliser(span.expression.getText(sf)) });
        segments.push({ lit: span.literal.text });
      }
      return segments;
    }
    case ts.SyntaxKind.ParenthesizedExpression:
      return segmentsDe(noeud.expression, sf);
    case ts.SyntaxKind.BinaryExpression: {
      if (noeud.operatorToken.kind !== ts.SyntaxKind.PlusToken) return null;
      const g = segmentsDe(noeud.left, sf);
      const d = segmentsDe(noeud.right, sf);
      return g && d ? [...g, ...d] : null;
    }
    default:
      return null;
  }
}

/** Fusionne les `lit` adjacents. */
function fusionner(segments) {
  const sortie = [];
  for (const s of segments) {
    const dernier = sortie[sortie.length - 1];
    if (s.lit !== undefined && dernier && dernier.lit !== undefined) dernier.lit += s.lit;
    else sortie.push({ ...s });
  }
  return sortie;
}

/**
 * Deux listes de segments (fr, en) → { fr, en, motif } avec placeholders, ou null si la paire n'est
 * pas extractible (une expression anglaise absente du français, ou nombre différent).
 */
function gabarits(segFr, segEn) {
  const fr = fusionner(segFr);
  const en = fusionner(segEn);
  const exprFr = fr.filter((s) => s.expr !== undefined).map((s) => s.expr);
  const exprEn = en.filter((s) => s.expr !== undefined).map((s) => s.expr);
  if (exprFr.length !== exprEn.length) return null;

  let i = 0;
  const texteFr = fr.map((s) => (s.lit !== undefined ? s.lit : `{${i++}}`)).join("");

  // Chaque expression anglaise → indice français de la même expression, premier non encore utilisé.
  const utilises = new Set();
  const indiceEn = [];
  for (const e of exprEn) {
    const k = exprFr.findIndex((x, idx) => x === e && !utilises.has(idx));
    if (k === -1) return null;
    utilises.add(k);
    indiceEn.push(k);
  }
  let j = 0;
  const texteEn = en.map((s) => (s.lit !== undefined ? s.lit : `{${indiceEn[j++]}}`)).join("");
  return { fr: texteFr, en: texteEn, motif: exprFr.length > 0 };
}

/** Accolade littérale (hors placeholders `{n}` posés par l'extracteur). */
function aAccoladeLitterale(texte, motif) {
  const nu = motif ? texte.replace(/\{\d+\}/g, "") : texte;
  return /[{}]/.test(nu);
}

function attributJsx(attributs, nom) {
  return attributs.properties.find(
    (p) => p.kind === ts.SyntaxKind.JsxAttribute && ts.isIdentifier(p.name) && p.name.text === nom,
  );
}

function segmentsAttribut(attr, sf) {
  const init = attr && attr.initializer;
  if (!init) return null;
  if (init.kind === ts.SyntaxKind.StringLiteral) return [{ lit: init.text }];
  if (init.kind === ts.SyntaxKind.JsxExpression && init.expression) {
    return segmentsDe(init.expression, sf);
  }
  return null;
}

/* ------------------------------------------------------- résolution des tables (ADR-015) --- */

const PROFONDEUR_MAX = 8;
const cacheFichiers = new Map();

function lireSource(chemin) {
  if (cacheFichiers.has(chemin)) return cacheFichiers.get(chemin);
  let sf = null;
  try {
    const texte = fs.readFileSync(chemin, "utf8");
    sf = ts.createSourceFile(
      chemin,
      texte,
      ts.ScriptTarget.Latest,
      true,
      /\.(tsx|jsx)$/.test(chemin) ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
  } catch {
    sf = null;
  }
  cacheFichiers.set(chemin, sf);
  return sf;
}

/** Spécificateur d'import → fichier absolu (relatif, ou `@missionpilot/shared`), ou null. */
function resoudreModule(specif, depuis, racine) {
  let base;
  if (specif === "@missionpilot/shared") base = path.join(racine, "packages/shared/src/index");
  else if (specif.startsWith(".")) base = path.resolve(path.dirname(depuis), specif);
  else return null;
  for (const c of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
    if (/\.(ts|tsx)$/.test(c) && fs.existsSync(c)) return c;
  }
  return null;
}

/** Déballe parenthèses, `as`, `satisfies`, `!`. */
function deballer(n) {
  let x = n;
  for (;;) {
    if (ts.isParenthesizedExpression(x) || ts.isAsExpression(x) || ts.isNonNullExpression(x)) {
      x = x.expression;
    } else if (ts.isSatisfiesExpression && ts.isSatisfiesExpression(x)) x = x.expression;
    else if (ts.isTypeAssertionExpression(x)) x = x.expression;
    else return x;
  }
}

function initialiseurConst(st, nom) {
  if (!ts.isVariableStatement(st) || !(st.declarationList.flags & ts.NodeFlags.Const)) return null;
  for (const d of st.declarationList.declarations) {
    if (ts.isIdentifier(d.name) && d.name.text === nom && d.initializer) return d.initializer;
  }
  return null;
}

/** Export `nom` d'un fichier : initialiseur de `export const`, ré-exports suivis. */
function exporteDe(chemin, nom, racine, profondeur) {
  if (profondeur > PROFONDEUR_MAX) return null;
  const sf = lireSource(chemin);
  if (!sf) return null;
  for (const st of sf.statements) {
    const init = initialiseurConst(st, nom);
    if (init) return init;
  }
  for (const st of sf.statements) {
    if (!ts.isExportDeclaration(st)) continue;
    const specif = st.moduleSpecifier && ts.isStringLiteral(st.moduleSpecifier) ? st.moduleSpecifier.text : null;
    if (!st.exportClause) {
      const cible = specif && resoudreModule(specif, chemin, racine);
      const r = cible && exporteDe(cible, nom, racine, profondeur + 1);
      if (r) return r;
    } else if (ts.isNamedExports(st.exportClause)) {
      for (const e of st.exportClause.elements) {
        if (e.name.text !== nom) continue;
        const source = (e.propertyName ?? e.name).text;
        if (specif) {
          const cible = resoudreModule(specif, chemin, racine);
          return cible ? exporteDe(cible, source, racine, profondeur + 1) : null;
        }
        return resoudreNom(sf, source, sf, racine, profondeur + 1);
      }
    }
  }
  return null;
}

/**
 * Identifiant `nom` vu depuis `site` : const de la portée lexicale (bloc englobant, puis fichier),
 * sinon import nommé. Un paramètre de fonction du même nom masque tout (non résoluble).
 */
function resoudreNom(site, nom, sf, racine, profondeur) {
  if (profondeur > PROFONDEUR_MAX) return null;
  for (let n = site; n; n = n.parent) {
    if (ts.isFunctionLike(n) && n.parameters) {
      for (const p of n.parameters) if (ts.isIdentifier(p.name) && p.name.text === nom) return null;
    }
    const instructions = ts.isBlock(n) || ts.isSourceFile(n) || ts.isModuleBlock(n) ? n.statements : null;
    if (instructions) {
      for (const st of instructions) {
        const init = initialiseurConst(st, nom);
        if (init) return init;
      }
    }
  }
  for (const st of sf.statements) {
    if (!ts.isImportDeclaration(st) || !st.importClause || !ts.isStringLiteral(st.moduleSpecifier)) continue;
    const nb = st.importClause.namedBindings;
    if (!nb || !ts.isNamedImports(nb)) continue;
    for (const e of nb.elements) {
      if (e.name.text !== nom) continue;
      const cible = resoudreModule(st.moduleSpecifier.text, sf.fileName, racine);
      return cible ? exporteDe(cible, (e.propertyName ?? e.name).text, racine, profondeur + 1) : null;
    }
  }
  return null;
}

function nomPropriete(nom) {
  if (ts.isIdentifier(nom) || ts.isStringLiteral(nom) || ts.isNumericLiteral(nom)) return nom.text;
  if (ts.isComputedPropertyName(nom) && ts.isStringLiteral(nom.expression)) return nom.expression.text;
  return null;
}

/** Valeur d'une référence (identifiant, `X.a`, `X["a"]`) → noeud littéral, ou null. */
function valeurDe(n, racine, profondeur) {
  const x = deballer(n);
  if (profondeur > PROFONDEUR_MAX) return null;
  if (ts.isIdentifier(x)) {
    const init = resoudreNom(x, x.text, x.getSourceFile(), racine, profondeur + 1);
    return init ? valeurDe(init, racine, profondeur + 1) : null;
  }
  if (ts.isPropertyAccessExpression(x) || (ts.isElementAccessExpression(x) && ts.isStringLiteral(deballer(x.argumentExpression)))) {
    const objet = valeurDe(x.expression, racine, profondeur + 1);
    if (!objet || !ts.isObjectLiteralExpression(objet)) return null;
    const cle = ts.isPropertyAccessExpression(x) ? x.name.text : deballer(x.argumentExpression).text;
    const v = proprietes(objet, racine, profondeur + 1).get(cle);
    return v ? valeurDe(v, racine, profondeur + 1) : null;
  }
  return x;
}

/** Propriétés d'un objet littéral (décompositions `...X` résolues), clé → noeud valeur. */
function proprietes(objet, racine, profondeur) {
  const sortie = new Map();
  if (profondeur > PROFONDEUR_MAX) return sortie;
  for (const p of objet.properties) {
    if (ts.isPropertyAssignment(p)) {
      const cle = nomPropriete(p.name);
      if (cle !== null) sortie.set(cle, p.initializer);
    } else if (ts.isShorthandPropertyAssignment(p)) {
      sortie.set(p.name.text, p.name);
    } else if (ts.isSpreadAssignment(p)) {
      const v = valeurDe(p.expression, racine, profondeur + 1);
      if (v && ts.isObjectLiteralExpression(v))
        for (const [k, val] of proprietes(v, racine, profondeur + 1)) sortie.set(k, val);
    }
  }
  return sortie;
}

/**
 * Apparie une expression française et sa version anglaise de même forme ; ajoute les paires (fr, en)
 * trouvées à `acc`. Texte statique ou gabarit : une paire. Ternaires et `??` / `||` : branche à
 * branche. Références à des tables (`LIB`, `LIB[k]`, `LIB.a`, imports compris) : clé à clé, indice à
 * indice. Retourne le nombre de feuilles non appariées.
 */
function apparier(frN, enN, acc, racine, profondeur = 0, dansTable = false) {
  if (profondeur > PROFONDEUR_MAX) return 1;
  const fr = deballer(frN);
  const en = deballer(enN);
  const segFr = segmentsDe(fr, fr.getSourceFile());
  const segEn = segmentsDe(en, en.getSourceFile());
  if (segFr && segEn) {
    const g = gabarits(segFr, segEn);
    if (!g) return 1;
    if (!(dansTable && g.fr === g.en)) acc.push(g);
    return 0;
  }
  if (ts.isConditionalExpression(fr) && ts.isConditionalExpression(en)) {
    return (
      apparier(fr.whenTrue, en.whenTrue, acc, racine, profondeur + 1, dansTable) +
      apparier(fr.whenFalse, en.whenFalse, acc, racine, profondeur + 1, dansTable)
    );
  }
  const OU = [ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.BarBarToken];
  if (
    ts.isBinaryExpression(fr) &&
    ts.isBinaryExpression(en) &&
    fr.operatorToken.kind === en.operatorToken.kind &&
    OU.includes(fr.operatorToken.kind)
  ) {
    return (
      apparier(fr.left, en.left, acc, racine, profondeur + 1, dansTable) +
      apparier(fr.right, en.right, acc, racine, profondeur + 1, dansTable)
    );
  }
  // Table indexée par une clé dynamique : toutes les valeurs, clé à clé.
  const tableDe = (x) =>
    ts.isElementAccessExpression(x) && !ts.isStringLiteral(deballer(x.argumentExpression))
      ? valeurDe(x.expression, racine, profondeur + 1)
      : null;
  if (ts.isElementAccessExpression(fr) && ts.isElementAccessExpression(en)) {
    const tFr = tableDe(fr);
    const tEn = tableDe(en);
    if (tFr && tEn) return apparierValeurs(tFr, tEn, acc, racine, profondeur + 1);
  }
  const vFr = valeurDe(fr, racine, profondeur + 1);
  const vEn = valeurDe(en, racine, profondeur + 1);
  if (!vFr || !vEn) return 1;
  if (vFr === fr && vEn === en) return apparierValeurs(fr, en, acc, racine, profondeur + 1, dansTable);
  return apparier(vFr, vEn, acc, racine, profondeur + 1, dansTable);
}

/** Objets clé à clé, tableaux indice à indice ; nombres et booléens ignorés. */
function apparierValeurs(fr, en, acc, racine, profondeur, dansTable = true) {
  if (ts.isObjectLiteralExpression(fr) && ts.isObjectLiteralExpression(en)) {
    const pFr = proprietes(fr, racine, profondeur + 1);
    let echecs = 0;
    for (const [cle, valeur] of proprietes(en, racine, profondeur + 1)) {
      const f = pFr.get(cle);
      if (f) echecs += apparierFeuille(f, valeur, acc, racine, profondeur + 1);
    }
    return echecs;
  }
  if (ts.isArrayLiteralExpression(fr) && ts.isArrayLiteralExpression(en)) {
    let echecs = 0;
    en.elements.forEach((e, i) => {
      const f = fr.elements[i];
      if (f) echecs += apparierFeuille(f, e, acc, racine, profondeur + 1);
    });
    return echecs;
  }
  if (!dansTable) return 1;
  return estScalaire(fr) && estScalaire(en) ? 0 : 1;
}

function estScalaire(n) {
  const x = deballer(n);
  return (
    ts.isNumericLiteral(x) ||
    x.kind === ts.SyntaxKind.TrueKeyword ||
    x.kind === ts.SyntaxKind.FalseKeyword ||
    x.kind === ts.SyntaxKind.NullKeyword ||
    (ts.isPrefixUnaryExpression(x) && ts.isNumericLiteral(x.operand))
  );
}

function apparierFeuille(f, e, acc, racine, profondeur) {
  if (estScalaire(f) && estScalaire(e)) return 0;
  // Fonctions de libellé (`(n) => …`) : hors catalogue statique, ignorées sans échec.
  if (ts.isArrowFunction(deballer(f)) || ts.isFunctionExpression(deballer(f))) return 0;
  return apparier(f, e, acc, racine, profondeur, true);
}

/** Nom local d'un raccourci `const tr = creerTraduire(...)` (appels `tr(fr, en)` extraits). */
function estAppelCreerTraduire(n) {
  return n && ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === "creerTraduire";
}

/**
 * Branches (fr, en) d'un appel de traduction : `t(fr, en)`, `tr(fr, en)` (raccourci local de
 * `creerTraduire`), `creerTraduire(l)(fr, en)`, `traduireValeurs(l, fr, en)`. null sinon.
 */
function branchesAppel(noeud, raccourcis) {
  const c = noeud.expression;
  const n = noeud.arguments.length;
  if (ts.isIdentifier(c) && (c.text === "t" || raccourcis.has(c.text)) && n === 2) return noeud.arguments;
  if (estAppelCreerTraduire(c) && n === 2) return noeud.arguments;
  if (ts.isIdentifier(c) && c.text === "traduireValeurs" && (n === 3 || n === 4))
    return [noeud.arguments[1], noeud.arguments[2]];
  return null;
}

/**
 * @returns {{ paires: {fr:string,en:string,motif:boolean,ligne:number}[],
 *   nonExtractibles: {fichier:string,ligne:number,source:string}[],
 *   accolades: {fichier:string,ligne:number,fr:string,en:string}[], appels: number }}
 *
 * `racine` : racine du dépôt, pour suivre les imports des tables (relatifs, `@missionpilot/shared`).
 */
function extraireDeSource(texte, cheminFichier, racine = path.resolve(__dirname, "..")) {
  const tsx = /\.(tsx|jsx)$/.test(cheminFichier);
  const absolu = path.resolve(racine, cheminFichier);
  const sf = ts.createSourceFile(
    absolu,
    texte,
    ts.ScriptTarget.Latest,
    true,
    tsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const resultat = { paires: [], nonExtractibles: [], accolades: [], appels: 0 };

  const ligneDe = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;

  function ajouter(g, ligne) {
    resultat.paires.push({ fr: g.fr, en: g.en, motif: g.motif, ligne });
    if (aAccoladeLitterale(g.fr, g.motif) || aAccoladeLitterale(g.en, g.motif)) {
      resultat.accolades.push({ fichier: cheminFichier, ligne, fr: g.fr, en: g.en });
    }
  }

  function nonExtractible(noeud) {
    resultat.nonExtractibles.push({
      fichier: cheminFichier,
      ligne: ligneDe(noeud),
      source: tronquer(noeud.getText(sf)),
    });
  }

  /** Appel ou balise : apparie (fr, en) ; non extractible si aucune paire n'en sort. */
  function traiter(noeud, fr, en) {
    if (!fr || !en) return nonExtractible(noeud);
    const acc = [];
    const echecs = apparier(fr, en, acc, racine);
    if (acc.length === 0 || (echecs > 0 && !estTable(fr, en))) return nonExtractible(noeud);
    const ligne = ligneDe(noeud);
    for (const g of acc) ajouter(g, ligne);
  }

  // Une table partiellement appariable (valeurs calculées) garde ses paires sans être signalée.
  function estTable(fr, en) {
    const f = deballer(fr);
    const e = deballer(en);
    return !segmentsDe(f, sf) && !segmentsDe(e, sf);
  }

  // Raccourcis locaux : const tr = creerTraduire(langue).
  const raccourcis = new Set();
  (function v(n) {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text !== "t") {
      if (n.initializer && estAppelCreerTraduire(deballer(n.initializer))) raccourcis.add(n.name.text);
    }
    ts.forEachChild(n, v);
  })(sf);

  function visiter(noeud) {
    if (ts.isCallExpression(noeud)) {
      const br = branchesAppel(noeud, raccourcis);
      if (br) {
        resultat.appels++;
        traiter(noeud, br[0], br[1]);
      }
    } else if (ts.isJsxSelfClosingElement(noeud) || ts.isJsxOpeningElement(noeud)) {
      if (ts.isIdentifier(noeud.tagName) && noeud.tagName.text === "T") {
        resultat.appels++;
        const fr = attributJsx(noeud.attributes, "fr");
        const en = attributJsx(noeud.attributes, "en");
        const valeur = (a) =>
          a && a.initializer
            ? ts.isStringLiteral(a.initializer)
              ? a.initializer
              : ts.isJsxExpression(a.initializer)
                ? a.initializer.expression
                : null
            : null;
        traiter(noeud, valeur(fr), valeur(en));
      }
    } else if (ts.isObjectLiteralExpression(noeud)) {
      extraireVoisins(noeud);
    }
    ts.forEachChild(noeud, visiter);
  }

  /**
   * Objet portant ses deux versions côte à côte : `{ libelle: "…", libelleEn: "…" }` (suffixe `En`)
   * ou `{ fr: "…", en: "…" }` (sans clé es / ar : un objet indexé par langue n'est pas une paire).
   * Seules les valeurs statiques (chaînes, gabarits) sont relevées.
   */
  function extraireVoisins(objet) {
    const props = new Map();
    for (const p of objet.properties) {
      if (!ts.isPropertyAssignment(p)) continue;
      const cle = nomPropriete(p.name);
      if (cle !== null) props.set(cle, p.initializer);
    }
    const couples = [];
    for (const [cle, valeur] of props) {
      if (cle.endsWith("En") && cle.length > 2 && props.has(cle.slice(0, -2)))
        couples.push([props.get(cle.slice(0, -2)), valeur]);
    }
    if (props.has("fr") && props.has("en") && !props.has("es") && !props.has("ar"))
      couples.push([props.get("fr"), props.get("en")]);
    for (const [fr, en] of couples) {
      const segFr = segmentsDe(deballer(fr), sf);
      const segEn = segmentsDe(deballer(en), sf);
      const g = segFr && segEn ? gabarits(segFr, segEn) : null;
      if (g && g.fr !== g.en) ajouter(g, ligneDe(fr));
    }
  }

  visiter(sf);
  return resultat;
}

/* ------------------------------------------------------------------------ agrégation ------- */

function comparer(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * @param {{fichier:string, paires:{fr:string,en:string,motif:boolean}[]}[]} parFichier
 * @returns {{version:1, entrees:{fr:string,en:string,motif:boolean,fichiers:string[]}[], total:number}}
 */
function agreger(parFichier) {
  const index = new Map();
  for (const { fichier, paires } of parFichier) {
    for (const p of paires) {
      const cle = `${p.fr}\u0000${p.en}`;
      let e = index.get(cle);
      if (!e) {
        e = { fr: p.fr, en: p.en, motif: p.motif, fichiers: new Set() };
        index.set(cle, e);
      }
      e.fichiers.add(fichier);
    }
  }
  const entrees = [...index.values()]
    .map((e) => ({ fr: e.fr, en: e.en, motif: e.motif, fichiers: [...e.fichiers].sort(comparer) }))
    .sort((a, b) => comparer(a.fr, b.fr) || comparer(a.en, b.en));
  return { version: 1, entrees, total: entrees.length };
}

/**
 * Découpe en morceaux d'environ `taille` entrées, groupées par premier fichier d'apparition.
 * Déterministe : morceaux de tailles équilibrées (écart ≤ 1).
 */
function decouper(entrees, taille = TAILLE_DECOUPAGE_DEFAUT) {
  const t = Number.isFinite(taille) && taille > 0 ? Math.floor(taille) : TAILLE_DECOUPAGE_DEFAUT;
  const triees = [...entrees].sort(
    (a, b) =>
      comparer(a.fichiers[0] ?? "", b.fichiers[0] ?? "") ||
      comparer(a.fr, b.fr) ||
      comparer(a.en, b.en),
  );
  if (triees.length === 0) return [];
  const sur = Math.ceil(triees.length / t);
  const base = Math.floor(triees.length / sur);
  const reste = triees.length % sur;
  const morceaux = [];
  let debut = 0;
  for (let i = 0; i < sur; i++) {
    const n = base + (i < reste ? 1 : 0);
    morceaux.push({ morceau: i + 1, sur, entrees: triees.slice(debut, debut + n) });
    debut += n;
  }
  return morceaux;
}

/* ----------------------------------------------------------------------------- CLI --------- */

function listerFichiers(dossier, racine, sortie = []) {
  for (const d of fs.readdirSync(dossier, { withFileTypes: true })) {
    if (d.name === "node_modules" || d.name === ".next") continue;
    const complet = path.join(dossier, d.name);
    if (d.isDirectory()) listerFichiers(complet, racine, sortie);
    else if (
      /\.(ts|tsx)$/.test(d.name) &&
      !/\.test\.(ts|tsx)$/.test(d.name) &&
      !/\.d\.ts$/.test(d.name)
    ) {
      sortie.push(complet);
    }
  }
  return sortie;
}

function analyserArgs(argv) {
  const opts = { decouper: null, racine: path.resolve(__dirname, ".."), sortie: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--decouper") {
      const suivant = argv[i + 1];
      if (suivant !== undefined && /^\d+$/.test(suivant)) {
        opts.decouper = Number(suivant);
        i++;
      } else {
        opts.decouper = TAILLE_DECOUPAGE_DEFAUT;
      }
    } else if (a === "--racine") opts.racine = path.resolve(argv[++i]);
    else if (a === "--sortie") opts.sortie = path.resolve(argv[++i]);
    else throw new Error(`Argument inconnu : ${a}`);
  }
  if (!opts.sortie) opts.sortie = path.join(opts.racine, "apps/web/src/i18n/source");
  return opts;
}

/** JSON indenté 2 ; formaté par prettier (config du dépôt) quand il est installé : `format --check` passe. */
async function serialiser(valeur, fichier) {
  const brut = JSON.stringify(valeur, null, 2) + "\n";
  try {
    const prettier = require("prettier");
    const config = (await prettier.resolveConfig(fichier)) ?? {};
    return await prettier.format(brut, { ...config, parser: "json" });
  } catch {
    return brut;
  }
}

async function ecrire(fichier, valeur) {
  fs.mkdirSync(path.dirname(fichier), { recursive: true });
  fs.writeFileSync(fichier, await serialiser(valeur, fichier));
}

async function principal(argv) {
  const debut = Date.now();
  const opts = analyserArgs(argv);
  // Le partagé (libellés de rôles…) est lu aussi : ses tables fr / en s'affichent dans le web.
  const fichiers = DOSSIERS_SOURCE.flatMap((d) => {
    const dossier = path.join(opts.racine, d);
    return fs.existsSync(dossier) ? listerFichiers(dossier, opts.racine) : [];
  })
    .map((f) => path.relative(opts.racine, f).split(path.sep).join("/"))
    .sort(comparer);

  let appels = 0;
  const parFichier = [];
  const nonExtractibles = [];
  const accolades = [];
  for (const rel of fichiers) {
    const texte = fs.readFileSync(path.join(opts.racine, rel), "utf8");
    const r = extraireDeSource(texte, rel, opts.racine);
    appels += r.appels;
    nonExtractibles.push(...r.nonExtractibles);
    accolades.push(...r.accolades);
    if (r.paires.length > 0) parFichier.push({ fichier: rel, paires: r.paires });
  }
  const agrege = agreger(parFichier);
  const nbMotifs = agrege.entrees.filter((e) => e.motif).length;

  await ecrire(path.join(opts.sortie, "web.json"), agrege);
  await ecrire(path.join(opts.sortie, "non-extractibles.json"), nonExtractibles);
  await ecrire(path.join(opts.sortie, "accolades.json"), accolades);

  let nbChunks = 0;
  if (opts.decouper !== null) {
    const dossierChunks = path.join(opts.sortie, "chunks");
    fs.mkdirSync(dossierChunks, { recursive: true });
    for (const f of fs.readdirSync(dossierChunks)) {
      if (/^web-\d+\.json$/.test(f)) fs.rmSync(path.join(dossierChunks, f));
    }
    const morceaux = decouper(agrege.entrees, opts.decouper);
    nbChunks = morceaux.length;
    for (const m of morceaux) {
      await ecrire(path.join(dossierChunks, `web-${String(m.morceau).padStart(3, "0")}.json`), m);
    }
  }

  const lignes = [
    `Fichiers scannés        : ${fichiers.length}`,
    `Appels t( / <T trouvés  : ${appels}`,
    `Paires uniques (fr, en) : ${agrege.total}`,
    `  dont motifs           : ${nbMotifs}`,
    `Non extractibles        : ${nonExtractibles.length}`,
    `Accolades littérales    : ${accolades.length} (voir accolades.json)`,
  ];
  if (opts.decouper !== null) lignes.push(`Chunks (cible ${opts.decouper})   : ${nbChunks}`);
  lignes.push(`Durée                   : ${((Date.now() - debut) / 1000).toFixed(1)} s`);
  if (nonExtractibles.length > 0) {
    lignes.push("", "Premiers non extractibles :");
    for (const n of nonExtractibles.slice(0, 15)) {
      lignes.push(`  ${n.fichier}:${n.ligne}  ${n.source.slice(0, 100)}`);
    }
  }
  console.log(lignes.join("\n"));
}

module.exports = { extraireDeSource, agreger, decouper, analyserArgs, principal };

if (require.main === module) {
  principal(process.argv.slice(2)).catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
