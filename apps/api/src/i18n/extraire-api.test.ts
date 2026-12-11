import { createRequire } from "node:module";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { compilerMotif, placeholdersDe } from "@missionpilot/shared";

const racine = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const extracteur = createRequire(import.meta.url)(
  join(racine, "scripts/i18n-extraire-api.cjs"),
) as {
  gabaritDeRegExp: (
    r: RegExp | string,
  ) => { gabarit: string; groupes: number } | { erreur: string };
  extraire: (s: {
    exacts: Record<string, string>;
    messages: Record<string, string>;
    motifs: ReadonlyArray<readonly [RegExp, (...g: string[]) => string]>;
  }) => {
    entrees: { fr: string; en: string; motif: boolean }[];
    total: number;
    nonConvertibles: { source: string; raison: string }[];
  };
  decouper: (
    e: { fr: string; en: string; motif: boolean }[],
    t?: number,
  ) => { morceau: number; sur: number; entrees: { fr: string }[] }[];
  chargerSources: (racine: string) => Parameters<typeof extracteur.extraire>[0];
  principal: (argv: string[]) => Promise<void>;
};

const temporaires: string[] = [];
afterEach(() => {
  for (const d of temporaires.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("gabaritDeRegExp", () => {
  it("retire les ancres, convertit les groupes et résout les échappements", () => {
    expect(extracteur.gabaritDeRegExp(/^(\d+) lignes au plus par état financier\.$/)).toEqual({
      gabarit: "{0} lignes au plus par état financier.",
      groupes: 1,
    });
    expect(extracteur.gabaritDeRegExp(/^Au plus (\d+) \(max (.+?)\) par (.+)\.$/)).toEqual({
      gabarit: "Au plus {0} (max {1}) par {2}.",
      groupes: 3,
    });
    expect(extracteur.gabaritDeRegExp(/^([A-Za-z0-9_.-]+) : (.+)$/)).toEqual({
      gabarit: "{0} : {1}",
      groupes: 2,
    });
    expect(extracteur.gabaritDeRegExp(/^(.+) introuvable\b/)).toEqual({
      gabarit: "{0} introuvable",
      groupes: 1,
    });
  });

  it("refuse alternation, groupe non capturant, imbriqué, classe ou quantificateur", () => {
    for (const r of [
      /^(a|b) c$/,
      /^a|b$/,
      /^a(?: (.+))?$/,
      /^(\d+(?:[.,]\d+)?) Mo$/,
      /^a+ b$/,
      /^a \d b$/,
      /^(.+)? b$/,
    ]) {
      expect(extracteur.gabaritDeRegExp(r)).toHaveProperty("erreur");
    }
  });
});

describe("extraire (fixture)", () => {
  const sources = {
    exacts: { Bonjour: "Hello" },
    messages: { Bonjour: "Hello", Mission: "Engagement" },
    motifs: [
      [/^(.+) introuvable\.$/, (q: string) => `${q} not found.`],
      [/^(\d+) sur (\d+)\.$/, (a: string, b: string) => `${b} over ${a}.`],
      [/^(a|b)$/, (x: string) => x],
      [
        /^boom (.+)$/,
        () => {
          throw new Error("x");
        },
      ],
    ] as ReadonlyArray<readonly [RegExp, (...g: string[]) => string]>,
  };

  it("exactes dédoublonnées, fragments inclus, motifs rendus avec {0}, {1}", () => {
    const r = extracteur.extraire(sources);
    expect(r.entrees).toEqual([
      { fr: "Bonjour", en: "Hello", motif: false },
      { fr: "Mission", en: "Engagement", motif: false },
      { fr: "{0} introuvable.", en: "{0} not found.", motif: true },
      { fr: "{0} sur {1}.", en: "{1} over {0}.", motif: true },
    ]);
    expect(r.total).toBe(4);
    expect(r.nonConvertibles.map((n) => n.source)).toEqual(["^(a|b)$", "^boom (.+)$"]);
  });

  it("decouper : tri par français, tailles équilibrées", () => {
    const entrees = Array.from({ length: 10 }, (_, i) => ({
      fr: `m${9 - i}`,
      en: "x",
      motif: false,
    }));
    const m = extracteur.decouper(entrees, 4);
    expect(m.map((x) => x.entrees.length)).toEqual([4, 3, 3]);
    expect(m[0]).toMatchObject({ morceau: 1, sur: 3 });
    expect(m.flatMap((x) => x.entrees.map((e) => e.fr))).toEqual(
      Array.from({ length: 10 }, (_, i) => `m${i}`),
    );
    expect(extracteur.decouper([])).toEqual([]);
  });
});

describe("extraire (vraies tables de l'API)", () => {
  const r = extracteur.extraire(extracteur.chargerSources(racine));
  const motifs = r.entrees.filter((e) => e.motif);

  it("produit des entrées exactes et des motifs", () => {
    expect(r.total).toBeGreaterThan(1000);
    expect(r.entrees.filter((e) => !e.motif).length).toBeGreaterThan(1000);
    expect(motifs.length).toBeGreaterThan(100);
    expect(r.entrees.find((e) => e.fr === "Mission")?.en).toBe("Engagement");
    expect(motifs.some((e) => e.fr === "{0} introuvable.")).toBe(true);
  });

  it("chaque gabarit se compile et son anglais n'invente aucun placeholder", () => {
    for (const e of motifs) {
      expect(() => compilerMotif(e.fr)).not.toThrow();
      const fr = placeholdersDe(e.fr);
      expect(fr.length).toBeGreaterThan(0);
      // Les placeholders anglais sont un sous-ensemble des français (un rendu peut en répéter ou
      // en omettre un : cas relevé dans non-convertibles/revue, pas une erreur d'extraction).
      for (const p of placeholdersDe(e.en)) expect(fr).toContain(p);
    }
  });

  it("les motifs non convertibles sont peu nombreux et chacun porte sa raison", () => {
    expect(r.nonConvertibles.length).toBeLessThan(10);
    for (const n of r.nonConvertibles) expect(n.raison).not.toBe("");
  });
});

describe("CLI (principal)", () => {
  it("écrit api.json, non-convertibles.json et les morceaux ; supprime les anciens", async () => {
    const sortie = mkdtempSync(join(tmpdir(), "mp-api-"));
    temporaires.push(sortie);
    mkdirSync(join(sortie, "chunks"));
    writeFileSync(join(sortie, "chunks", "api-099.json"), "{}");
    await extracteur.principal(["--decouper", "500", "--racine", racine, "--sortie", sortie]);
    const api = JSON.parse(readFileSync(join(sortie, "api.json"), "utf8")) as {
      version: number;
      total: number;
      entrees: unknown[];
    };
    expect(api.version).toBe(1);
    expect(api.total).toBe(api.entrees.length);
    const chunks = readdirSync(join(sortie, "chunks"));
    expect(chunks).not.toContain("api-099.json");
    expect(chunks[0]).toBe("api-001.json");
    const somme = chunks
      .map(
        (f) =>
          (JSON.parse(readFileSync(join(sortie, "chunks", f), "utf8")) as { entrees: unknown[] })
            .entrees.length,
      )
      .reduce((a, b) => a + b, 0);
    expect(somme).toBe(api.total);
  });
});
