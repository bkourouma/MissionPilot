#!/usr/bin/env node
/**
 * Assemble les catalogues de traduction d'une langue (ADR-015) à partir des fichiers de traduction
 * à clés françaises produits par les traducteurs.
 *
 *   apps/web/src/i18n/source/chunks/web-NNN.json  + apps/web/src/i18n/traductions/<L>/web-NNN.json
 *   apps/api/src/i18n/source/chunks/api-NNN.json  + apps/api/src/i18n/traductions/<L>/api-NNN.json
 *   apps/web/src/i18n/traductions/<L>/complements.json          (facultatif : textes hors chunks)
 *   apps/web/src/i18n/traductions/<L>/exceptions-identiques.json (facultatif : textes laissés identiques)
 *     -> apps/web/src/i18n/catalogues/<L>.json et apps/api/src/i18n/catalogues/<L>.json
 *
 * Usage :
 *   node scripts/i18n-assembler.cjs <es|ar> [--racine <dir>] [--sans-ecriture]
 *        [--seuil-exact <pct, défaut 98>] [--seuil-motifs <pct, défaut 100>]
 *        [--sans-verif-arabe] [--json]
 *
 * Seules les entrées VALIDES (sans erreur) sont écrites, dans l'ordre des chunks. Une erreur de format
 * (JSON illisible, forme inattendue) bloque l'écriture. Code de sortie 1 s'il y a une erreur de
 * validation ou si un seuil de couverture n'est pas atteint. Ne lance PAS `pnpm i18n:catalogues`
 * (génération des scripts navigateur) : c'est à l'appelant de l'enchaîner après l'écriture.
 * Sans dépendance (CommonJS) ; les fonctions pures sont exportées pour les tests.
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const PLACEHOLDER = /\{(\d+)\}/g;
const MAX_CAS = 30;
const LONGUEUR_CLE = 70;

/** Plages Unicode interdites par script (sources de RegExp, avec le drapeau `u` sans besoin). */
const SCRIPTS = {
  arabe: "\\u0600-\\u06FF\\u0750-\\u077F\\uFB50-\\uFDFF\\uFE70-\\uFEFF",
  cjk: "\\u3040-\\u30FF\\u4E00-\\u9FFF",
  cyrillique: "\\u0400-\\u04FF",
  hebreu: "\\u0590-\\u05FF",
};

/** Configuration par langue : scripts interdits, et exigence d'au moins une lettre arabe (ar). */
const LANGUES = {
  es: { interdits: ["arabe", "cjk", "cyrillique", "hebreu"], exigerArabe: false },
  ar: { interdits: ["cjk", "cyrillique", "hebreu"], exigerArabe: true },
};

/** Catégories : code -> gravité. "manque" compte dans la couverture mais pas dans les erreurs. */
const GRAVITES = {
  manquante: "manque",
  "placeholders-differents": "erreur",
  "placeholder-interdit": "erreur",
  "espaces-de-bord": "erreur",
  "identique-phrase": "erreur",
  "script-interdit": "erreur",
  "arabe-absent": "erreur",
  "caractere-controle": "erreur",
  "motif-sans-litteral": "erreur",
  "motif-non-compilable": "erreur",
  "type-invalide": "erreur",
  orpheline: "avertissement",
  "identique-court": "avertissement",
  balises: "avertissement",
  guillemets: "avertissement",
  nombres: "avertissement",
  "ponctuation-finale": "avertissement",
  "doublon-divergent": "avertissement",
  "doublon-complement": "avertissement",
};

/* ------------------------------------------------------------------ fonctions pures */

/** Placeholders distincts d'un gabarit, triés (même logique que packages/shared). */
function placeholdersDe(gabarit) {
  return [...new Set([...gabarit.matchAll(PLACEHOLDER)].map((m) => m[1]))].sort();
}

function echapper(texte) {
  return texte.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Gabarit français -> RegExp ancrée (réimplémentation locale de `compilerMotif` du paquet shared). */
function compilerMotif(gabarit) {
  let source = "";
  let dernier = 0;
  for (const m of gabarit.matchAll(PLACEHOLDER)) {
    source += echapper(gabarit.slice(dernier, m.index)) + "([\\s\\S]+?)";
    dernier = m.index + m[0].length;
  }
  source += echapper(gabarit.slice(dernier));
  return { regex: new RegExp(`^${source}$`) };
}

/** Texte sans ses placeholders, rogné : vide si le gabarit n'a aucun littéral. */
function litteralDe(gabarit) {
  return gabarit.replace(PLACEHOLDER, "").trim();
}

function motsAvecLettres(texte) {
  return texte
    .split(/\s+/)
    .filter((mot) => /\p{L}/u.test(mot.replace(PLACEHOLDER, "")));
}

/** Vrai pour une phrase : au moins 3 mots dont une lettre minuscule, et pas un sigle en capitales. */
function estPhrase(texte) {
  const sansPh = texte.replace(PLACEHOLDER, "");
  if (sansPh === sansPh.toUpperCase()) return false;
  return motsAvecLettres(sansPh).filter((mot) => /\p{Ll}/u.test(mot)).length >= 3;
}

function chiffresOccidentaux(texte) {
  return texte
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0));
}

function nombresDe(texte) {
  return (chiffresOccidentaux(texte.replace(PLACEHOLDER, "")).match(/\d+/g) || []).sort();
}

function balisesDe(texte) {
  return (texte.match(/<[^>]*>/g) || []).sort();
}

function compter(texte, car) {
  return texte.split(car).length - 1;
}

/** Ponctuation finale normalisée : "." ":" "?" "!" "…" ou "" (aucune). */
function ponctuationFinale(texte) {
  const t = texte.trimEnd();
  if (t.endsWith("...") || t.endsWith("…")) return "…";
  const c = t.slice(-1);
  if (c === "؟") return "?";
  return [".", ":", "?", "!"].includes(c) ? c : "";
}

function espacesDeBord(texte) {
  return [/^\s*/.exec(texte)[0], /\s*$/.exec(texte)[0]];
}

function memeEnsemble(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function tronquer(texte, n = LONGUEUR_CLE) {
  const t = String(texte).replace(/\s+/g, " ");
  return t.length > n ? t.slice(0, n - 1) + "…" : t;
}

/**
 * Contrôle une traduction (entrée d'un chunk ou d'un complément).
 * `options` : { motif, config, exceptions (Set), verifArabe (booléen) }.
 * Retourne { problemes: [{categorie, detail}] } ; la gravité vient de GRAVITES.
 */
function validerTraduction(fr, trad, options) {
  const { motif, config, exceptions, verifArabe } = options;
  const problemes = [];
  const ajouter = (categorie, detail) => problemes.push({ categorie, detail });

  if (typeof trad !== "string" || trad.trim() === "") {
    ajouter("manquante", typeof trad === "string" ? "traduction vide" : "absente ou non-chaîne");
    return problemes;
  }

  // Placeholders {n}.
  const phFr = placeholdersDe(fr);
  const phTr = placeholdersDe(trad);
  if (motif) {
    if (!memeEnsemble(phFr, phTr)) {
      ajouter(
        "placeholders-differents",
        `attendus {${phFr.join("},{")}} ; trouvés ${phTr.length ? `{${phTr.join("},{")}}` : "aucun"}`,
      );
    }
  } else if (phTr.length > 0) {
    ajouter("placeholder-interdit", `entrée sans motif mais traduction avec {${phTr.join("},{")}}`);
  }

  // Espaces de début et de fin (les fragments sont concaténés).
  const [debutFr, finFr] = espacesDeBord(fr);
  const [debutTr, finTr] = espacesDeBord(trad);
  if (debutFr !== debutTr || finFr !== finTr) {
    ajouter(
      "espaces-de-bord",
      `français ${JSON.stringify([debutFr, finFr])} ; traduction ${JSON.stringify([debutTr, finTr])}`,
    );
  }

  // Texte identique au français.
  if (trad === fr && !exceptions.has(fr)) {
    const sansPh = fr.replace(PLACEHOLDER, "");
    if (estPhrase(fr)) {
      ajouter("identique-phrase", "phrase laissée en français (sinon, l'ajouter aux exceptions)");
    } else if (sansPh !== sansPh.toUpperCase() && motsAvecLettres(sansPh).length > 0) {
      ajouter("identique-court", "texte court identique au français");
    }
  }

  // Scripts interdits.
  for (const nom of config.interdits) {
    if (new RegExp(`[${SCRIPTS[nom]}]`).test(trad)) {
      ajouter("script-interdit", `caractères du script « ${nom} »`);
    }
  }
  if (verifArabe && config.exigerArabe && estPhrase(fr) && !new RegExp(`[${SCRIPTS.arabe}]`).test(trad)) {
    if (!exceptions.has(fr)) ajouter("arabe-absent", "aucune lettre arabe dans la traduction");
  }

  // Caractères de contrôle (\n et \t tolérés).
  if (/[\u0000-\u0008\u000B-\u001F\u007F]/.test(trad)) {
    ajouter("caractere-controle", "retour chariot ou caractère de contrôle");
  }

  // Avertissements de fidélité.
  const bFr = balisesDe(fr);
  const bTr = balisesDe(trad);
  if (!memeEnsemble(bFr, bTr)) {
    ajouter("balises", `français [${bFr.join(" ")}] ; traduction [${bTr.join(" ")}]`);
  }
  if (compter(fr, "«") !== compter(trad, "«") || compter(fr, "»") !== compter(trad, "»")) {
    ajouter("guillemets", "nombre de guillemets « » différent");
  }
  const nFr = nombresDe(fr);
  const nTr = nombresDe(trad);
  if (!memeEnsemble(nFr, nTr)) {
    ajouter("nombres", `français [${nFr.join(" ")}] ; traduction [${nTr.join(" ")}]`);
  }
  if (ponctuationFinale(fr) !== ponctuationFinale(trad)) {
    ajouter(
      "ponctuation-finale",
      `français « ${ponctuationFinale(fr) || "aucune"} » ; traduction « ${ponctuationFinale(trad) || "aucune"} »`,
    );
  }
  return problemes;
}

/** Contrôle d'un gabarit de motif (aucun littéral, compilation). */
function validerGabarit(gabarit) {
  const problemes = [];
  if (litteralDe(gabarit) === "") {
    problemes.push({
      categorie: "motif-sans-litteral",
      detail: "gabarit composé uniquement de placeholders",
    });
  }
  try {
    const { regex } = compilerMotif(gabarit);
    if (!regex.test(gabarit.replace(PLACEHOLDER, "x"))) {
      problemes.push({ categorie: "motif-non-compilable", detail: "le gabarit ne se reconnaît pas" });
    }
  } catch (e) {
    problemes.push({ categorie: "motif-non-compilable", detail: String(e.message) });
  }
  return problemes;
}

function pourcentage(n, total) {
  return total === 0 ? 100 : Math.round((n / total) * 1000) / 10;
}

/* ------------------------------------------------------------------ lecture des fichiers */

function lireJson(fichier, formats) {
  try {
    return JSON.parse(fs.readFileSync(fichier, "utf8"));
  } catch (e) {
    formats.push({ fichier, detail: `JSON illisible (${e.message})` });
    return undefined;
  }
}

const estObjet = (x) => typeof x === "object" && x !== null && !Array.isArray(x);

/** Charge les chunks d'un domaine ("web" ou "api"), triés par nom. */
function chargerChunks(dossier, prefixe, formats) {
  if (!fs.existsSync(dossier)) return [];
  const chunks = [];
  for (const nom of fs.readdirSync(dossier).sort()) {
    if (!new RegExp(`^${prefixe}-\\d+\\.json$`).test(nom)) continue;
    const donnees = lireJson(path.join(dossier, nom), formats);
    if (donnees === undefined) continue;
    if (!donnees || !Array.isArray(donnees.entrees)) {
      formats.push({ fichier: path.join(dossier, nom), detail: 'champ "entrees" absent' });
      continue;
    }
    chunks.push({ nom, entrees: donnees.entrees });
  }
  return chunks;
}

/** Traductions d'un chunk : objet fr -> trad, ou {} si le fichier n'existe pas. */
function chargerTraductionsChunk(dossier, nom, formats) {
  const fichier = path.join(dossier, nom);
  if (!fs.existsSync(fichier)) return {};
  const donnees = lireJson(fichier, formats);
  if (donnees === undefined) return {};
  if (!estObjet(donnees)) {
    formats.push({ fichier, detail: "un objet { français: traduction } est attendu" });
    return {};
  }
  return donnees;
}

const possede = (objet, cle) => Object.prototype.hasOwnProperty.call(objet, cle);

/* ------------------------------------------------------------------ assemblage */

/**
 * Assemble un domaine (web ou api) : valide chaque entrée de chaque chunk.
 * Retourne { exact: Map, motifs: Map, chunks: [stats], cas: [] }.
 */
function assemblerDomaine(domaine, chunks, dossierTrad, contexte) {
  const exact = new Map();
  const motifs = new Map();
  const statsChunks = [];
  const cas = [];
  const vues = new Map(); // fr -> traduction retenue (première rencontrée) pour les doublons
  const toutesCles = new Map(); // fr -> chunk, pour repérer les orphelines d'un autre chunk
  for (const chunk of chunks) {
    for (const e of chunk.entrees) if (e && typeof e.fr === "string") toutesCles.set(e.fr, chunk.nom);
  }

  for (const chunk of chunks) {
    const trads = chargerTraductionsChunk(dossierTrad, chunk.nom, contexte.formats);
    const stat = { chunk: chunk.nom, entrees: 0, traduites: 0, exactes: 0, motifs: 0 };
    const frDuChunk = new Set();
    for (const e of chunk.entrees) {
      if (!e || typeof e.fr !== "string") continue;
      frDuChunk.add(e.fr);
      stat.entrees++;
      const motif = e.motif === true;
      const trad = possede(trads, e.fr) ? trads[e.fr] : undefined;
      let problemes = validerTraduction(e.fr, trad, {
        motif,
        config: contexte.config,
        exceptions: contexte.exceptions,
        verifArabe: contexte.verifArabe,
      });
      if (motif && !problemes.some((p) => p.categorie === "manquante")) {
        problemes = problemes.concat(validerGabarit(e.fr));
      }
      for (const p of problemes) cas.push({ ...p, domaine, fichier: chunk.nom, cle: e.fr });
      if (problemes.some((p) => GRAVITES[p.categorie] !== "avertissement")) continue;
      // Entrée valide.
      stat.traduites++;
      if (motif) stat.motifs++;
      else stat.exactes++;
      const cible = motif ? motifs : exact;
      if (vues.has(e.fr)) {
        if (vues.get(e.fr) !== trad) {
          cas.push({
            categorie: "doublon-divergent",
            detail: "même clé dans plusieurs chunks avec des traductions différentes (la première gagne)",
            domaine,
            fichier: chunk.nom,
            cle: e.fr,
          });
        }
        continue;
      }
      vues.set(e.fr, trad);
      cible.set(e.fr, trad);
    }
    for (const cle of Object.keys(trads)) {
      if (frDuChunk.has(cle)) continue;
      const ailleurs = toutesCles.get(cle);
      cas.push({
        categorie: "orpheline",
        detail: ailleurs ? `clé d'un autre chunk (${ailleurs})` : "clé absente des chunks",
        domaine,
        fichier: chunk.nom,
        cle,
      });
    }
    statsChunks.push(stat);
  }
  return { exact, motifs, chunks: statsChunks, cas };
}

/** Intègre complements.json (web) : { exact, motifs } ; retourne les cas et les ajouts. */
function assemblerComplements(complements, exactWeb, motifsWeb, contexte) {
  const cas = [];
  let ajoutes = 0;
  if (complements === undefined) return { cas, ajoutes };
  const fichier = "complements.json";
  if (!estObjet(complements) || (complements.exact !== undefined && !estObjet(complements.exact)) ||
      (complements.motifs !== undefined && !estObjet(complements.motifs))) {
    contexte.formats.push({ fichier, detail: 'forme attendue { "exact": {…}, "motifs": {…} }' });
    return { cas, ajoutes };
  }
  for (const [genre, motif, cible] of [
    ["exact", false, exactWeb],
    ["motifs", true, motifsWeb],
  ]) {
    for (const [fr, trad] of Object.entries(complements[genre] || {})) {
      let problemes = validerTraduction(fr, trad, {
        motif,
        config: contexte.config,
        exceptions: contexte.exceptions,
        verifArabe: contexte.verifArabe,
      });
      if (motif) problemes = problemes.concat(validerGabarit(fr));
      for (const p of problemes) cas.push({ ...p, domaine: "web", fichier, cle: fr });
      if (problemes.some((p) => GRAVITES[p.categorie] !== "avertissement")) continue;
      if (cible.has(fr)) {
        cas.push({
          categorie: "doublon-complement",
          detail: "déjà présent dans les chunks (le chunk gagne)",
          domaine: "web",
          fichier,
          cle: fr,
        });
        continue;
      }
      cible.set(fr, trad);
      ajoutes++;
    }
  }
  return { cas, ajoutes };
}

/**
 * Assemblage complet d'une langue. `options` : { racine, seuilExact, seuilMotifs, verifArabe }.
 * Retourne le rapport (sans rien écrire) avec les catalogues { web, api }.
 */
function assembler(langue, options) {
  const config = LANGUES[langue];
  if (!config) throw new Error(`langue non prise en charge : ${langue} (${Object.keys(LANGUES).join(", ")})`);
  const { racine } = options;
  const seuilExact = options.seuilExact ?? 98;
  const seuilMotifs = options.seuilMotifs ?? 100;
  const formats = [];

  const webSrc = path.join(racine, "apps", "web", "src", "i18n");
  const apiSrc = path.join(racine, "apps", "api", "src", "i18n");
  const dossierTradWeb = path.join(webSrc, "traductions", langue);
  const dossierTradApi = path.join(apiSrc, "traductions", langue);

  let exceptionsListe = [];
  const fichierExc = path.join(dossierTradWeb, "exceptions-identiques.json");
  if (fs.existsSync(fichierExc)) {
    const lu = lireJson(fichierExc, formats);
    if (lu !== undefined) {
      if (Array.isArray(lu) && lu.every((x) => typeof x === "string")) exceptionsListe = lu;
      else formats.push({ fichier: fichierExc, detail: "un tableau de chaînes est attendu" });
    }
  }
  const fichierCompl = path.join(dossierTradWeb, "complements.json");
  const complements = fs.existsSync(fichierCompl) ? lireJson(fichierCompl, formats) : undefined;

  const contexte = {
    config,
    exceptions: new Set(exceptionsListe),
    verifArabe: options.verifArabe !== false,
    formats,
  };
  const chunksWeb = chargerChunks(path.join(webSrc, "source", "chunks"), "web", formats);
  const chunksApi = chargerChunks(path.join(apiSrc, "source", "chunks"), "api", formats);
  const web = assemblerDomaine("web", chunksWeb, dossierTradWeb, contexte);
  const api = assemblerDomaine("api", chunksApi, dossierTradApi, contexte);
  const compl = assemblerComplements(complements, web.exact, web.motifs, contexte);

  const total = (domaine, motif) =>
    domaine.chunks.reduce((s, c) => s + (motif ? c.motifs : c.exactes), 0);
  const compte = (chunks, motif) => {
    let n = 0;
    for (const chunk of chunks) for (const e of chunk.entrees) if (e && (e.motif === true) === motif) n++;
    return n;
  };
  const couverture = (domaine, chunks, motif, seuil) => {
    const n = compte(chunks, motif);
    const ok = total(domaine, motif);
    const pct = pourcentage(ok, n);
    return { total: n, traduites: ok, pourcentage: pct, seuil, atteint: pct >= seuil };
  };
  const couvertures = {
    webExact: couverture(web, chunksWeb, false, seuilExact),
    webMotifs: couverture(web, chunksWeb, true, seuilMotifs),
    apiExact: couverture(api, chunksApi, false, seuilExact),
    apiMotifs: couverture(api, chunksApi, true, seuilMotifs),
  };

  const cas = [...web.cas, ...api.cas, ...compl.cas];
  const parCategorie = {};
  for (const c of cas) {
    (parCategorie[c.categorie] ||= { gravite: GRAVITES[c.categorie], total: 0, cas: [] }).total++;
    const liste = parCategorie[c.categorie].cas;
    if (liste.length < MAX_CAS) liste.push({ domaine: c.domaine, fichier: c.fichier, cle: tronquer(c.cle), detail: c.detail });
  }
  const erreurs = cas.filter((c) => GRAVITES[c.categorie] === "erreur").length + formats.length;
  const avertissements = cas.filter((c) => GRAVITES[c.categorie] === "avertissement").length;
  const seuilsAtteints = Object.values(couvertures).every((c) => c.atteint);

  return {
    langue,
    chunks: { web: web.chunks, api: api.chunks },
    couvertures,
    complements: { ajoutes: compl.ajoutes },
    formats,
    categories: parCategorie,
    erreurs,
    avertissements,
    seuilsAtteints,
    succes: erreurs === 0 && seuilsAtteints,
    catalogues: {
      web: { exact: Object.fromEntries(web.exact), motifs: Object.fromEntries(web.motifs) },
      api: { exact: Object.fromEntries(api.exact), motifs: Object.fromEntries(api.motifs) },
    },
  };
}

/** Écrit les deux catalogues ; retourne les chemins écrits. Ne fait rien si une erreur de format bloque. */
function ecrire(rapport, racine) {
  const cibles = [
    [path.join(racine, "apps", "web", "src", "i18n", "catalogues"), rapport.catalogues.web],
    [path.join(racine, "apps", "api", "src", "i18n", "catalogues"), rapport.catalogues.api],
  ];
  const ecrits = [];
  for (const [dossier, catalogue] of cibles) {
    fs.mkdirSync(dossier, { recursive: true });
    const fichier = path.join(dossier, `${rapport.langue}.json`);
    fs.writeFileSync(fichier, JSON.stringify(catalogue, null, 2) + "\n", "utf8");
    ecrits.push(fichier);
  }
  return ecrits;
}

/* ------------------------------------------------------------------ rapport */

function formaterRapport(rapport) {
  const l = [];
  const ligne = (t = "") => l.push(t);
  ligne(`Assemblage des catalogues « ${rapport.langue} »`);
  ligne();
  for (const domaine of ["web", "api"]) {
    ligne(`Chunks ${domaine} :`);
    for (const c of rapport.chunks[domaine]) {
      ligne(`  ${c.chunk.padEnd(14)} ${String(c.traduites).padStart(5)} / ${String(c.entrees).padEnd(5)} ${pourcentage(c.traduites, c.entrees)} %`);
    }
  }
  ligne();
  ligne("Couverture (entrées valides) :");
  const noms = {
    webExact: "web exact ",
    webMotifs: "web motifs",
    apiExact: "api exact ",
    apiMotifs: "api motifs",
  };
  for (const [cle, c] of Object.entries(rapport.couvertures)) {
    ligne(`  ${noms[cle]}  ${c.traduites} / ${c.total}  ${c.pourcentage} %  (seuil ${c.seuil} %) ${c.atteint ? "OK" : "INSUFFISANT"}`);
  }
  ligne(`  compléments ajoutés : ${rapport.complements.ajoutes}`);
  ligne();
  ligne(`Erreurs : ${rapport.erreurs}   Avertissements : ${rapport.avertissements}`);
  for (const f of rapport.formats) ligne(`  [format] ${f.fichier} : ${f.detail}`);
  for (const [categorie, info] of Object.entries(rapport.categories)) {
    ligne();
    ligne(`[${info.gravite}] ${categorie} : ${info.total}`);
    for (const c of info.cas) ligne(`  ${c.domaine}/${c.fichier}  « ${c.cle} »  ${c.detail}`);
    if (info.total > info.cas.length) ligne(`  … et ${info.total - info.cas.length} autres`);
  }
  ligne();
  ligne(rapport.succes ? "Résultat : succès." : "Résultat : échec (erreurs ou couverture insuffisante).");
  return l.join("\n");
}

/* ------------------------------------------------------------------ ligne de commande */

function lireArguments(argv) {
  const opts = {
    langue: undefined,
    racine: path.resolve(__dirname, ".."),
    ecriture: true,
    seuilExact: 98,
    seuilMotifs: 100,
    verifArabe: true,
    json: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const valeur = () => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`valeur manquante pour ${a}`);
      return v;
    };
    if (a === "--racine") opts.racine = path.resolve(valeur());
    else if (a === "--sans-ecriture") opts.ecriture = false;
    else if (a === "--seuil-exact") opts.seuilExact = Number(valeur());
    else if (a === "--seuil-motifs") opts.seuilMotifs = Number(valeur());
    else if (a === "--sans-verif-arabe") opts.verifArabe = false;
    else if (a === "--json") opts.json = true;
    else if (a.startsWith("--")) throw new Error(`option inconnue : ${a}`);
    else if (opts.langue === undefined) opts.langue = a;
    else throw new Error(`argument inattendu : ${a}`);
  }
  if (!opts.langue || !LANGUES[opts.langue]) {
    throw new Error(`langue requise parmi : ${Object.keys(LANGUES).join(", ")}`);
  }
  if (Number.isNaN(opts.seuilExact) || Number.isNaN(opts.seuilMotifs)) {
    throw new Error("les seuils doivent être des nombres");
  }
  return opts;
}

/** Point d'entrée : retourne le code de sortie (la sortie standard reçoit le rapport). */
function principal(argv, sortie = (t) => process.stdout.write(t + "\n")) {
  let opts;
  try {
    opts = lireArguments(argv);
  } catch (e) {
    sortie(`Erreur : ${e.message}\nUsage : node scripts/i18n-assembler.cjs <es|ar> [--racine <dir>] [--sans-ecriture] [--seuil-exact <pct>] [--seuil-motifs <pct>] [--sans-verif-arabe] [--json]`);
    return 2;
  }
  const rapport = assembler(opts.langue, opts);
  let ecrits = [];
  const bloque = rapport.formats.length > 0;
  if (opts.ecriture && !bloque) ecrits = ecrire(rapport, opts.racine);
  const { catalogues: _catalogues, ...publiable } = rapport;
  if (opts.json) {
    sortie(JSON.stringify({ ...publiable, ecrits, ecritureBloquee: opts.ecriture && bloque }, null, 2));
  } else {
    sortie(formaterRapport(rapport));
    if (opts.ecriture && bloque) sortie("\nÉcriture BLOQUÉE : erreur de format (voir ci-dessus).");
    for (const f of ecrits) sortie(`Écrit : ${path.relative(opts.racine, f)}`);
    if (ecrits.length > 0) {
      sortie("\nRappel : lancer ensuite `pnpm i18n:catalogues` pour régénérer les scripts navigateur.");
    }
  }
  return rapport.succes ? 0 : 1;
}

module.exports = {
  LANGUES,
  GRAVITES,
  placeholdersDe,
  compilerMotif,
  estPhrase,
  validerTraduction,
  validerGabarit,
  assembler,
  ecrire,
  formaterRapport,
  lireArguments,
  principal,
};

if (require.main === module) {
  process.exitCode = principal(process.argv.slice(2));
}
