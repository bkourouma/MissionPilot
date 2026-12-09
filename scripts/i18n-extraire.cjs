#!/usr/bin/env node
/**
 * Extracteur des textes à traduire de apps/web/src (ADR-015).
 *
 * Parse l'AST (compilateur `typescript`, sans type-checker) des .ts/.tsx hors tests et .d.ts, et
 * relève les paires (fr, en) de :
 *   - `t("fr", "en")` : appel de l'identifiant exact `t` à 2 arguments (`useT()` / `obtenirT()`
 *     renvoient `t`) ; `foo.t(...)` et `t` à un autre nombre d'arguments sont ignorés ;
 *   - `<T fr="…" en="…" />` (attributs chaîne, `{"…"}` ou gabarits).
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

/**
 * @returns {{ paires: {fr:string,en:string,motif:boolean,ligne:number}[],
 *   nonExtractibles: {fichier:string,ligne:number,source:string}[],
 *   accolades: {fichier:string,ligne:number,fr:string,en:string}[], appels: number }}
 */
function extraireDeSource(texte, cheminFichier) {
  const tsx = /\.(tsx|jsx)$/.test(cheminFichier);
  const sf = ts.createSourceFile(
    cheminFichier,
    texte,
    ts.ScriptTarget.Latest,
    false,
    tsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const resultat = { paires: [], nonExtractibles: [], accolades: [], appels: 0 };

  const ligneDe = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;

  function traiter(noeud, segFr, segEn) {
    const ligne = ligneDe(noeud);
    const g = segFr && segEn ? gabarits(segFr, segEn) : null;
    if (!g) {
      resultat.nonExtractibles.push({
        fichier: cheminFichier,
        ligne,
        source: tronquer(noeud.getText(sf)),
      });
      return;
    }
    resultat.paires.push({ fr: g.fr, en: g.en, motif: g.motif, ligne });
    if (aAccoladeLitterale(g.fr, g.motif) || aAccoladeLitterale(g.en, g.motif)) {
      resultat.accolades.push({ fichier: cheminFichier, ligne, fr: g.fr, en: g.en });
    }
  }

  function visiter(noeud) {
    if (
      ts.isCallExpression(noeud) &&
      ts.isIdentifier(noeud.expression) &&
      noeud.expression.text === "t" &&
      noeud.arguments.length === 2
    ) {
      resultat.appels++;
      const [a, b] = noeud.arguments;
      traiter(noeud, segmentsDe(a, sf), segmentsDe(b, sf));
    } else if (ts.isJsxSelfClosingElement(noeud) || ts.isJsxOpeningElement(noeud)) {
      if (ts.isIdentifier(noeud.tagName) && noeud.tagName.text === "T") {
        resultat.appels++;
        const fr = segmentsAttribut(attributJsx(noeud.attributes, "fr"), sf);
        const en = segmentsAttribut(attributJsx(noeud.attributes, "en"), sf);
        traiter(noeud, fr, en);
      }
    }
    ts.forEachChild(noeud, visiter);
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
  const src = path.join(opts.racine, "apps/web/src");
  const fichiers = listerFichiers(src, opts.racine)
    .map((f) => path.relative(opts.racine, f).split(path.sep).join("/"))
    .sort(comparer);

  let appels = 0;
  const parFichier = [];
  const nonExtractibles = [];
  const accolades = [];
  for (const rel of fichiers) {
    const texte = fs.readFileSync(path.join(opts.racine, rel), "utf8");
    const r = extraireDeSource(texte, rel);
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
