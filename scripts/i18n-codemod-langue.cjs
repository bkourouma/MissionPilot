#!/usr/bin/env node
/**
 * Codemod typé : `langue === "en"` -> `langue !== "fr"` (et inversement), ADR-015.
 *
 * Règle : es et ar retombent sur l'ANGLAIS, jamais sur le français. Partout où le code choisit entre
 * un texte anglais et un texte français, la condition doit donc être « non français ».
 *
 * Une comparaison binaire `X === "en"`, `X == "en"`, `"en" === X`, `X !== "en"`, `X != "en"` n'est
 * réécrite que si le type de X (type-checker) est une union d'au moins deux littéraux de chaîne,
 * tous dans {fr, en, es, ar}, contenant "en" et sans undefined/null. Les autres comparaisons
 * (langue de transcription, code de langue d'un document, liste de langues...) ne sont pas touchées.
 *
 *   === "en"  ->  !== "fr"        !== "en"  ->  === "fr"   (opérateur strict/lâche conservé)
 *
 * Usage : node scripts/i18n-codemod-langue.cjs [--ecrire] [--rapport] [--exclure <glob>]...
 * Sans --ecrire : simulation (liste les changements). Réécriture textuelle par positions, puis
 * `prettier --write` sur les seuls fichiers modifiés.
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const RACINE = path.resolve(__dirname, "..");
const TSCONFIGS = ["apps/web/tsconfig.json", "apps/api/tsconfig.json", "packages/shared/tsconfig.json"];
const CODES = new Set(["fr", "en", "es", "ar"]);

function chargerTypescript() {
  return require(require.resolve("typescript", { paths: [RACINE] }));
}

/** Glob minimal : `**` (tout), `*` (sans /), `?`. Chemins relatifs à la racine, séparateur `/`. */
function globVersRegex(glob) {
  let re = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*") {
      if (glob[i + 1] === "*") {
        re += ".*";
        i++;
        if (glob[i + 1] === "/") i++;
      } else re += "[^/]*";
    } else if (c === "?") re += "[^/]";
    else re += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`);
}

function creerExclusion(globs) {
  const regexes = globs.map(globVersRegex);
  return (relatif) => regexes.some((r) => r.test(relatif));
}

/** Type = union de littéraux de chaîne dans {fr,en,es,ar}, >= 2 membres, contenant "en". */
function estTypeLangue(ts, type) {
  const membres = type.isUnion() ? type.types : [type];
  if (membres.length < 2) return false;
  const valeurs = [];
  for (const m of membres) {
    if (!(m.flags & ts.TypeFlags.StringLiteral)) return false;
    valeurs.push(m.value);
  }
  return valeurs.every((v) => CODES.has(v)) && valeurs.includes("en");
}

function estLitteralEn(ts, noeud) {
  return (
    (ts.isStringLiteral(noeud) || ts.isNoSubstitutionTemplateLiteral(noeud)) && noeud.text === "en"
  );
}

/**
 * Calcule les remplacements d'un fichier source. Retourne [{debut, fin, texte}] et la liste
 * des changements (ligne, avant, après).
 */
function analyserFichier(ts, checker, sf) {
  const remplacements = [];
  const changements = [];
  const texteSource = sf.text;

  function visiter(noeud) {
    if (ts.isBinaryExpression(noeud)) {
      const op = noeud.operatorToken.kind;
      const egal = op === ts.SyntaxKind.EqualsEqualsEqualsToken || op === ts.SyntaxKind.EqualsEqualsToken;
      const diff =
        op === ts.SyntaxKind.ExclamationEqualsEqualsToken || op === ts.SyntaxKind.ExclamationEqualsToken;
      if (egal || diff) {
        let litteral = null;
        let autre = null;
        if (estLitteralEn(ts, noeud.right)) {
          litteral = noeud.right;
          autre = noeud.left;
        } else if (estLitteralEn(ts, noeud.left)) {
          litteral = noeud.left;
          autre = noeud.right;
        }
        if (litteral && autre && estTypeLangue(ts, checker.getTypeAtLocation(autre))) {
          const opDebut = noeud.operatorToken.getStart(sf);
          const opFin = noeud.operatorToken.end;
          const strict = op === ts.SyntaxKind.EqualsEqualsEqualsToken || op === ts.SyntaxKind.ExclamationEqualsEqualsToken;
          const nouvelOpTexte = (egal ? "!" : "=") + (strict ? "==" : "=");
          const litDebut = litteral.getStart(sf);
          const quote = texteSource[litDebut];
          const deux = [
            { debut: opDebut, fin: opFin, texte: nouvelOpTexte },
            { debut: litDebut, fin: litteral.end, texte: `${quote}fr${quote}` },
          ];
          remplacements.push(...deux);
          const { line } = sf.getLineAndCharacterOfPosition(noeud.getStart(sf));
          changements.push({
            ligne: line + 1,
            avant: texteSource.slice(noeud.getStart(sf), noeud.end),
            apres: reecrire(noeud, sf, deux, texteSource),
          });
        }
      }
    }
    ts.forEachChild(noeud, visiter);
  }
  visiter(sf);
  return { remplacements, changements };
}

/** Reconstitue le texte « après » d'un noeud binaire à partir de ses deux remplacements. */
function reecrire(noeud, sf, deux, source) {
  const debut = noeud.getStart(sf);
  let texte = source.slice(debut, noeud.end);
  const tries = [...deux].sort((a, b) => b.debut - a.debut);
  for (const r of tries) {
    texte = texte.slice(0, r.debut - debut) + r.texte + texte.slice(r.fin - debut);
  }
  return texte;
}

function appliquer(texte, remplacements) {
  const tries = [...remplacements].sort((a, b) => b.debut - a.debut);
  let sortie = texte;
  for (const r of tries) sortie = sortie.slice(0, r.debut) + r.texte + sortie.slice(r.fin);
  return sortie;
}

/**
 * Transforme un texte source (utilisé par les tests) : crée un programme à partir d'un tsconfig.
 * Retourne { texte, changements } pour le fichier demandé.
 */
function transformerFichier(ts, programme, cheminAbsolu) {
  const sf = programme.getSourceFile(cheminAbsolu);
  if (!sf) return null;
  const checker = programme.getTypeChecker();
  const { remplacements, changements } = analyserFichier(ts, checker, sf);
  return { texte: appliquer(sf.text, remplacements), changements, modifie: remplacements.length > 0 };
}

function creerProgramme(ts, tsconfigAbsolu) {
  const lu = ts.readConfigFile(tsconfigAbsolu, ts.sys.readFile);
  if (lu.error) throw new Error(ts.flattenDiagnosticMessageText(lu.error.messageText, "\n"));
  const analyse = ts.parseJsonConfigFileContent(lu.config, ts.sys, path.dirname(tsconfigAbsolu));
  return ts.createProgram({ rootNames: analyse.fileNames, options: analyse.options });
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
  const vus = new Set();
  const modifies = [];
  let total = 0;

  for (const tsconfig of TSCONFIGS) {
    const programme = creerProgramme(ts, path.join(RACINE, tsconfig));
    for (const sf of programme.getSourceFiles()) {
      const absolu = path.resolve(sf.fileName);
      const relatif = path.relative(RACINE, absolu).split(path.sep).join("/");
      if (relatif.startsWith("..") || relatif.includes("node_modules/") || relatif.includes("/.next/")) continue;
      if (sf.isDeclarationFile || vus.has(relatif)) continue;
      vus.add(relatif);
      if (exclu(relatif)) continue;
      const resultat = transformerFichier(ts, programme, absolu);
      if (!resultat || !resultat.modifie) continue;
      total += resultat.changements.length;
      modifies.push(relatif);
      if (opts.rapport || !opts.ecrire) {
        for (const c of resultat.changements) console.log(`${relatif}:${c.ligne}  ${c.avant}  ->  ${c.apres}`);
      }
      if (opts.ecrire) fs.writeFileSync(absolu, resultat.texte);
    }
  }

  console.log(`${total} comparaison(s) dans ${modifies.length} fichier(s)${opts.ecrire ? " réécrite(s)" : " (simulation)"}.`);
  if (opts.ecrire && modifies.length > 0) {
    // Par lots : la ligne de commande Windows est limitée en longueur.
    for (let i = 0; i < modifies.length; i += 25) {
      const r = spawnSync("npx", ["prettier", "--write", ...modifies.slice(i, i + 25).map((f) => `"${f}"`)], {
        cwd: RACINE,
        stdio: "inherit",
        shell: true,
      });
      if (r.status !== 0) process.exitCode = r.status ?? 1;
    }
  }
}

module.exports = { estTypeLangue, analyserFichier, appliquer, transformerFichier, creerProgramme, globVersRegex };

if (require.main === module) principal(process.argv.slice(2));
