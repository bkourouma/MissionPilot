#!/usr/bin/env node
/**
 * Codemod typé : la langue suit les valeurs mises en forme (ADR-015).
 *
 * 1. **Alignement** dans une traduction `t(fr, en)`, `creerTraduire(l)(fr, en)` ou
 *    `traduireValeurs(l, fr, en)` : le français appelle souvent un formateur sans langue
 *    (`formaterDate(d)`) quand l'anglais la passe (`formaterDate(d, "UTC", langue)`). Les deux gabarits
 *    n'ont alors pas la même expression : l'extracteur ne peut pas les apparier (« non extractible »),
 *    et en es / ar la valeur insérée dans la traduction reste au format français. L'appel français est
 *    remplacé par l'appel anglais quand celui-ci ne fait qu'ajouter des arguments : `undefined`, la
 *    valeur par défaut du paramètre (même texte), et en dernier une expression typée langue. En
 *    français le rendu ne change pas (les défauts valent ceux de « fr »).
 *
 * 2. **Formateurs sans langue** (`--formateurs`) : un appel à une fonction de `lib/format.ts`,
 *    `lib/semaine.ts` ou `lib/previsions.ts` dont le paramètre `langue` (type langue, défaut « fr »)
 *    est omis reçoit la langue quand un identifiant `langue` de type langue est visible au site
 *    (paramètres intermédiaires omis : `undefined`). Dates, mois, heures et nombres suivent alors la
 *    langue de l'interface. Les autres appels sont listés avec `--rapport`.
 *
 * Usage : node scripts/i18n-codemod-aligner-langue.cjs [--ecrire] [--formateurs] [--rapport]
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { creerProgramme } = require("./i18n-codemod-langue.cjs");

const RACINE = path.resolve(__dirname, "..");
const TSCONFIG = "apps/web/tsconfig.json";
const CODES = new Set(["fr", "en", "es", "ar"]);
const MODULES_FORMATEURS = ["apps/web/src/lib/format.ts", "apps/web/src/lib/semaine.ts", "apps/web/src/lib/previsions.ts"];

function chargerTypescript() {
  return require(require.resolve("typescript", { paths: [RACINE] }));
}

function estTypeLangue(ts, type) {
  const membres = type.isUnion() ? type.types : [type];
  if (membres.length < 2) return false;
  return membres.every((m) => m.flags & ts.TypeFlags.StringLiteral && CODES.has(m.value));
}

function deparentheser(ts, n) {
  let x = n;
  while (ts.isParenthesizedExpression(x)) x = x.expression;
  return x;
}

/** Les deux branches (fr, en) d'un appel de traduction, ou null. */
function branchesTraduction(ts, appel) {
  const c = appel.expression;
  if (ts.isIdentifier(c) && c.text === "t" && appel.arguments.length === 2)
    return [appel.arguments[0], appel.arguments[1]];
  if (
    ts.isCallExpression(c) &&
    ts.isIdentifier(c.expression) &&
    c.expression.text === "creerTraduire" &&
    appel.arguments.length === 2
  )
    return [appel.arguments[0], appel.arguments[1]];
  if (ts.isIdentifier(c) && c.text === "traduireValeurs" && appel.arguments.length >= 3)
    return [appel.arguments[1], appel.arguments[2]];
  return null;
}

function appelsDe(ts, noeud) {
  const liste = [];
  (function v(n) {
    if (ts.isCallExpression(n)) liste.push(n);
    ts.forEachChild(n, v);
  })(noeud);
  return liste;
}

/** Paramètres de la déclaration résolue d'un appel (ou null). */
function parametresDe(ts, checker, appel) {
  const sig = checker.getResolvedSignature(appel);
  const decl = sig && sig.declaration;
  if (!decl || !decl.parameters) return null;
  return decl.parameters;
}

/** `langue` visible au site et typé langue ? */
function langueVisible(ts, checker, site) {
  const sym = checker.getSymbolsInScope(site, ts.SymbolFlags.Value).find((s) => s.name === "langue");
  return Boolean(sym && estTypeLangue(ts, checker.getTypeOfSymbolAtLocation(sym, site)));
}

/**
 * `enAppel` étend `frAppel` : même fonction, arguments français en tête, puis seulement `undefined`
 * ou défaut du paramètre, et une expression de langue en dernier. Un littéral "en" en dernier
 * (anglais écrit en dur) compte comme langue si `langue` est visible : il sera remplacé par `langue`.
 * Retourne null, ou { litteralEn } (le noeud du littéral à remplacer, ou null).
 */
function etend(ts, checker, sf, frAppel, enAppel) {
  if (frAppel.expression.getText(sf) !== enAppel.expression.getText(sf)) return null;
  const a = frAppel.arguments;
  const b = enAppel.arguments;
  if (b.length <= a.length) return null;
  for (let i = 0; i < a.length; i++) if (a[i].getText(sf) !== b[i].getText(sf)) return null;
  const dernier = deparentheser(ts, b[b.length - 1]);
  let litteralEn = null;
  if (ts.isStringLiteral(dernier) && dernier.text === "en") {
    if (!langueVisible(ts, checker, enAppel)) return null;
    litteralEn = dernier;
  } else if (!estTypeLangue(ts, checker.getTypeAtLocation(dernier))) return null;
  const params = parametresDe(ts, checker, enAppel);
  if (!params) return null;
  if (litteralEn) {
    const p = params[b.length - 1];
    if (!p || !ts.isIdentifier(p.name) || !estTypeLangue(ts, checker.getTypeAtLocation(p))) return null;
  }
  for (let i = a.length; i < b.length - 1; i++) {
    const arg = deparentheser(ts, b[i]);
    if (ts.isIdentifier(arg) && arg.text === "undefined") continue;
    const p = params[i];
    if (!p || !p.initializer || p.initializer.getText() !== arg.getText(sf)) return null;
  }
  return { litteralEn };
}

function aligner(ts, checker, sf) {
  const remplacements = [];
  (function v(n) {
    if (ts.isCallExpression(n)) {
      const br = branchesTraduction(ts, n);
      if (br) {
        const [fr, en] = br;
        const appelsEn = appelsDe(ts, en);
        let finCourante = -1;
        for (const a of appelsDe(ts, fr)) {
          if (a.getStart(sf) < finCourante) continue;
          let r = null;
          const cible = appelsEn.find((e) => (r = etend(ts, checker, sf, a, e)));
          if (!cible) continue;
          let texte = cible.getText(sf);
          if (r.litteralEn) {
            const d = r.litteralEn.getStart(sf) - cible.getStart(sf);
            texte = texte.slice(0, d) + "langue" + texte.slice(d + r.litteralEn.getWidth(sf));
            if (!remplacements.some((x) => x.debut === r.litteralEn.getStart(sf)))
              remplacements.push({
                debut: r.litteralEn.getStart(sf),
                fin: r.litteralEn.end,
                texte: "langue",
                ligne: sf.getLineAndCharacterOfPosition(cible.getStart(sf)).line + 1,
                avant: '"en"',
              });
          }
          remplacements.push({
            debut: a.getStart(sf),
            fin: a.end,
            texte,
            ligne: sf.getLineAndCharacterOfPosition(a.getStart(sf)).line + 1,
            avant: a.getText(sf),
          });
          finCourante = a.end;
        }
        // Les appels de traduction imbriqués sont visités par la récursion : un remplacement à
        // l'intérieur d'un autre est écarté plus bas.
      }
    }
    ts.forEachChild(n, v);
  })(sf);
  return remplacements;
}

function formateurs(ts, checker, sf, fichiersFormateurs, refus) {
  const remplacements = [];
  (function v(n) {
    if (ts.isCallExpression(n)) {
      const sig = checker.getResolvedSignature(n);
      const decl = sig && sig.declaration;
      const params = decl && decl.parameters;
      const fichier = params && path.resolve(decl.getSourceFile().fileName);
      if (fichier && fichiersFormateurs.has(fichier)) {
        const i = params.findIndex((p) => ts.isIdentifier(p.name) && p.name.text === "langue");
        if (i >= 0 && n.arguments.length <= i && params[i].initializer) {
          const ligne = sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
          const visible = checker
            .getSymbolsInScope(n, ts.SymbolFlags.Value)
            .find((s) => s.name === "langue");
          const typeVisible = visible && checker.getTypeOfSymbolAtLocation(visible, n);
          if (typeVisible && estTypeLangue(ts, typeVisible) && !n.arguments.hasTrailingComma) {
            const manquants = [];
            for (let k = n.arguments.length; k < i; k++) manquants.push("undefined");
            manquants.push("langue");
            const pos = n.arguments.end;
            const texte = (n.arguments.length > 0 ? ", " : "") + manquants.join(", ");
            remplacements.push({ debut: pos, fin: pos, texte, ligne, avant: n.getText(sf) });
          } else {
            refus.push({ ligne, avant: n.getText(sf).replace(/\s+/g, " ").slice(0, 120) });
          }
        }
      }
    }
    ts.forEachChild(n, v);
  })(sf);
  return remplacements;
}

function appliquer(texte, remplacements) {
  // Écarte un remplacement inclus dans un autre (le plus externe gagne ; passe suivante sinon).
  const tries = [...remplacements].sort((a, b) => a.debut - b.debut || b.fin - a.fin);
  const retenus = [];
  let fin = -1;
  for (const r of tries) {
    if (r.debut < fin) continue;
    retenus.push(r);
    fin = Math.max(fin, r.fin);
  }
  let sortie = texte;
  for (const r of retenus.sort((a, b) => b.debut - a.debut))
    sortie = sortie.slice(0, r.debut) + r.texte + sortie.slice(r.fin);
  return { texte: sortie, retenus };
}

/** Pour les tests : transforme un fichier d'un programme. */
function transformerFichier(ts, programme, absolu, { formateurs: avecFormateurs = false, fichiersFormateurs = new Set() } = {}) {
  const sf = programme.getSourceFile(absolu);
  if (!sf) return null;
  const checker = programme.getTypeChecker();
  const refus = [];
  const rs = aligner(ts, checker, sf);
  if (avecFormateurs) rs.push(...formateurs(ts, checker, sf, fichiersFormateurs, refus));
  const { texte, retenus } = appliquer(sf.text, rs);
  return { texte, changements: retenus, refus, modifie: retenus.length > 0 };
}

function principal(argv) {
  const opts = { ecrire: argv.includes("--ecrire"), formateurs: argv.includes("--formateurs"), rapport: argv.includes("--rapport") };
  const ts = chargerTypescript();
  const fichiersFormateurs = new Set(MODULES_FORMATEURS.map((f) => path.join(RACINE, f)));
  const modifies = new Set();
  const refusTous = new Map();
  let total = 0;
  for (let passe = 1; passe <= (opts.ecrire ? 4 : 1); passe++) {
    const programme = creerProgramme(ts, path.join(RACINE, TSCONFIG));
    let n = 0;
    for (const sf of programme.getSourceFiles()) {
      const absolu = path.resolve(sf.fileName);
      const relatif = path.relative(RACINE, absolu).split(path.sep).join("/");
      if (!relatif.startsWith("apps/web/src/") || sf.isDeclarationFile || /\.test\.tsx?$/.test(relatif)) continue;
      const r = transformerFichier(ts, programme, absolu, { formateurs: opts.formateurs, fichiersFormateurs });
      for (const x of r.refus) refusTous.set(`${relatif}:${x.ligne}`, x.avant);
      if (!r.modifie) continue;
      n += r.changements.length;
      modifies.add(relatif);
      if (opts.rapport || !opts.ecrire)
        for (const c of r.changements) console.log(`${relatif}:${c.ligne}  ${c.avant.replace(/\s+/g, " ").slice(0, 100)}  +  ${c.texte.slice(0, 100)}`);
      if (opts.ecrire) fs.writeFileSync(absolu, r.texte);
    }
    total += n;
    console.log(`Passe ${passe} : ${n} appel(s).`);
    if (n === 0) break;
  }
  if (opts.rapport && refusTous.size) {
    console.log(`\nFormateurs sans langue visible au site (${refusTous.size}) :`);
    for (const [k, v] of refusTous) console.log(`  ${k}  ${v}`);
  }
  console.log(`${total} appel(s) dans ${modifies.size} fichier(s)${opts.ecrire ? " réécrit(s)" : " (simulation)"}.`);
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

module.exports = { transformerFichier, etend, branchesTraduction };

if (require.main === module) principal(process.argv.slice(2));
