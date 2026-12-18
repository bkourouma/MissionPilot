/** Test du codemod de langue : `node --test scripts/i18n-codemod-langue.test.cjs`. */
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const ts = require("typescript");
const { transformerFichier, creerProgramme } = require("./i18n-codemod-langue.cjs");

const FIXTURE = `
type Langue = "fr" | "en" | "es" | "ar";
type Ancienne = "fr" | "en";
type Transcription = "en" | "de";
declare const l: Langue;
declare const a: Ancienne;
declare const t: Transcription;
declare const s: string;
declare const u: Langue | undefined;
export const r = [
  l === "en",
  l == "en",
  "en" === l,
  l !== "en",
  l != 'en',
  a === "en",
  t === "en",
  s === "en",
  u === "en",
  l === "fr",
  ["en", "fr"].includes(s),
];
`;

test("réécrit seulement les comparaisons de type Langue", () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "codemod-langue-"));
  try {
    fs.writeFileSync(
      path.join(dossier, "tsconfig.json"),
      JSON.stringify({ compilerOptions: { strict: true, noEmit: true }, include: ["f.ts"] }),
    );
    const fichier = path.join(dossier, "f.ts");
    fs.writeFileSync(fichier, FIXTURE);
    const programme = creerProgramme(ts, path.join(dossier, "tsconfig.json"));
    const res = transformerFichier(ts, programme, fichier);
    assert.equal(res.changements.length, 6);
    const lignes = res.texte.split("\n");
    assert.deepEqual(lignes.slice(10, 16), [
      '  l !== "fr",',
      '  l != "fr",',
      '  "fr" !== l,',
      '  l === "fr",',
      "  l == 'fr',",
      '  a !== "fr",',
    ]);
    // Inchangés : autre union, string, avec undefined, déjà fr, liste.
    assert.deepEqual(lignes.slice(16, 21), [
      '  t === "en",',
      '  s === "en",',
      '  u === "en",',
      '  l === "fr",',
      '  ["en", "fr"].includes(s),',
    ]);
  } finally {
    fs.rmSync(dossier, { recursive: true, force: true });
  }
});
