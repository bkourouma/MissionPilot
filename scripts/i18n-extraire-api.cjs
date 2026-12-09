#!/usr/bin/env node
/**
 * Extracteur des messages d'erreur de l'API à traduire (ADR-015).
 *
 * Lit les tables anglaises de `apps/api/src/i18n/` (messages-en-tables.ts, messages-en-motifs.ts,
 * messages-en.ts) et produit les entrées (fr, en) au même format que l'extracteur web :
 *   - exactes : `MESSAGES_EXACTS_EN` + fragments de `MESSAGES_EN` (sujets, plafonds, rôles) ;
 *   - motifs : chaque RegExp de `MOTIFS_EN` devient un gabarit français à placeholders `{0}`,
 *     `{1}`… (source de la RegExp, `^…$` retirés, groupes capturants simples → placeholders,
 *     échappements résolus) ; le gabarit anglais s'obtient en appelant la fonction de rendu avec
 *     les chaînes `"{0}"`, `"{1}"`… Une RegExp avec alternation, groupe non capturant, classe,
 *     quantificateur ou autre construction non convertible est comptée à part et listée.
 *
 * Sorties (dossier `--sortie`, défaut apps/api/src/i18n/source) : api.json, non-convertibles.json,
 * et avec `--decouper [N]` (défaut 350) chunks/api-NNN.json.
 *
 * Usage : node scripts/i18n-extraire-api.cjs [--decouper [N]] [--racine <dossier>] [--sortie <dossier>]
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const TAILLE_DECOUPAGE_DEFAUT = 350;
const DOSSIER_I18N = "apps/api/src/i18n";

/* ----------------------------------------------------------------- RegExp → gabarit ------- */

const ECHAPPEMENTS_NON_CONVERTIBLES = new Set(["d", "D", "s", "S", "w", "W", "B"]);
const ECHAPPEMENTS_SPECIAUX = { n: "\n", t: "\t", r: "\r" };

/** Index de la parenthèse fermante du groupe ouvert en `debut`, ou -1 ; saute échappements et classes. */
function fermetureGroupe(source, debut) {
  let profondeur = 0;
  let classe = false;
  for (let i = debut; i < source.length; i++) {
    const c = source[i];
    if (c === "\\") {
      i++;
    } else if (classe) {
      if (c === "]") classe = false;
    } else if (c === "[") {
      classe = true;
    } else if (c === "(") {
      profondeur++;
    } else if (c === ")") {
      profondeur--;
      if (profondeur === 0) return i;
    }
  }
  return -1;
}

/**
 * Source d'une RegExp → gabarit français (`{0}`, `{1}`…), ou `{ erreur }` si elle n'est pas
 * convertible. Convertible : littéraux, échappements `\.` `\(` `\b`… et groupes capturants sans
 * alternation ni groupe imbriqué (`(\d+)`, `(.+)`, `([A-Za-z0-9_.-]+)`), sans quantificateur après.
 * `\b` (frontière de mot, sans largeur) est retiré.
 * @returns {{ gabarit: string, groupes: number } | { erreur: string }}
 */
function gabaritDeRegExp(regexp) {
  let source = typeof regexp === "string" ? regexp : regexp.source;
  if (source.startsWith("^")) source = source.slice(1);
  if (source.endsWith("$") && !source.endsWith("\\$")) source = source.slice(0, -1);
  let gabarit = "";
  let groupes = 0;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (c === "\\") {
      const suivant = source[i + 1];
      if (suivant === undefined) return { erreur: "échappement final" };
      if (ECHAPPEMENTS_NON_CONVERTIBLES.has(suivant) || /[1-9kpPuxc]/.test(suivant)) {
        return { erreur: `échappement \\${suivant} hors groupe` };
      }
      i++;
      if (suivant === "b") continue;
      gabarit += ECHAPPEMENTS_SPECIAUX[suivant] ?? suivant;
    } else if (c === "(") {
      if (source[i + 1] === "?") return { erreur: "groupe non capturant, lookahead ou nommé" };
      const fin = fermetureGroupe(source, i);
      if (fin === -1) return { erreur: "parenthèse non fermée" };
      const contenu = source.slice(i + 1, fin);
      if (/(^|[^\\])\|/.test(contenu.replace(/\[[^\]]*\]/g, ""))) {
        return { erreur: "alternation dans un groupe" };
      }
      if (/(^|[^\\])\(/.test(contenu.replace(/\[[^\]]*\]/g, ""))) {
        return { erreur: "groupe imbriqué" };
      }
      if (contenu === "") return { erreur: "groupe vide" };
      if (/[?*+{]/.test(source[fin + 1] ?? "")) return { erreur: "quantificateur sur un groupe" };
      gabarit += `{${groupes++}}`;
      i = fin;
    } else if (c === "|") {
      return { erreur: "alternation" };
    } else if (/[.*+?[\]{}^$]/.test(c)) {
      return { erreur: `construction non littérale « ${c} »` };
    } else {
      gabarit += c;
    }
  }
  return { gabarit, groupes };
}

/* ------------------------------------------------------------------------ extraction ------ */

function comparer(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Tables (déjà chargées) → entrées triées par texte français + motifs non convertibles.
 * @param {{ exacts: Record<string,string>, messages: Record<string,string>,
 *   motifs: ReadonlyArray<readonly [RegExp, (...g: string[]) => string]> }} sources
 *   `exacts` : MESSAGES_EXACTS_EN ; `messages` : MESSAGES_EN (exacts + fragments) ; `motifs` : MOTIFS_EN.
 * @returns {{ version: 1, entrees: {fr:string,en:string,motif:boolean}[], total: number,
 *   nonConvertibles: {source:string, raison:string}[] }}
 */
function extraire({ exacts, messages, motifs }) {
  const index = new Map();
  const ajouter = (fr, en, motif) => {
    const cle = `${motif ? "m" : "e"}\u0000${fr}`;
    if (!index.has(cle)) index.set(cle, { fr, en, motif });
  };
  for (const [fr, en] of Object.entries(exacts)) ajouter(fr, en, false);
  for (const [fr, en] of Object.entries(messages)) ajouter(fr, en, false);

  const nonConvertibles = [];
  for (const [regexp, rendu] of motifs) {
    const g = gabaritDeRegExp(regexp);
    if ("erreur" in g) {
      nonConvertibles.push({ source: regexp.source, raison: g.erreur });
      continue;
    }
    let en;
    try {
      en = rendu(...Array.from({ length: g.groupes }, (_, i) => `{${i}}`));
    } catch (e) {
      nonConvertibles.push({ source: regexp.source, raison: `rendu en échec : ${e.message}` });
      continue;
    }
    if (typeof en !== "string") {
      nonConvertibles.push({ source: regexp.source, raison: "rendu non textuel" });
      continue;
    }
    // Sans groupe, le gabarit est un texte fixe (RegExp sans partie variable) : entrée exacte.
    ajouter(g.gabarit, en, g.groupes > 0);
  }
  const entrees = [...index.values()].sort(
    (a, b) => comparer(a.fr, b.fr) || comparer(a.en, b.en) || Number(a.motif) - Number(b.motif),
  );
  return { version: 1, entrees, total: entrees.length, nonConvertibles };
}

/**
 * Morceaux d'environ `taille` entrées, tri stable par texte français, tailles équilibrées (écart ≤ 1).
 */
function decouper(entrees, taille = TAILLE_DECOUPAGE_DEFAUT) {
  const t = Number.isFinite(taille) && taille > 0 ? Math.floor(taille) : TAILLE_DECOUPAGE_DEFAUT;
  const triees = [...entrees].sort((a, b) => comparer(a.fr, b.fr));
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

/* ----------------------------------------------------------- chargement des sources .ts ----- */

/**
 * Charge messages-en*.ts sans dépendance nouvelle : transpilation par `typescript` (CommonJS) et
 * évaluation ; les imports relatifs `./x.js` sont résolus vers `x.ts` du même dossier.
 */
function chargerModulesTs(dossier) {
  const cache = new Map();
  const charger = (nom) => {
    if (cache.has(nom)) return cache.get(nom).exports;
    const fichier = path.join(dossier, `${nom}.ts`);
    const { outputText } = ts.transpileModule(fs.readFileSync(fichier, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
      fileName: fichier,
    });
    const module_ = { exports: {} };
    cache.set(nom, module_);
    const exiger = (spec) => {
      const m = /^\.\/([\w-]+)\.js$/.exec(spec);
      if (!m) throw new Error(`Import non pris en charge dans ${fichier} : ${spec}`);
      return charger(m[1]);
    };
    new Function("require", "module", "exports", outputText)(exiger, module_, module_.exports);
    return module_.exports;
  };
  return charger;
}

function chargerSources(racine) {
  const charger = chargerModulesTs(path.join(racine, DOSSIER_I18N));
  const tables = charger("messages-en-tables");
  const en = charger("messages-en");
  return { exacts: tables.MESSAGES_EXACTS_EN, messages: en.MESSAGES_EN, motifs: en.MOTIFS_EN };
}

/* ----------------------------------------------------------------------------- CLI --------- */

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
  if (!opts.sortie) opts.sortie = path.join(opts.racine, DOSSIER_I18N, "source");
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
  const opts = analyserArgs(argv);
  const r = extraire(chargerSources(opts.racine));
  const { nonConvertibles, ...agrege } = r;
  const nbMotifs = agrege.entrees.filter((e) => e.motif).length;

  await ecrire(path.join(opts.sortie, "api.json"), agrege);
  await ecrire(path.join(opts.sortie, "non-convertibles.json"), nonConvertibles);

  let nbChunks = 0;
  if (opts.decouper !== null) {
    const dossierChunks = path.join(opts.sortie, "chunks");
    fs.mkdirSync(dossierChunks, { recursive: true });
    for (const f of fs.readdirSync(dossierChunks)) {
      if (/^api-\d+\.json$/.test(f)) fs.rmSync(path.join(dossierChunks, f));
    }
    const morceaux = decouper(agrege.entrees, opts.decouper);
    nbChunks = morceaux.length;
    for (const m of morceaux) {
      await ecrire(path.join(dossierChunks, `api-${String(m.morceau).padStart(3, "0")}.json`), m);
    }
  }

  const lignes = [
    `Entrées exactes         : ${agrege.total - nbMotifs}`,
    `Entrées motifs          : ${nbMotifs}`,
    `Total                   : ${agrege.total}`,
    `Motifs non convertibles : ${nonConvertibles.length} (voir non-convertibles.json)`,
  ];
  if (opts.decouper !== null) lignes.push(`Chunks (cible ${opts.decouper})   : ${nbChunks}`);
  if (nonConvertibles.length > 0) {
    lignes.push("", "Non convertibles :");
    for (const n of nonConvertibles.slice(0, 15)) lignes.push(`  ${n.source}  (${n.raison})`);
  }
  console.log(lignes.join("\n"));
}

module.exports = {
  gabaritDeRegExp,
  extraire,
  decouper,
  chargerSources,
  analyserArgs,
  principal,
};

if (require.main === module) {
  principal(process.argv.slice(2)).catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
