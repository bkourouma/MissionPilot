#!/usr/bin/env node
/**
 * Assemble et VALIDE les traductions arabes (lot 2b, ADR-015).
 *
 *   apps/web/src/i18n/traductions/ar/web-NNN.json   ({ "<français>": "<arabe>" }, un par morceau)
 *   apps/api/src/i18n/traductions/ar/api-NNN.json
 *     + (facultatif) extra-*.json : { "exact": {...}, "motifs": {...} } (gabarits ajoutés à la main)
 *   ->  apps/web/src/i18n/catalogues/ar.json et apps/api/src/i18n/catalogues/ar.json
 *
 * Sources : apps/{web,api}/src/i18n/source/chunks/*.json ; un texte français déjà vu dans un morceau
 * précédent n'est attendu que dans ce premier morceau (le catalogue est indexé par le français).
 *
 * Usage :
 *   node scripts/i18n-assembler-ar.cjs                       rapport de couverture et validation (rien d'écrit)
 *   node scripts/i18n-assembler-ar.cjs --ecrire              écrit les deux catalogues ar.json si 0 erreur
 *   node scripts/i18n-assembler-ar.cjs --ecrire --partiel    écrit même avec des entrées manquantes (jamais avec des erreurs)
 *   node scripts/i18n-assembler-ar.cjs --morceau web-001     valide un seul fichier de traduction
 *   node scripts/i18n-assembler-ar.cjs --importer web-001 <ids.json>   convertit un fichier { "<n>": "<arabe>" } (n = rang `i` de l'entrée dans le morceau)
 *                                                            en traductions/ar/web-001.json (clés françaises) puis le valide
 *   node scripts/i18n-assembler-ar.cjs --seuils              échoue sous 98 % d'exact ou 100 % de motifs
 *   options : --details (liste tous les avertissements), --json (rapport JSON sur stdout)
 *
 * Erreurs (bloquantes) : JSON invalide, valeur non chaîne, vide, placeholders différents de la source,
 * placeholder dans une entrée sans placeholder, chiffre arabo-indien, nombre de la source absent,
 * aucune lettre arabe (sauf texte sans mot : sigle, code, nom propre), balise `<…>` différente.
 * Avertissements : clé inconnue (français modifié ?), marque de direction, mot latin résiduel,
 * sigle latin de la source absent, traduction identique à la source.
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const RACINE = path.resolve(__dirname, "..");
const CIBLES = [
  {
    nom: "web",
    source: path.join(RACINE, "apps/web/src/i18n/source/chunks"),
    trad: path.join(RACINE, "apps/web/src/i18n/traductions/ar"),
    sortie: path.join(RACINE, "apps/web/src/i18n/catalogues/ar.json"),
    prefixe: "web",
  },
  {
    nom: "api",
    source: path.join(RACINE, "apps/api/src/i18n/source/chunks"),
    trad: path.join(RACINE, "apps/api/src/i18n/traductions/ar"),
    sortie: path.join(RACINE, "apps/api/src/i18n/catalogues/ar.json"),
    prefixe: "api",
  },
];

/** Lettre arabe (hors ponctuation arabe) directement collée à une lettre latine. */
const LETTRE_ARABE_COLLEE_LATINE =
  /[ء-يٮ-ۓݐ-ݿ][A-Za-z]|[A-Za-z][ء-يٮ-ۓݐ-ݿ]/;
const PLACEHOLDER = /\{(\d+)\}/g;
const ARABE = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/;
const CHIFFRES_ARABES = /[٠-٩۰-۹]/;
const MARQUES_BIDI = /[‎‏‪-‮⁦-⁩؜]/;
const NOMBRE = /\d+(?:[.,]\d+)*/g;
const BALISE = /<\/?[A-Za-z][^<>]*>/g;

/** Sigles que le glossaire fait traduire (jamais conservés en latin). */
const SIGLES_TRADUITS = new Set(["IA", "CV", "HT", "TTC", "RH", "PME", "TVA", "RGPD"]);

/**
 * Suffixes de pluriel français valeurs de placeholder (`${n > 1 ? "s" : ""}`) : le catalogue arabe les rend vides.
 * Seules entrées exactes dont la traduction vide est admise.
 */
const SUFFIXES_PLURIEL = new Set(["s", "x", "ue", "nt"]);

const placeholders = (s) => [...new Set([...s.matchAll(PLACEHOLDER)].map((m) => m[1]))].sort();
const sansPlaceholders = (s) => s.replace(PLACEHOLDER, " ");

/** Lit les morceaux source d'une cible, dédoublonnés par texte français (premier morceau gagnant). */
function lireSource(cible) {
  const fichiers = fs
    .readdirSync(cible.source)
    .filter((f) => new RegExp(`^${cible.prefixe}-\\d+\\.json$`).test(f))
    .sort();
  const vus = new Set();
  const morceaux = [];
  for (const f of fichiers) {
    const brut = JSON.parse(fs.readFileSync(path.join(cible.source, f), "utf8"));
    const entrees = [];
    for (const e of brut.entrees) {
      if (vus.has(e.fr)) continue;
      vus.add(e.fr);
      entrees.push({ fr: e.fr, en: e.en, motif: placeholders(e.fr).length > 0 });
    }
    morceaux.push({ nom: f.replace(/\.json$/, ""), entrees });
  }
  return morceaux;
}

/** Texte « sans mot » : sigles, codes, nombres, ponctuation : une traduction identique est admise. */
function sansMotTraduisible(fr) {
  const nu = sansPlaceholders(fr).replace(/[\d\W_]+/g, " ");
  return !/[a-zàâäçéèêëîïôöùûüÿœ]{3,}/.test(nu);
}

/** Retourne { erreurs: string[], avertissements: string[] } pour une paire (fr, ar). */
function verifierEntree(fr, ar, motif) {
  const erreurs = [];
  const avertissements = [];
  if (typeof ar !== "string") return { erreurs: ["valeur non chaîne"], avertissements };
  if (ar === "" && !motif && SUFFIXES_PLURIEL.has(fr)) return { erreurs, avertissements };
  if (ar.trim() === "") return { erreurs: ["traduction vide"], avertissements };
  const attendus = placeholders(fr);
  const obtenus = placeholders(ar);
  if (attendus.join(",") !== obtenus.join(",")) {
    erreurs.push(`placeholders {${attendus.join(",")}} attendus, {${obtenus.join(",")}} obtenus`);
  }
  if (CHIFFRES_ARABES.test(ar)) erreurs.push("chiffre arabo-indien");
  if (LETTRE_ARABE_COLLEE_LATINE.test(ar)) {
    erreurs.push("lettres arabes et latines collées dans un même mot");
  }
  const nombresFr = sansPlaceholders(fr).match(NOMBRE) ?? [];
  const nombresAr = sansPlaceholders(ar).match(NOMBRE) ?? [];
  for (const n of nombresFr) {
    if (!nombresAr.includes(n)) erreurs.push(`nombre « ${n} » absent`);
  }
  const balisesFr = (fr.match(BALISE) ?? []).sort().join("");
  const balisesAr = (ar.match(BALISE) ?? []).sort().join("");
  if (balisesFr !== balisesAr) erreurs.push("balises différentes de la source");
  if (!ARABE.test(ar) && !sansMotTraduisible(fr) && !(ar === fr && !/s/.test(fr.trim()))) erreurs.push("aucune lettre arabe");
  if (ar === fr && sansMotTraduisible(fr) === false) avertissements.push("identique à la source");
  if (MARQUES_BIDI.test(ar)) avertissements.push("marque de direction");
  // Mots latins (3 lettres ou plus) absents de la source : français ou anglais resté dans la traduction.
  const motsFr = new Set((fr.match(/[A-Za-zÀ-ÿ]{3,}/g) ?? []).map((m) => m.toLowerCase()));
  const residuels = [
    ...new Set(
      (sansPlaceholders(ar).match(/[A-Za-zÀ-ÿ]{3,}/g) ?? []).filter(
        (m) => !motsFr.has(m.toLowerCase()),
      ),
    ),
  ];
  if (residuels.length > 0) avertissements.push(`mot latin résiduel : ${residuels.join(", ")}`);
  // Sigles latins (2 majuscules ou plus) de la source : à retrouver tels quels.
  for (const sigle of new Set(fr.match(/\b[A-Z]{2,}[A-Z0-9]*\b/g) ?? [])) {
    if (SIGLES_TRADUITS.has(sigle)) continue;
    if (!ar.includes(sigle)) avertissements.push(`sigle « ${sigle} » absent`);
  }
  if (!motif && placeholders(ar).length > 0) erreurs.push("placeholder dans un texte sans placeholder");
  return { erreurs, avertissements };
}

function lireJson(fichier, erreursGlobales) {
  try {
    return JSON.parse(fs.readFileSync(fichier, "utf8"));
  } catch (e) {
    erreursGlobales.push(`${path.basename(fichier)} : JSON invalide (${e.message})`);
    return null;
  }
}

/** Traductions d'une cible : { parMorceau: Map<nom, objet>, extra: {exact, motifs}, fichiers }. */
function lireTraductions(cible, erreursGlobales) {
  const parMorceau = new Map();
  const extra = { exact: {}, motifs: {} };
  if (!fs.existsSync(cible.trad)) return { parMorceau, extra };
  for (const f of fs.readdirSync(cible.trad).sort()) {
    if (!f.endsWith(".json")) continue;
    const brut = lireJson(path.join(cible.trad, f), erreursGlobales);
    if (brut === null) continue;
    if (typeof brut !== "object" || Array.isArray(brut)) {
      erreursGlobales.push(`${f} : objet attendu`);
      continue;
    }
    if (new RegExp(`^${cible.prefixe}-\\d+\\.json$`).test(f)) {
      parMorceau.set(f.replace(/\.json$/, ""), brut);
    } else if (f.startsWith("extra")) {
      Object.assign(extra.exact, brut.exact ?? {});
      Object.assign(extra.motifs, brut.motifs ?? {});
    }
  }
  return { parMorceau, extra };
}

function traiterCible(cible, filtreMorceau) {
  const rapport = {
    cible: cible.nom,
    erreursGlobales: [],
    erreurs: [],
    avertissements: [],
    manquants: [],
    morceaux: [],
    exact: { total: 0, traduit: 0 },
    motifs: { total: 0, traduit: 0 },
    catalogue: { exact: {}, motifs: {} },
  };
  const morceaux = lireSource(cible);
  const { parMorceau, extra } = lireTraductions(cible, rapport.erreursGlobales);
  const connus = new Set();
  for (const m of morceaux) {
    if (filtreMorceau && m.nom !== filtreMorceau) continue;
    const trad = parMorceau.get(m.nom) ?? {};
    const stat = { nom: m.nom, total: m.entrees.length, traduit: 0, erreurs: 0 };
    for (const e of m.entrees) {
      connus.add(e.fr);
      const cat = e.motif ? rapport.motifs : rapport.exact;
      cat.total += 1;
      const ar = Object.prototype.hasOwnProperty.call(trad, e.fr) ? trad[e.fr] : undefined;
      if (ar === undefined) {
        rapport.manquants.push({ morceau: m.nom, fr: e.fr });
        continue;
      }
      const { erreurs, avertissements } = verifierEntree(e.fr, ar, e.motif);
      for (const x of erreurs) rapport.erreurs.push({ morceau: m.nom, fr: e.fr, ar, message: x });
      for (const x of avertissements) {
        rapport.avertissements.push({ morceau: m.nom, fr: e.fr, ar, message: x });
      }
      if (erreurs.length > 0) {
        stat.erreurs += 1;
        continue;
      }
      stat.traduit += 1;
      cat.traduit += 1;
      rapport.catalogue[e.motif ? "motifs" : "exact"][e.fr] = ar;
    }
    rapport.morceaux.push(stat);
  }
  // Clés de traduction inconnues (français retouché, faute de recopie).
  for (const [nom, trad] of parMorceau) {
    if (filtreMorceau && nom !== filtreMorceau) continue;
    for (const cle of Object.keys(trad)) {
      if (!connus.has(cle)) {
        rapport.avertissements.push({
          morceau: nom,
          fr: cle,
          ar: String(trad[cle]),
          message: "clé absente de la source (français modifié ?)",
        });
      }
    }
  }
  // Gabarits ajoutés à la main (extra-*.json) : placeholders cohérents, sinon erreur.
  if (!filtreMorceau) {
    for (const [dico, genre] of [
      [extra.exact, "exact"],
      [extra.motifs, "motifs"],
    ]) {
      for (const [fr, ar] of Object.entries(dico)) {
        const { erreurs, avertissements } = verifierEntree(fr, ar, genre === "motifs");
        for (const x of erreurs) rapport.erreurs.push({ morceau: "extra", fr, ar, message: x });
        for (const x of avertissements) {
          rapport.avertissements.push({ morceau: "extra", fr, ar, message: x });
        }
        if (erreurs.length === 0) {
          // Un « motif » sans placeholder est un texte exact : rangé dans exact.
          const reel = genre === "motifs" && placeholders(fr).length === 0 ? "exact" : genre;
          if (reel !== genre) rapport.avertissements.push({ morceau: "extra", fr, ar, message: "motif sans placeholder rangé en exact" });
          rapport.catalogue[reel][fr] = ar;
        }
      }
    }
  }
  return rapport;
}

const pct = (a, b) => (b === 0 ? 100 : (100 * a) / b);

/** Convertit { "<rang>": "<arabe>" } en { "<français>": "<arabe>" } et l'écrit dans traductions/ar/<morceau>.json. */
function importerIds(morceau, fichierIds) {
  const cible = CIBLES.find((c) => morceau.startsWith(c.prefixe));
  if (!cible || !fichierIds) {
    console.error("usage : --importer <web-001|api-001> <fichier-ids.json>");
    process.exit(2);
  }
  const m = lireSource(cible).find((x) => x.nom === morceau);
  if (!m) {
    console.error(`morceau inconnu : ${morceau}`);
    process.exit(2);
  }
  const ids = JSON.parse(fs.readFileSync(fichierIds, "utf8"));
  const sortie = {};
  const inconnus = Object.keys(ids).filter(
    (k) => !/^[0-9]+$/.test(k) || Number(k) < 1 || Number(k) > m.entrees.length,
  );
  if (inconnus.length > 0) console.error(`rangs inconnus ignorés : ${inconnus.join(", ")}`);
  m.entrees.forEach((e, k) => {
    if (Object.prototype.hasOwnProperty.call(ids, String(k + 1))) sortie[e.fr] = ids[String(k + 1)];
  });
  fs.mkdirSync(cible.trad, { recursive: true });
  const fichierSortie = path.join(cible.trad, `${morceau}.json`);
  fs.writeFileSync(fichierSortie, JSON.stringify(sortie, null, 2) + "\n", "utf8");
  console.log(`importé : ${Object.keys(sortie).length}/${m.entrees.length} entrées -> traductions/ar/${morceau}.json`);
}

function main() {
  const args = process.argv.slice(2);
  const ecrire = args.includes("--ecrire");
  const partiel = args.includes("--partiel");
  const seuils = args.includes("--seuils");
  const details = args.includes("--details");
  const json = args.includes("--json");
  const iMorceau = args.indexOf("--morceau");
  const iImport = args.indexOf("--importer");
  if (iImport >= 0) importerIds(args[iImport + 1], args[iImport + 2]);
  const filtre = iImport >= 0 ? args[iImport + 1] : iMorceau >= 0 ? args[iMorceau + 1] : undefined;
  const cibles = filtre ? CIBLES.filter((c) => filtre.startsWith(c.prefixe)) : CIBLES;

  const rapports = cibles.map((c) => traiterCible(c, filtre));
  let echec = false;
  const sortieJson = [];
  for (const r of rapports) {
    const manquants = r.manquants.length;
    const nbErr = r.erreurs.length + r.erreursGlobales.length;
    if (nbErr > 0) echec = true;
    const pe = pct(r.exact.traduit, r.exact.total);
    const pm = pct(r.motifs.traduit, r.motifs.total);
    if (seuils && (pe < 98 || pm < 100)) echec = true;
    if (json) {
      sortieJson.push({ ...r, catalogue: undefined });
      continue;
    }
    console.log(`\n=== ${r.cible.toUpperCase()} ===`);
    console.log(
      `exact  : ${r.exact.traduit}/${r.exact.total} (${pe.toFixed(2)} %)\n` +
        `motifs : ${r.motifs.traduit}/${r.motifs.total} (${pm.toFixed(2)} %)\n` +
        `manquants : ${manquants} ; erreurs : ${nbErr} ; avertissements : ${r.avertissements.length}`,
    );
    if (!filtre) {
      for (const m of r.morceaux) {
        console.log(`  ${m.nom} : ${m.traduit}/${m.total}${m.erreurs ? ` (${m.erreurs} en erreur)` : ""}`);
      }
    }
    for (const e of r.erreursGlobales) console.log(`ERREUR ${e}`);
    for (const e of r.erreurs.slice(0, details ? Infinity : 60)) {
      console.log(`ERREUR [${e.morceau}] ${e.message}\n    fr: ${e.fr}\n    ar: ${e.ar}`);
    }
    if (r.erreurs.length > 60 && !details) console.log(`… ${r.erreurs.length - 60} erreurs de plus (--details)`);
    const aff = details ? r.avertissements : r.avertissements.slice(0, 25);
    for (const e of aff) console.log(`avert. [${e.morceau}] ${e.message}\n    fr: ${e.fr}\n    ar: ${e.ar}`);
    if (!details && r.avertissements.length > 25) {
      console.log(`… ${r.avertissements.length - 25} avertissements de plus (--details)`);
    }
    if (filtre || details) {
      for (const m of r.manquants.slice(0, details ? Infinity : 40)) console.log(`manquant [${m.morceau}] ${m.fr}`);
    }
  }
  if (json) console.log(JSON.stringify(sortieJson, null, 1));

  if (ecrire && !filtre) {
    const erreurs = rapports.some((r) => r.erreurs.length + r.erreursGlobales.length > 0);
    const manquants = rapports.some((r) => r.manquants.length > 0);
    if (erreurs || (manquants && !partiel)) {
      console.error("\nEcriture refusée : erreurs ou entrées manquantes (--partiel pour les manquants).");
      process.exit(1);
    }
    for (let i = 0; i < cibles.length; i += 1) {
      const cat = rapports[i].catalogue;
      const contenu = { exact: cat.exact, motifs: cat.motifs };
      fs.mkdirSync(path.dirname(cibles[i].sortie), { recursive: true });
      fs.writeFileSync(cibles[i].sortie, JSON.stringify(contenu, null, 2) + "\n", "utf8");
      console.log(
        `écrit ${path.relative(RACINE, cibles[i].sortie)} (${Object.keys(cat.exact).length} exactes, ${Object.keys(cat.motifs).length} motifs)`,
      );
    }
  }
  process.exit(echec ? 1 : 0);
}

module.exports = { verifierEntree, lireSource, traiterCible, CIBLES };

if (require.main === module) main();
