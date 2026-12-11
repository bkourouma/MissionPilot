#!/usr/bin/env node
/**
 * Codemod typé : choix « non français ? anglais : français » -> traduction par catalogue (ADR-015).
 *
 * Le codemod `i18n-codemod-langue.cjs` a laissé des sites `langue !== "fr" ? EN : FR` (et leurs
 * variantes) qui rendent l'ANGLAIS en es et en ar, sans passer par le catalogue. Celui-ci les réécrit :
 *
 *   langue !== "fr" ? "Save" : "Enregistrer"        ->  creerTraduire(langue)("Enregistrer", "Save")
 *   (langue !== "fr" ? LIB_EN : LIB)[k]   (chaîne)  ->  creerTraduire(langue)(LIB[k], LIB_EN[k])
 *   langue !== "fr" ? LIB_EN : LIB        (objet)   ->  traduireValeurs(langue, LIB, LIB_EN)
 *   (fr: string, en: string) => (langue !== "fr" ? en : fr)  ->  creerTraduire(langue)
 *   if (langue !== "fr") return EN; return FR;      ->  return creerTraduire(langue)(FR, EN);
 *
 * Conditions reconnues : `X ===/!==/==/!= "fr"` (X typé union de codes de langue contenant "fr"),
 * leur négation `!`, et un identifiant `const en = X !== "fr"` (X identifiant visible au site).
 * Branches : deux chaînes (type string), ou deux objets non appelables (tables, listes). Le reste
 * (nombres, booléens, fonctions, chaîne | undefined, codes de locale « en-GB »…) n'est pas touché et
 * est listé avec `--rapport`. Un `const en = X !== "fr"` devenu inutilisé est supprimé.
 *
 * Usage : node scripts/i18n-codemod-ternaires.cjs [--ecrire] [--rapport] [--exclure <glob>]...
 * Sans --ecrire : simulation. Plusieurs passes (sites imbriqués), puis `prettier --write` sur les
 * seuls fichiers modifiés.
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { creerProgramme, globVersRegex } = require("./i18n-codemod-langue.cjs");

function creerExclusion(globs) {
  const regexes = globs.map(globVersRegex);
  return (relatif) => regexes.some((r) => r.test(relatif));
}

const RACINE = path.resolve(__dirname, "..");
const TSCONFIGS = ["apps/web/tsconfig.json", "packages/shared/tsconfig.json"];
const CODES = new Set(["fr", "en", "es", "ar"]);
const MODULE_PARTAGE = "@missionpilot/shared";
const PASSES_MAX = 4;

function chargerTypescript() {
  return require(require.resolve("typescript", { paths: [RACINE] }));
}

/* ------------------------------------------------------------------------- types ---------- */

/** Union de littéraux de chaîne tous dans {fr,en,es,ar}, >= 2 membres, contenant "fr". */
function estTypeLangue(ts, type) {
  const membres = type.isUnion() ? type.types : [type];
  if (membres.length < 2) return false;
  const valeurs = [];
  for (const m of membres) {
    if (!(m.flags & ts.TypeFlags.StringLiteral)) return false;
    valeurs.push(m.value);
  }
  return valeurs.every((v) => CODES.has(v)) && valeurs.includes("fr");
}

/** Membres d'un type, contrainte de base des génériques (`Record<T, string>[T]`) comprise. */
function membresDe(type, checker) {
  const base = (checker && checker.getBaseConstraintOfType(type)) || type;
  return base.isUnion() ? base.types : [base];
}

function estTypeChaine(ts, type, checker, accepterVide = false) {
  const membres = membresDe(type, checker);
  const VIDE = accepterVide ? ts.TypeFlags.Undefined | ts.TypeFlags.Null : 0;
  const CHAINE =
    ts.TypeFlags.String |
    ts.TypeFlags.StringLiteral |
    ts.TypeFlags.TemplateLiteral |
    ts.TypeFlags.StringMapping;
  return (
    membres.some((m) => (m.flags & CHAINE) !== 0) &&
    membres.every((m) => (m.flags & (CHAINE | VIDE)) !== 0)
  );
}

function estTypeObjet(ts, checker, type) {
  const membres = membresDe(type, checker);
  return (
    membres.length > 0 &&
    membres.every(
      (m) =>
        (m.flags & ts.TypeFlags.Object) !== 0 &&
        m.getCallSignatures().length === 0 &&
        m.getConstructSignatures().length === 0,
    )
  );
}

/* --------------------------------------------------------------------- syntaxe ------------ */

function deparentheser(ts, n) {
  let x = n;
  while (ts.isParenthesizedExpression(x)) x = x.expression;
  return x;
}

function estLitteralFr(ts, n) {
  return (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && n.text === "fr";
}

/** Expression sans effet de bord, recopiable : identifiant, littéral, accès de propriétés purs. */
function estPure(ts, n) {
  const x = deparentheser(ts, n);
  if (ts.isIdentifier(x) || ts.isStringLiteral(x) || ts.isNumericLiteral(x)) return true;
  if (ts.isNoSubstitutionTemplateLiteral(x)) return true;
  if (ts.isPropertyAccessExpression(x)) return estPure(ts, x.expression);
  if (ts.isElementAccessExpression(x))
    return estPure(ts, x.expression) && estPure(ts, x.argumentExpression);
  if (ts.isAsExpression(x) || ts.isNonNullExpression(x) || ts.isSatisfiesExpression?.(x))
    return estPure(ts, x.expression);
  return false;
}

/** Texte d'une branche, parenthésé s'il n'est pas atomique (pour `X[k]`). */
function texteAtomique(ts, n, sf) {
  const x = deparentheser(ts, n);
  const t = x.getText(sf);
  if (ts.isIdentifier(x) || ts.isPropertyAccessExpression(x) || ts.isElementAccessExpression(x))
    return t;
  return `(${t})`;
}

/** Code de locale ou texte sans lettre : pas un texte d'interface. */
function estNonTexte(ts, n) {
  const x = deparentheser(ts, n);
  if (!(ts.isStringLiteral(x) || ts.isNoSubstitutionTemplateLiteral(x))) return false;
  return CODES.has(x.text) || /^[a-z]{2}-[A-Za-z0-9]{2,8}$/.test(x.text) || !/\p{L}/u.test(x.text);
}

/* -------------------------------------------------------------- analyse d'un fichier ------ */

/**
 * Condition de langue : { langue: texte de l'expression de langue, enSiVrai } ou null.
 * `site` : noeud où le code réécrit sera placé (portée de l'identifiant de langue).
 */
function analyserCondition(ts, checker, cond, site) {
  let x = deparentheser(ts, cond);
  let inverse = false;
  while (ts.isPrefixUnaryExpression(x) && x.operator === ts.SyntaxKind.ExclamationToken) {
    inverse = !inverse;
    x = deparentheser(ts, x.operand);
  }
  const r = comparaisonFr(ts, checker, x);
  if (r) return { langue: r.langue.getText(), enSiVrai: r.enSiVrai !== inverse };
  if (ts.isIdentifier(x)) {
    const sym = checker.getSymbolAtLocation(x);
    const decl = sym?.valueDeclaration;
    if (!decl || !ts.isVariableDeclaration(decl) || !decl.initializer) return null;
    if (!(ts.getCombinedNodeFlags(decl) & ts.NodeFlags.Const)) return null;
    let init = deparentheser(ts, decl.initializer);
    let inv2 = false;
    while (ts.isPrefixUnaryExpression(init) && init.operator === ts.SyntaxKind.ExclamationToken) {
      inv2 = !inv2;
      init = deparentheser(ts, init.operand);
    }
    const c = comparaisonFr(ts, checker, init);
    if (!c || !ts.isIdentifier(c.langue)) return null;
    // L'identifiant de langue doit désigner le même symbole au site réécrit.
    const symLangue = checker.getSymbolAtLocation(c.langue);
    const visible = checker
      .getSymbolsInScope(site, ts.SymbolFlags.Value)
      .find((s) => s.name === c.langue.text);
    if (!symLangue || visible !== symLangue) return null;
    return { langue: c.langue.text, enSiVrai: (c.enSiVrai !== inv2) !== inverse };
  }
  return null;
}

function comparaisonFr(ts, checker, x) {
  if (!ts.isBinaryExpression(x)) return null;
  const op = x.operatorToken.kind;
  const egal = op === ts.SyntaxKind.EqualsEqualsEqualsToken || op === ts.SyntaxKind.EqualsEqualsToken;
  const diff =
    op === ts.SyntaxKind.ExclamationEqualsEqualsToken || op === ts.SyntaxKind.ExclamationEqualsToken;
  if (!egal && !diff) return null;
  let autre = null;
  if (estLitteralFr(ts, x.right)) autre = x.left;
  else if (estLitteralFr(ts, x.left)) autre = x.right;
  if (!autre || !estTypeLangue(ts, checker.getTypeAtLocation(autre))) return null;
  return { langue: deparentheser(ts, autre), enSiVrai: diff };
}

/**
 * Remplacement d'un choix (fr, en) placé en `noeud` : { debut, fin, texte, besoin } ou { refus }.
 */
function remplacementChoix(ts, checker, sf, noeud, langue, fr, en) {
  const tFr = checker.getTypeAtLocation(fr);
  const tEn = checker.getTypeAtLocation(en);
  if (estNonTexte(ts, fr) || estNonTexte(ts, en)) return { refus: "code ou texte sans lettre" };
  if (estTypeChaine(ts, tFr, checker) && estTypeChaine(ts, tEn, checker)) {
    return {
      texte: `creerTraduire(${langue})(${deparentheser(ts, fr).getText(sf)}, ${deparentheser(ts, en).getText(sf)})`,
      besoin: "creerTraduire",
    };
  }
  const objetOuTexte = (t) =>
    estTypeObjet(ts, checker, t) || estTypeChaine(ts, t, checker, true);
  if (objetOuTexte(tFr) && objetOuTexte(tEn)) {
    return {
      texte: `traduireValeurs(${langue}, ${deparentheser(ts, fr).getText(sf)}, ${deparentheser(ts, en).getText(sf)})`,
      besoin: "traduireValeurs",
    };
  }
  return { refus: `types ${checker.typeToString(tFr)} / ${checker.typeToString(tEn)}` };
}

/** Une instruction `return X;` (seule, ou seule d'un bloc) -> X, sinon null. */
function retourUnique(ts, st) {
  if (!st) return null;
  if (ts.isReturnStatement(st)) return st.expression ?? null;
  if (ts.isBlock(st) && st.statements.length === 1 && ts.isReturnStatement(st.statements[0]))
    return st.statements[0].expression ?? null;
  return null;
}

function contientCommentaire(ts, texte) {
  const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.Standard, texte);
  for (let k = scanner.scan(); k !== ts.SyntaxKind.EndOfFileToken; k = scanner.scan()) {
    if (k === ts.SyntaxKind.SingleLineCommentTrivia || k === ts.SyntaxKind.MultiLineCommentTrivia)
      return true;
  }
  return false;
}

function analyserFichier(ts, checker, sf) {
  const candidats = [];
  const refus = [];
  const ligneDe = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const avant = (n) => n.getText(sf).replace(/\s+/g, " ").slice(0, 140);

  function noter(noeud, r, extra = {}) {
    if (r.refus) {
      refus.push({ ligne: ligneDe(noeud), avant: avant(noeud), raison: r.refus });
      return;
    }
    candidats.push({
      debut: extra.debut ?? noeud.getStart(sf),
      fin: extra.fin ?? noeud.end,
      texte: r.texte,
      besoin: r.besoin,
      ligne: ligneDe(noeud),
      avant: avant(noeud),
    });
  }

  function visiter(noeud) {
    if (ts.isConditionalExpression(noeud)) {
      const c = analyserCondition(ts, checker, noeud.condition, noeud);
      if (c) {
        const en = c.enSiVrai ? noeud.whenTrue : noeud.whenFalse;
        const fr = c.enSiVrai ? noeud.whenFalse : noeud.whenTrue;
        traiterTernaire(noeud, c.langue, fr, en);
      }
    } else if (ts.isIfStatement(noeud)) {
      traiterSi(noeud);
    }
    ts.forEachChild(noeud, visiter);
  }

  function traiterTernaire(noeud, langue, fr, en) {
    // (fr: string, en: string) => (langue !== "fr" ? en : fr)  ->  creerTraduire(langue)
    let haut = noeud;
    while (ts.isParenthesizedExpression(haut.parent)) haut = haut.parent;
    const parent = haut.parent;
    const frN = deparentheser(ts, fr);
    const enN = deparentheser(ts, en);
    if (
      ts.isArrowFunction(parent) &&
      parent.body === haut &&
      parent.parameters.length === 2 &&
      parent.parameters.every((p) => ts.isIdentifier(p.name) && !p.initializer && !p.dotDotDotToken) &&
      ts.isIdentifier(frN) &&
      ts.isIdentifier(enN) &&
      frN.text === parent.parameters[0].name.text &&
      enN.text === parent.parameters[1].name.text &&
      estTypeChaine(ts, checker.getTypeAtLocation(frN), checker)
    ) {
      noter(parent, { texte: `creerTraduire(${langue})`, besoin: "creerTraduire" });
      return;
    }
    // (cond ? TABLE_EN : TABLE)[k]  ->  creerTraduire(langue)(TABLE[k], TABLE_EN[k])  si chaîne
    if (
      (ts.isElementAccessExpression(parent) || ts.isPropertyAccessExpression(parent)) &&
      parent.expression === haut &&
      estTypeChaine(ts, checker.getTypeAtLocation(parent), checker)
    ) {
      const point = parent.questionDotToken ? "?." : ts.isPropertyAccessExpression(parent) ? "." : "";
      let suffixe = null;
      if (ts.isPropertyAccessExpression(parent)) suffixe = `${point}${parent.name.getText(sf)}`;
      else if (estPure(ts, parent.argumentExpression))
        suffixe = `${point}[${parent.argumentExpression.getText(sf)}]`;
      if (suffixe) {
        noter(parent, {
          texte: `creerTraduire(${langue})(${texteAtomique(ts, fr, sf)}${suffixe}, ${texteAtomique(ts, en, sf)}${suffixe})`,
          besoin: "creerTraduire",
        });
        return;
      }
    }
    noter(noeud, remplacementChoix(ts, checker, sf, noeud, langue, fr, en));
  }

  function traiterSi(si) {
    const c = analyserCondition(ts, checker, si.expression, si);
    if (!c) return;
    const alors = retourUnique(ts, si.thenStatement);
    if (!alors) return;
    let sinon = null;
    let fin = si.end;
    if (si.elseStatement) {
      sinon = retourUnique(ts, si.elseStatement);
    } else if (ts.isBlock(si.parent) || ts.isSourceFile(si.parent)) {
      const liste = si.parent.statements;
      const suivant = liste[liste.indexOf(si) + 1];
      if (suivant && ts.isReturnStatement(suivant) && suivant.expression) {
        sinon = suivant.expression;
        fin = suivant.end;
      }
    }
    if (!sinon) return;
    if (contientCommentaire(ts, sf.text.slice(si.getStart(sf), fin))) {
      refus.push({ ligne: ligneDe(si), avant: avant(si), raison: "commentaire dans le si" });
      return;
    }
    const en = c.enSiVrai ? alors : sinon;
    const fr = c.enSiVrai ? sinon : alors;
    const r = remplacementChoix(ts, checker, sf, si, c.langue, fr, en);
    if (r.refus) return noter(si, r);
    noter(si, { texte: `return ${r.texte};`, besoin: r.besoin }, { fin });
  }

  visiter(sf);
  // Imbriqués : seul le plus externe est réécrit à cette passe (le suivant à la passe d'après).
  candidats.sort((a, b) => a.debut - b.debut || b.fin - a.fin);
  const retenus = [];
  let finCourante = -1;
  for (const c of candidats) {
    if (c.debut < finCourante) continue;
    retenus.push(c);
    finCourante = c.fin;
  }
  return { remplacements: retenus, refus };
}

/* -------------------------------------------------------------------- imports ------------- */

function ajouterImports(ts, texte, chemin, besoins) {
  if (besoins.size === 0) return texte;
  const relatif = path.relative(RACINE, chemin).split(path.sep).join("/");
  const dansPartage = relatif.startsWith("packages/shared/src/");
  if (dansPartage && relatif === "packages/shared/src/langue.ts") return texte;
  let specif = MODULE_PARTAGE;
  if (dansPartage) {
    specif = path
      .relative(path.dirname(chemin), path.join(RACINE, "packages/shared/src/langue"))
      .split(path.sep)
      .join("/");
    if (!specif.startsWith(".")) specif = `./${specif}`;
  }
  const sf = ts.createSourceFile(chemin, texte, ts.ScriptTarget.Latest, true);
  const imports = sf.statements.filter(ts.isImportDeclaration);
  const cible = imports.find(
    (i) =>
      ts.isStringLiteral(i.moduleSpecifier) &&
      i.moduleSpecifier.text === specif &&
      i.importClause &&
      !i.importClause.isTypeOnly &&
      i.importClause.namedBindings &&
      ts.isNamedImports(i.importClause.namedBindings),
  );
  const noms = [...besoins].sort();
  if (cible) {
    const nb = cible.importClause.namedBindings;
    const deja = new Set(nb.elements.map((e) => e.name.text));
    const manquants = noms.filter((n) => !deja.has(n));
    if (manquants.length === 0) return texte;
    const elements = nb.elements.map((e) => e.getText(sf));
    const nouveau = `{ ${[...elements, ...manquants].join(", ")} }`;
    return texte.slice(0, nb.getStart(sf)) + nouveau + texte.slice(nb.end);
  }
  const ligne = `import { ${noms.join(", ")} } from "${specif}";\n`;
  const dernier = imports[imports.length - 1];
  if (dernier) return texte.slice(0, dernier.end) + "\n" + ligne.trimEnd() + texte.slice(dernier.end);
  // Pas d'import : après les directives ("use client"…).
  let pos = 0;
  for (const st of sf.statements) {
    if (ts.isExpressionStatement(st) && ts.isStringLiteral(st.expression)) pos = st.end;
    else break;
  }
  return pos === 0 ? ligne + texte : texte.slice(0, pos) + "\n" + ligne + texte.slice(pos);
}

/* ------------------------------------------------- `const en = langue !== "fr"` inutilisés --- */

function supprimerDrapeauxInutiles(ts, texte, chemin) {
  const sf = ts.createSourceFile(chemin, texte, ts.ScriptTarget.Latest, true);
  const suppressions = [];
  // Occurrences d'un nom dans un noeud (portée du drapeau : son bloc englobant).
  const occurrences = (racine, nom) => {
    let n = 0;
    (function v(x) {
      if (ts.isIdentifier(x) && x.text === nom) n++;
      ts.forEachChild(x, v);
    })(racine);
    return n;
  };
  (function v(n) {
    if (
      ts.isVariableStatement(n) &&
      n.declarationList.flags & ts.NodeFlags.Const &&
      n.declarationList.declarations.length === 1
    ) {
      const d = n.declarationList.declarations[0];
      const init = d.initializer && deparentheser(ts, d.initializer);
      if (
        init &&
        ts.isIdentifier(d.name) &&
        ts.isBinaryExpression(init) &&
        (estLitteralFr(ts, init.right) || estLitteralFr(ts, init.left)) &&
        occurrences(n.parent, d.name.text) === 1 &&
        !(n.modifiers ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
      ) {
        suppressions.push({ debut: n.getFullStart(), fin: n.end });
      }
    }
    ts.forEachChild(n, v);
  })(sf);
  let sortie = texte;
  for (const s of suppressions.sort((a, b) => b.debut - a.debut))
    sortie = sortie.slice(0, s.debut) + sortie.slice(s.fin);
  return sortie;
}

/* --------------------------------------------------------------------------- CLI ---------- */

function appliquer(texte, remplacements) {
  let sortie = texte;
  for (const r of [...remplacements].sort((a, b) => b.debut - a.debut))
    sortie = sortie.slice(0, r.debut) + r.texte + sortie.slice(r.fin);
  return sortie;
}

/** Transforme un fichier d'un programme : { texte, changements, refus, modifie }. */
function transformerFichier(ts, programme, cheminAbsolu) {
  const sf = programme.getSourceFile(cheminAbsolu);
  if (!sf) return null;
  const { remplacements, refus } = analyserFichier(ts, programme.getTypeChecker(), sf);
  if (remplacements.length === 0) return { texte: sf.text, changements: [], refus, modifie: false };
  let texte = appliquer(sf.text, remplacements);
  texte = ajouterImports(ts, texte, cheminAbsolu, new Set(remplacements.map((r) => r.besoin)));
  texte = supprimerDrapeauxInutiles(ts, texte, cheminAbsolu);
  return { texte, changements: remplacements, refus, modifie: true };
}

function lireArguments(argv) {
  const opts = { ecrire: false, rapport: false, exclure: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--ecrire") opts.ecrire = true;
    else if (a === "--rapport") opts.rapport = true;
    else if (a === "--exclure") opts.exclure.push(argv[++i]);
    else throw new Error(`Option inconnue : ${a}`);
  }
  return opts;
}

function principal(argv) {
  const opts = lireArguments(argv);
  const ts = chargerTypescript();
  const exclu = creerExclusion(opts.exclure);
  const modifies = new Set();
  let total = 0;
  const refusTous = new Map();
  for (let passe = 1; passe <= (opts.ecrire ? PASSES_MAX : 1); passe++) {
    let changesPasse = 0;
    const vus = new Set();
    for (const tsconfig of TSCONFIGS) {
      const programme = creerProgramme(ts, path.join(RACINE, tsconfig));
      for (const sf of programme.getSourceFiles()) {
        const absolu = path.resolve(sf.fileName);
        const relatif = path.relative(RACINE, absolu).split(path.sep).join("/");
        if (relatif.startsWith("..") || relatif.includes("node_modules/") || relatif.includes(".next/"))
          continue;
        if (sf.isDeclarationFile || vus.has(relatif) || /\.test\.tsx?$/.test(relatif)) continue;
        // Le partagé est traité avec son propre tsconfig (imports relatifs).
        if (tsconfig.startsWith("apps/web") && relatif.startsWith("packages/")) continue;
        vus.add(relatif);
        if (exclu(relatif)) continue;
        const r = transformerFichier(ts, programme, absolu);
        if (!r) continue;
        for (const x of r.refus) refusTous.set(`${relatif}:${x.ligne}`, `${x.raison}  ${x.avant}`);
        if (!r.modifie) continue;
        changesPasse += r.changements.length;
        modifies.add(relatif);
        if (opts.rapport || !opts.ecrire)
          for (const c of r.changements)
            console.log(`${relatif}:${c.ligne}  ${c.avant}  ->  ${c.texte.slice(0, 160)}`);
        if (opts.ecrire) fs.writeFileSync(absolu, r.texte);
      }
    }
    total += changesPasse;
    console.log(`Passe ${passe} : ${changesPasse} site(s).`);
    if (changesPasse === 0) break;
  }
  if (opts.rapport) {
    console.log(`\nNon réécrits (${refusTous.size}) :`);
    for (const [k, v] of refusTous) console.log(`  ${k}  ${v}`);
  }
  console.log(
    `${total} site(s) dans ${modifies.size} fichier(s)${opts.ecrire ? " réécrit(s)" : " (simulation)"}.`,
  );
  if (opts.ecrire && modifies.size > 0) {
    const liste = [...modifies];
    for (let i = 0; i < liste.length; i += 25) {
      const r = spawnSync("npx", ["prettier", "--write", ...liste.slice(i, i + 25).map((f) => `"${f}"`)], {
        cwd: RACINE,
        stdio: "inherit",
        shell: true,
      });
      if (r.status !== 0) process.exitCode = r.status ?? 1;
    }
  }
}

module.exports = { analyserFichier, transformerFichier, ajouterImports, supprimerDrapeauxInutiles };

if (require.main === module) principal(process.argv.slice(2));
