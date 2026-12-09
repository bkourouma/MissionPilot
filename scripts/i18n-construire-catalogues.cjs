#!/usr/bin/env node
/**
 * Construit les scripts de catalogue du navigateur à partir des catalogues JSON (ADR-015).
 *
 *   apps/web/src/i18n/catalogues/{es,ar}.json  ->  apps/web/public/i18n/{es,ar}.js
 *                                              ->  apps/web/src/i18n/catalogues/versions.json
 *
 * Les .js générés sont MINIFIÉS (une ligne, sans indentation : environ 10 % de moins que mis en forme)
 * et ignorés de prettier (.prettierignore) : ne jamais les éditer à la main, ils sont commités.
 *
 * Le .js généré pose `globalThis.__MP_CATALOGUE__[langue]` ; il est chargé par une balise script
 * synchrone du layout racine, avec `?v=<empreinte>` (versions.json) pour invalider le cache.
 * Sans dépendance (CommonJS) : lancé par `pnpm i18n:catalogues`, `prebuild` et `predev` du web.
 */
"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const LANGUES = ["es", "ar"];
const PLACEHOLDER = /\{(\d+)\}/g;

function placeholders(gabarit) {
  return [...new Set([...gabarit.matchAll(PLACEHOLDER)].map((m) => m[1]))].sort();
}

function estDicoDeChaines(x) {
  return (
    typeof x === "object" &&
    x !== null &&
    !Array.isArray(x) &&
    Object.values(x).every((e) => typeof e === "string")
  );
}

/** Valide la forme d'un catalogue ; lève une Error explicite (avec le nom de la langue). */
function valider(langue, catalogue) {
  if (!estDicoDeChaines(catalogue && catalogue.exact)) {
    throw new Error(`${langue}: "exact" doit être un objet de chaînes`);
  }
  if (catalogue.motifs !== undefined && !estDicoDeChaines(catalogue.motifs)) {
    throw new Error(`${langue}: "motifs" doit être un objet de chaînes`);
  }
  for (const [gabarit, traduction] of Object.entries(catalogue.motifs || {})) {
    const attendus = placeholders(gabarit);
    if (attendus.length === 0) {
      throw new Error(`${langue}: motif sans placeholder {n} : ${JSON.stringify(gabarit)}`);
    }
    if (attendus.join(",") !== placeholders(traduction).join(",")) {
      throw new Error(
        `${langue}: placeholders incohérents entre ${JSON.stringify(gabarit)} et ${JSON.stringify(traduction)}`,
      );
    }
  }
}

/** JSON sûr dans une balise script et en JavaScript : `<` et les séparateurs U+2028/2029 échappés. */
function jsonPourScript(valeur) {
  const ANTISLASH = String.fromCharCode(92);
  return JSON.stringify(valeur)
    .split("<")
    .join(ANTISLASH + "u003c")
    .split(String.fromCharCode(0x2028))
    .join(ANTISLASH + "u2028")
    .split(String.fromCharCode(0x2029))
    .join(ANTISLASH + "u2029");
}

/**
 * Lit les catalogues de `dossierSource`, écrit `<langue>.js` dans `dossierSortie` et `versions.json`
 * dans `dossierSource`. Une langue sans fichier source est ignorée ; une forme invalide lève une Error
 * (rien n'est écrit).
 */
function construire(dossierSource, dossierSortie) {
  const lus = {};
  for (const langue of LANGUES) {
    const fichier = path.join(dossierSource, `${langue}.json`);
    if (!fs.existsSync(fichier)) continue;
    let catalogue;
    try {
      catalogue = JSON.parse(fs.readFileSync(fichier, "utf8"));
    } catch (e) {
      throw new Error(`${langue}: JSON invalide (${e.message})`);
    }
    valider(langue, catalogue);
    const contenu = { exact: catalogue.exact };
    if (catalogue.motifs !== undefined) contenu.motifs = catalogue.motifs;
    lus[langue] = contenu;
  }
  fs.mkdirSync(dossierSortie, { recursive: true });
  const versions = {};
  for (const [langue, contenu] of Object.entries(lus)) {
    const json = jsonPourScript(contenu);
    const script = `globalThis.__MP_CATALOGUE__=Object.assign(globalThis.__MP_CATALOGUE__||{},{${JSON.stringify(langue)}:${json}});
`;
    const fichierJs = path.join(dossierSortie, `${langue}.js`);
    fs.writeFileSync(fichierJs, script, "utf8");
    // Empreinte du script écrit : change dès que le catalogue change.
    versions[langue] = crypto.createHash("sha1").update(script).digest("hex").slice(0, 8);
  }
  fs.writeFileSync(
    path.join(dossierSource, "versions.json"),
    JSON.stringify(versions, null, 2) + "\n",
    "utf8",
  );
  return versions;
}

module.exports = { construire, valider, jsonPourScript, LANGUES };

if (require.main === module) {
  const racine = path.resolve(__dirname, "..");
  const source = path.join(racine, "apps", "web", "src", "i18n", "catalogues");
  const sortie = path.join(racine, "apps", "web", "public", "i18n");
  try {
    const versions = construire(source, sortie);
    console.log(`i18n: catalogues construits ${JSON.stringify(versions)}`);
  } catch (e) {
    console.error(`i18n: ${e.message}`);
    process.exit(1);
  }
}
