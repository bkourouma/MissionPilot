import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { estCatalogue, type Catalogue } from "@missionpilot/shared";
import exceptions from "./exceptions-fraicheur.json";

/**
 * Fraîcheur des catalogues es / ar (ADR-015) : « tout nouveau t(fr, en) se traduit en es et ar ».
 * Les tests de couverture existants lisent les chunks COMMITTÉS ; celui-ci ré-extrait les textes
 * depuis le code (dans un dossier temporaire, jamais dans le dépôt) et exige que chacun soit
 * traduit, ou listé dans exceptions-fraicheur.json.
 */

const RACINE = path.resolve(__dirname, "../../../../..");
const LANGUES = ["es", "ar"] as const;
const DOMAINES = [
  { nom: "web", script: "scripts/i18n-extraire.cjs" },
  { nom: "api", script: "scripts/i18n-extraire-api.cjs" },
] as const;

interface EntreeExtraite {
  fr: string;
  motif: boolean;
  fichiers?: string[];
}

const MARCHE =
  "Marche à suivre : `pnpm i18n:extraire` (puis `pnpm i18n:extraire-api` pour l'API), traduire les textes " +
  "en es et ar, `pnpm i18n:catalogues` ; voir docs/workflows/RUNBOOK.md.";

let dossier = "";
const extraites: Record<string, EntreeExtraite[]> = {};

function lireJson<T>(chemin: string): T {
  return JSON.parse(fs.readFileSync(chemin, "utf8")) as T;
}

beforeAll(() => {
  dossier = fs.mkdtempSync(path.join(os.tmpdir(), "mp-fraicheur-"));
  for (const { nom, script } of DOMAINES) {
    const r = spawnSync(process.execPath, [script, "--sortie", dossier], {
      cwd: RACINE,
      encoding: "utf8",
    });
    if (r.status !== 0) throw new Error(`${script} a échoué : ${r.stderr || r.stdout}`);
    extraites[nom] = lireJson<{ entrees: EntreeExtraite[] }>(
      path.join(dossier, `${nom}.json`),
    ).entrees;
  }
}, 120_000);

afterAll(() => {
  if (dossier) fs.rmSync(dossier, { recursive: true, force: true });
});

const cle = (e: { fr: string; motif: boolean }) => `${e.motif ? "M" : "E"}\u0000${e.fr}`;

for (const { nom } of DOMAINES) {
  for (const langue of LANGUES) {
    describe(`fraîcheur ${nom} / ${langue}`, () => {
      const brut = lireJson<unknown>(
        path.join(RACINE, `apps/${nom}/src/i18n/catalogues/${langue}.json`),
      );
      const permises = new Set(
        (exceptions as unknown as Record<string, Record<string, string[]>>)[nom]?.[langue] ?? [],
      );

      it("traduit chaque texte du code (hors exceptions listées)", () => {
        expect(estCatalogue(brut)).toBe(true);
        const cat = brut as Catalogue;
        const manquants = (extraites[nom] ?? []).filter(
          (e) =>
            !Object.hasOwn(e.motif ? (cat.motifs ?? {}) : cat.exact, e.fr) && !permises.has(e.fr),
        );
        const detail = manquants
          .slice(0, 20)
          .map(
            (e) =>
              `  - ${JSON.stringify(e.fr)}${e.motif ? " (motif)" : ""}  [${e.fichiers?.[0] ?? "?"}]`,
          )
          .join("\n");
        expect(
          manquants.length,
          `${manquants.length} texte(s) ${nom} non traduit(s) en ${langue} :\n${detail}\n${MARCHE}`,
        ).toBe(0);
      });

      it("ne garde pas d'exception devenue inutile", () => {
        const cat = brut as Catalogue;
        const inutiles = [...permises].filter(
          (fr) => Object.hasOwn(cat.exact, fr) || Object.hasOwn(cat.motifs ?? {}, fr),
        );
        expect(inutiles.slice(0, 20), "à retirer de exceptions-fraicheur.json").toEqual([]);
      });
    });
  }
}

describe("source committée à jour", () => {
  it("web.json committé égale l'extraction du code", () => {
    const committees = lireJson<{ entrees: EntreeExtraite[] }>(
      path.join(RACINE, "apps/web/src/i18n/source/web.json"),
    ).entrees;
    const a = new Set(committees.map(cle));
    const b = new Set((extraites.web ?? []).map(cle));
    const nouveaux = [...b].filter((k) => !a.has(k));
    const disparus = [...a].filter((k) => !b.has(k));
    const fmt = (ks: string[]) =>
      ks
        .slice(0, 20)
        .map((k) => `  - ${JSON.stringify(k.split("\u0000")[1])}`)
        .join("\n");
    expect(
      nouveaux.length + disparus.length,
      `web.json périmé : ${nouveaux.length} nouveau(x), ${disparus.length} disparu(s).\n` +
        `Nouveaux :\n${fmt(nouveaux)}\nDisparus :\n${fmt(disparus)}\nLancer \`pnpm i18n:extraire\`. ${MARCHE}`,
    ).toBe(0);
  });
});
