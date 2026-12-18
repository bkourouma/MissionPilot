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
    racine?: string,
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

describe("traductions par catalogue (ADR-015) : creerTraduire, traduireValeurs, tables", () => {
  it("creerTraduire(l)(fr, en) et raccourci local const tr = creerTraduire(l)", () => {
    const r = extraireDeSource(
      'const a = creerTraduire(langue)("Oui", "Yes");\n' +
        "const tr = creerTraduire(langue);\n" +
        "const b = tr(`Reste ${n} jours`, `${n} days left`);\n" +
        'const c = autre("Non", "No");',
      "x.ts",
    );
    expect(r.appels).toBe(2);
    expect(r.paires.map(({ fr, en, motif }) => ({ fr, en, motif }))).toEqual([
      { fr: "Oui", en: "Yes", motif: false },
      { fr: "Reste {0} jours", en: "{0} days left", motif: true },
    ]);
  });

  it("ternaires et ?? appariés branche à branche", () => {
    expect(
      paires(
        't(ok ? "Ouvert" : "Fermé", ok ? "Open" : "Closed"); t(x ?? "Aucun", y ?? "None");',
        "x.ts",
      ),
    ).toEqual([
      { fr: "Ouvert", en: "Open", motif: false },
      { fr: "Fermé", en: "Closed", motif: false },
      { fr: "Aucun", en: "None", motif: false },
    ]);
  });

  it("tables du fichier : traduireValeurs et accès par clé dynamique", () => {
    const src = `
      const LIB = { brouillon: "Brouillon", code: "B1", n: 3, f: (x: number) => x } as const;
      const LIB_EN: Record<string, string> = { brouillon: "Draft", code: "B1", n: 3, f: "x" };
      const OPTIONS = [{ valeur: "a", libelle: "Annuel" }];
      const OPTIONS_EN = [{ valeur: "a", libelle: "Yearly" }];
      export const a = traduireValeurs(langue, LIB, LIB_EN);
      export const b = (k: string) => creerTraduire(langue)(LIB[k], LIB_EN[k]);
      export const c = traduireValeurs(langue, OPTIONS, OPTIONS_EN);
      export const d = creerTraduire(langue)(LIB.brouillon, LIB_EN.brouillon);
    `;
    const r = extraireDeSource(src, "x.ts");
    expect(r.paires.map((p) => [p.fr, p.en])).toEqual([
      ["Brouillon", "Draft"],
      ["Brouillon", "Draft"],
      ["Annuel", "Yearly"],
      ["Brouillon", "Draft"],
    ]);
    expect(r.nonExtractibles).toHaveLength(0);
  });

  it("paramètre de fonction : non résoluble, donc non extractible", () => {
    const r = extraireDeSource(
      "const LIB = { a: 'A' }; function f(LIB: Record<string, string>, en: Record<string, string>) { return traduireValeurs(l, LIB, en); }",
      "x.ts",
    );
    expect(r.paires).toHaveLength(0);
    expect(r.nonExtractibles).toHaveLength(1);
  });

  it("objets portant leurs deux versions : libelle / libelleEn, fr / en (sans es ni ar)", () => {
    const src = `
      const NAV = [{ id: "a", libelle: "Tableau de bord", libelleEn: "Dashboard", code: "x" }];
      const P = { fr: "Bonjour", en: "Hello" };
      const LANGUES = { fr: "Français", en: "English", es: "Español", ar: "العربية" };
      const MEME = { libelle: "Audit", libelleEn: "Audit" };
    `;
    expect(paires(src, "x.ts")).toEqual([
      { fr: "Tableau de bord", en: "Dashboard", motif: false },
      { fr: "Bonjour", en: "Hello", motif: false },
    ]);
  });

  it("suit les imports relatifs et @missionpilot/shared (ré-exports compris)", () => {
    const racine = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-imports-"));
    try {
      const lib = path.join(racine, "apps/web/src/lib");
      const partage = path.join(racine, "packages/shared/src");
      fs.mkdirSync(lib, { recursive: true });
      fs.mkdirSync(partage, { recursive: true });
      fs.writeFileSync(
        path.join(lib, "tables.ts"),
        'export const ETAT = { ok: "Conforme" };\nexport const ETAT_EN = { ok: "Compliant" };\n',
      );
      fs.writeFileSync(path.join(partage, "index.ts"), 'export * from "./roles";\n');
      fs.writeFileSync(
        path.join(partage, "roles.ts"),
        'export const ROLES_FR = { associe: "Associé" };\nexport const ROLES_EN = { associe: "Partner" };\n',
      );
      const src =
        'import { ETAT, ETAT_EN } from "./tables";\n' +
        'import { ROLES_FR, ROLES_EN } from "@missionpilot/shared";\n' +
        "export const a = traduireValeurs(l, ETAT, ETAT_EN);\n" +
        "export const b = (r: string) => creerTraduire(l)(ROLES_FR[r], ROLES_EN[r]);\n";
      const r = extraireDeSource(src, "apps/web/src/lib/page.ts", racine);
      expect(r.paires.map((p) => [p.fr, p.en])).toEqual([
        ["Conforme", "Compliant"],
        ["Associé", "Partner"],
      ]);
    } finally {
      fs.rmSync(racine, { recursive: true, force: true });
    }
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
