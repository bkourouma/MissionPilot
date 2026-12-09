import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

/**
 * Test de `scripts/i18n-extraire.cjs`. Placé ici (et non dans scripts/) car seul le vitest d'apps/web
 * (`src/**\/*.test.ts`) est exécuté par `pnpm test` ; le script CommonJS est chargé via createRequire.
 */
interface Paire {
  fr: string;
  en: string;
  motif: boolean;
  ligne: number;
}
interface Entree {
  fr: string;
  en: string;
  motif: boolean;
  fichiers: string[];
}
interface Extracteur {
  extraireDeSource(
    texte: string,
    chemin: string,
  ): {
    paires: Paire[];
    nonExtractibles: { fichier: string; ligne: number; source: string }[];
    accolades: unknown[];
    appels: number;
  };
  agreger(p: { fichier: string; paires: Paire[] }[]): {
    version: 1;
    entrees: Entree[];
    total: number;
  };
  decouper(e: Entree[], n?: number): { morceau: number; sur: number; entrees: Entree[] }[];
  principal(argv: string[]): Promise<void>;
}

const require_ = createRequire(import.meta.url);
const { extraireDeSource, agreger, decouper, principal } = require_(
  "../../../../../scripts/i18n-extraire.cjs",
) as Extracteur;

const paires = (src: string, f = "x.tsx") =>
  extraireDeSource(src, f).paires.map(({ fr, en, motif }) => ({ fr, en, motif }));

describe("extraireDeSource", () => {
  it("extrait t simple, littéral de gabarit sans substitution et concaténation", () => {
    const r = paires(
      'const a = t("Bonjour", "Hello"); const b = t(`Salut`, `Hi`);' +
        'const c = t("Un " + "deux", "One " + "two");',
    );
    expect(r).toEqual([
      { fr: "Bonjour", en: "Hello", motif: false },
      { fr: "Salut", en: "Hi", motif: false },
      { fr: "Un deux", en: "One two", motif: false },
    ]);
  });

  it("gabarit ${} : placeholders dans l'ordre du français, anglais réordonné", () => {
    const r = paires("t(`${a.x} sur ${b}`, `${b} of ${a.x}`); t(`Brique ${c}`, `Block ${c}`);");
    expect(r).toEqual([
      { fr: "{0} sur {1}", en: "{1} of {0}", motif: true },
      { fr: "Brique {0}", en: "Block {0}", motif: true },
    ]);
  });

  it("gabarit : expression anglaise inconnue du français = non extractible", () => {
    const r = extraireDeSource("t(`A ${x}`, `B ${y}`); t(`A ${x}`, `B`);", "x.ts");
    expect(r.paires).toHaveLength(0);
    expect(r.nonExtractibles).toHaveLength(2);
    expect(r.appels).toBe(2);
  });

  it("<T/> : attributs chaîne, expressions et gabarits", () => {
    const src = `export const A = () => (<>
      <T fr="Enregistrer" en="Save" />
      <T fr={"Annuler"} en={'Cancel'} />
      <T fr={\`Fermer\`} en={\`Close\`} />
      <T fr={\`Reste \${n} jours\`} en={\`\${n} days left\`} />
      <T fr="Sans anglais" />
      <T fr={x} en="Dyn" />
    </>);`;
    const r = extraireDeSource(src, "a.tsx");
    expect(r.paires.map(({ fr, en, motif }) => ({ fr, en, motif }))).toEqual([
      { fr: "Enregistrer", en: "Save", motif: false },
      { fr: "Annuler", en: "Cancel", motif: false },
      { fr: "Fermer", en: "Close", motif: false },
      { fr: "Reste {0} jours", en: "{0} days left", motif: true },
    ]);
    expect(r.nonExtractibles).toHaveLength(2);
    expect(r.appels).toBe(6);
    expect(r.paires[0]?.ligne).toBe(2);
  });

  it("appel dynamique : non extractible avec ligne et source tronquée", () => {
    const longue = "x".repeat(300);
    const r = extraireDeSource(
      `const a = 1;\nt(fr, en);\nt(ok ? "A" : "B", "C");\nt(f("a"), "b");\nt("${longue}", g());`,
      "d.ts",
    );
    expect(r.paires).toHaveLength(0);
    expect(r.nonExtractibles.map((n) => n.ligne)).toEqual([2, 3, 4, 5]);
    expect(r.nonExtractibles[3]?.source.length).toBe(160);
    expect(r.nonExtractibles[0]).toMatchObject({ fichier: "d.ts", source: "t(fr, en)" });
  });

  it("ignore foo.t(...), t à 1 ou 3 arguments, et <Autre fr en/>", () => {
    const r = extraireDeSource(
      'i18n.t("a", "b"); t("seul"); t("a", "b", "c"); const T = <U fr="a" en="b" />;',
      "i.tsx",
    );
    expect(r.appels).toBe(0);
    expect(r.paires).toHaveLength(0);
    expect(r.nonExtractibles).toHaveLength(0);
  });

  it("signale les accolades littérales hors placeholder", () => {
    const r = extraireDeSource('t("Objet {a}", "Object {a}"); t(`{${x}}`, `{${x}}`);', "b.ts");
    expect(r.paires).toHaveLength(2);
    expect(r.accolades).toHaveLength(2);
  });
});

describe("agreger et decouper", () => {
  const p = (fr: string, en = fr.toUpperCase()): Paire => ({ fr, en, motif: false, ligne: 1 });

  it("dédoublonne par paire, trie, et liste les fichiers triés", () => {
    const a = agreger([
      { fichier: "b.tsx", paires: [p("z"), p("a")] },
      { fichier: "a.tsx", paires: [p("a"), p("a", "other")] },
    ]);
    expect(a.total).toBe(3);
    expect(a.entrees.map((e) => [e.fr, e.en, e.fichiers])).toEqual([
      ["a", "A", ["a.tsx", "b.tsx"]],
      ["a", "other", ["a.tsx"]],
      ["z", "Z", ["b.tsx"]],
    ]);
  });

  it("découpage déterministe, groupé par premier fichier, sans perte", () => {
    const entrees = agreger([
      { fichier: "f2.tsx", paires: ["e", "d", "c"].map((x) => p(x)) },
      { fichier: "f1.tsx", paires: ["b", "a", "c"].map((x) => p(x)) },
      { fichier: "f3.tsx", paires: ["g", "f"].map((x) => p(x)) },
    ]).entrees;
    const m1 = decouper(entrees, 3);
    const m2 = decouper([...entrees].reverse(), 3);
    expect(m1).toEqual(m2);
    expect(m1.map((m) => [m.morceau, m.sur, m.entrees.length])).toEqual([
      [1, 3, 3],
      [2, 3, 2],
      [3, 3, 2],
    ]);
    // "c" apparaît dans f1 et f2 : attribuée à f1, donc au premier morceau.
    expect(m1[0]?.entrees.map((e) => e.fr)).toEqual(["a", "b", "c"]);
    expect(m1.flatMap((m) => m.entrees)).toHaveLength(entrees.length);
    expect(decouper([], 5)).toEqual([]);
  });
});

describe("principal (CLI)", () => {
  it("lit apps/web/src de la racine donnée, écrit web.json et les chunks", async () => {
    const racine = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-extraire-"));
    const src = path.join(racine, "apps/web/src/app");
    fs.mkdirSync(src, { recursive: true });
    fs.writeFileSync(path.join(src, "page.tsx"), 'export const a = t("Un", "One");\n');
    fs.writeFileSync(path.join(src, "page.test.tsx"), 't("Ignoré", "Ignored");\n');
    fs.writeFileSync(path.join(src, "types.d.ts"), 't("Ignoré", "Ignored");\n');
    const sortie = path.join(racine, "sortie");
    fs.mkdirSync(path.join(sortie, "chunks"), { recursive: true });
    fs.writeFileSync(path.join(sortie, "chunks/web-099.json"), "{}");
    const log = console.log;
    console.log = () => undefined;
    try {
      await principal(["--racine", racine, "--sortie", sortie, "--decouper"]);
    } finally {
      console.log = log;
    }
    const web = JSON.parse(fs.readFileSync(path.join(sortie, "web.json"), "utf8"));
    expect(web).toEqual({
      version: 1,
      entrees: [{ fr: "Un", en: "One", motif: false, fichiers: ["apps/web/src/app/page.tsx"] }],
      total: 1,
    });
    expect(fs.readdirSync(path.join(sortie, "chunks"))).toEqual(["web-001.json"]);
    fs.rmSync(racine, { recursive: true, force: true });
  });
});
