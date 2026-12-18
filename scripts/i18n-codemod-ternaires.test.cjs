/**
 * Tests des codemods « ternaires » et « aligner la langue » (ADR-015) :
 * `node --test scripts/i18n-codemod-ternaires.test.cjs`.
 */
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const ts = require("typescript");
const { creerProgramme } = require("./i18n-codemod-langue.cjs");
const ternaires = require("./i18n-codemod-ternaires.cjs");
const aligner = require("./i18n-codemod-aligner-langue.cjs");

/** Écrit `f.ts` (et un tsconfig) dans un dossier temporaire, appelle `fn(programme, fichier)`. */
function avecFixture(source, fn) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "codemod-ternaires-"));
  try {
    fs.writeFileSync(
      path.join(dossier, "tsconfig.json"),
      JSON.stringify({ compilerOptions: { strict: true, noEmit: true }, include: ["f.ts"] }),
    );
    const fichier = path.join(dossier, "f.ts");
    fs.writeFileSync(fichier, source);
    return fn(creerProgramme(ts, path.join(dossier, "tsconfig.json")), fichier);
  } finally {
    fs.rmSync(dossier, { recursive: true, force: true });
  }
}

const TERNAIRES = `type Langue = "fr" | "en" | "es" | "ar";
declare const langue: Langue;
const LIB = { a: "Brouillon" } as const;
const LIB_EN = { a: "Draft" } as const;
declare const k: "a";
export const r1 = langue !== "fr" ? "Save" : "Enregistrer";
export const r2 = (langue !== "fr" ? LIB_EN : LIB)[k];
export const r3 = langue !== "fr" ? LIB_EN : LIB;
export const r4 = (fr: string, en: string) => (langue !== "fr" ? en : fr);
export function f(l: Langue) {
  const en = l !== "fr";
  return en ? "Yes" : "Oui";
}
export function g(l: Langue): string {
  if (l === "fr") return "Non";
  return "No";
}
export const r5 = langue !== "fr" ? "en-GB" : "fr-FR";
export const r6 = langue !== "fr" ? 1 : 0;
export const r7 = langue !== "fr" ? ":" : " :";
export const r8 = langue === "fr" ? "ou" : "or";
`;

test("ternaires : chaînes, tables, raccourci t, drapeau, si / retour", () => {
  avecFixture(TERNAIRES, (programme, fichier) => {
    const r = ternaires.transformerFichier(ts, programme, fichier);
    assert.ok(r.modifie);
    const t = r.texte;
    assert.match(t, /^import \{ creerTraduire, traduireValeurs \} from "@missionpilot\/shared";/m);
    assert.match(t, /r1 = creerTraduire\(langue\)\("Enregistrer", "Save"\);/);
    assert.match(t, /r2 = creerTraduire\(langue\)\(LIB\[k\], LIB_EN\[k\]\);/);
    assert.match(t, /r3 = traduireValeurs\(langue, LIB, LIB_EN\);/);
    assert.match(t, /r4 = creerTraduire\(langue\);/);
    assert.match(t, /return creerTraduire\(l\)\("Oui", "Yes"\);/);
    assert.doesNotMatch(t, /const en = l !== "fr"/, "drapeau devenu inutile supprimé");
    assert.match(t, /return creerTraduire\(l\)\("Non", "No"\);/);
    assert.match(t, /r8 = creerTraduire\(langue\)\("ou", "or"\);/);
    // Non touchés : code de locale, nombres, ponctuation seule.
    assert.match(t, /r5 = langue !== "fr" \? "en-GB" : "fr-FR";/);
    assert.match(t, /r6 = langue !== "fr" \? 1 : 0;/);
    assert.match(t, /r7 = langue !== "fr" \? ":" : " :";/);
    assert.ok(r.refus.length >= 3);
  });
});

test("ternaires : un drapeau encore utilisé est gardé ; import ajouté à l'existant", () => {
  const src = `import { type Langue as L } from "@missionpilot/shared";
type Langue = "fr" | "en" | "es" | "ar";
export function f(l: Langue) {
  const en = l !== "fr";
  const n = en ? 1 : 2;
  return [n, en ? "Yes" : "Oui"];
}
export type X = L;
`;
  avecFixture(src, (programme, fichier) => {
    const r = ternaires.transformerFichier(ts, programme, fichier);
    assert.match(r.texte, /import \{ type Langue as L, creerTraduire \} from "@missionpilot\/shared";/);
    assert.match(r.texte, /const en = l !== "fr";/);
    assert.match(r.texte, /creerTraduire\(l\)\("Oui", "Yes"\)/);
  });
});

const ALIGNER = `type Langue = "fr" | "en" | "es" | "ar";
declare function t(fr: string, en: string): string;
function formaterDate(v: string, fuseau = "UTC", langue: Langue = "fr"): string {
  return v + fuseau + langue;
}
export function h(langue: Langue, d: string) {
  return t(\`Le \${formaterDate(d)}\`, \`On \${formaterDate(d, "UTC", langue)}\`);
}
export function i(langue: Langue, d: string) {
  return t(\`Du \${formaterDate(d)}\`, \`From \${formaterDate(d, undefined, "en")}\`);
}
export function j(langue: Langue, d: string) {
  return formaterDate(d);
}
export function k(d: string) {
  return t(\`Le \${formaterDate(d)}\`, \`On \${formaterDate(d, "Europe/Paris", "en")}\`);
}
`;

test("aligner : l'appel français reprend la langue de l'appel anglais", () => {
  avecFixture(ALIGNER, (programme, fichier) => {
    const r = aligner.transformerFichier(ts, programme, fichier, {
      formateurs: true,
      fichiersFormateurs: new Set([path.resolve(fichier)]),
    });
    const t = r.texte;
    assert.match(t, /t\(`Le \$\{formaterDate\(d, "UTC", langue\)\}`, `On \$\{formaterDate\(d, "UTC", langue\)\}`\)/);
    // « en » écrit en dur : remplacé par la langue des deux côtés
    assert.match(t, /t\(`Du \$\{formaterDate\(d, undefined, langue\)\}`, `From \$\{formaterDate\(d, undefined, langue\)\}`\)/);
    // formateur sans langue, langue visible : ajoutée
    assert.match(t, /return formaterDate\(d, undefined, langue\);/);
    // fuseau différent du défaut et pas de langue visible : rien
    assert.match(t, /t\(`Le \$\{formaterDate\(d\)\}`, `On \$\{formaterDate\(d, "Europe\/Paris", "en"\)\}`\)/);
  });
});
