import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { afterEach, describe, expect, it } from "vitest";

/**
 * Test de `scripts/i18n-assembler.cjs`. Placé ici (seul le vitest d'apps/web est exécuté par
 * `pnpm test`) ; le script CommonJS est chargé via createRequire. Les fixtures vivent dans un dossier
 * temporaire passé comme racine : aucun vrai catalogue n'est touché.
 */
interface Probleme {
  categorie: string;
  detail: string;
}
interface Rapport {
  erreurs: number;
  avertissements: number;
  succes: boolean;
  seuilsAtteints: boolean;
  formats: unknown[];
  categories: Record<string, { gravite: string; total: number }>;
  couvertures: Record<string, { total: number; traduites: number; pourcentage: number }>;
  catalogues: {
    web: { exact: Record<string, string>; motifs: Record<string, string> };
    api: { exact: Record<string, string>; motifs: Record<string, string> };
  };
}
interface Assembleur {
  validerTraduction(
    fr: string,
    trad: unknown,
    options: {
      motif: boolean;
      config: unknown;
      exceptions: Set<string>;
      verifArabe: boolean;
    },
  ): Probleme[];
  validerGabarit(gabarit: string): Probleme[];
  assembler(
    langue: string,
    options: { racine: string; seuilExact?: number; seuilMotifs?: number; verifArabe?: boolean },
  ): Rapport;
  principal(argv: string[], sortie?: (t: string) => void): number;
  LANGUES: Record<string, unknown>;
}

const require_ = createRequire(import.meta.url);
const A = require_("../../../../../scripts/i18n-assembler.cjs") as Assembleur;

const dossiers: string[] = [];
afterEach(() => {
  for (const d of dossiers.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

interface Entree {
  fr: string;
  motif?: boolean;
}

/** Construit une racine temporaire : chunks web/api et traductions « es ». */
function racine(opts: {
  web?: Entree[];
  api?: Entree[];
  tradWeb?: Record<string, string>;
  tradApi?: Record<string, string>;
  complements?: unknown;
  exceptions?: string[];
}): string {
  const r = fs.mkdtempSync(path.join(os.tmpdir(), "mp-assembler-"));
  dossiers.push(r);
  const ecrire = (chemin: string, donnees: unknown) => {
    fs.mkdirSync(path.dirname(path.join(r, chemin)), { recursive: true });
    fs.writeFileSync(path.join(r, chemin), JSON.stringify(donnees));
  };
  const chunk = (entrees: Entree[]) => ({
    morceau: 1,
    sur: 1,
    entrees: entrees.map((e) => ({ fr: e.fr, en: e.fr, motif: e.motif ?? false, fichiers: [] })),
  });
  ecrire("apps/web/src/i18n/source/chunks/web-001.json", chunk(opts.web ?? []));
  ecrire("apps/api/src/i18n/source/chunks/api-001.json", chunk(opts.api ?? []));
  if (opts.tradWeb) ecrire("apps/web/src/i18n/traductions/es/web-001.json", opts.tradWeb);
  if (opts.tradApi) ecrire("apps/api/src/i18n/traductions/es/api-001.json", opts.tradApi);
  if (opts.complements)
    ecrire("apps/web/src/i18n/traductions/es/complements.json", opts.complements);
  if (opts.exceptions) {
    ecrire("apps/web/src/i18n/traductions/es/exceptions-identiques.json", opts.exceptions);
  }
  return r;
}

const configEs = (A.LANGUES as Record<string, unknown>)["es"];
const valider = (fr: string, trad: unknown, motif = false, exceptions: string[] = []) =>
  A.validerTraduction(fr, trad, {
    motif,
    config: configEs,
    exceptions: new Set(exceptions),
    verifArabe: true,
  }).map((p) => p.categorie);

describe("validerTraduction", () => {
  it("accepte une traduction correcte", () => {
    expect(valider("Enregistrer le projet.", "Guardar el proyecto.")).toEqual([]);
  });

  it("signale vide, absente et non-chaîne comme manquantes", () => {
    expect(valider("Annuler", "")).toEqual(["manquante"]);
    expect(valider("Annuler", undefined)).toEqual(["manquante"]);
    expect(valider("Annuler", 12)).toEqual(["manquante"]);
  });

  it("exige les mêmes placeholders pour un motif", () => {
    expect(valider("Mission {0} : {1}", "Misión {0}", true)).toEqual(["placeholders-differents"]);
    expect(valider("Mission {0} : {1}", "{1} en la misión {0}", true)).toEqual([]);
  });

  it("interdit tout placeholder dans une entrée sans motif", () => {
    expect(valider("Annuler", "Cancelar {0}")).toContain("placeholder-interdit");
  });

  it("exige les mêmes espaces de début et de fin", () => {
    expect(valider(" · limité par ", "· limitado por")).toContain("espaces-de-bord");
    expect(valider(" · limité par ", " · limitado por ")).not.toContain("espaces-de-bord");
  });

  it("refuse une phrase identique au français, sauf exception", () => {
    const phrase = "Voir toutes les missions du cabinet";
    expect(valider(phrase, phrase)).toContain("identique-phrase");
    expect(valider(phrase, phrase, false, [phrase])).not.toContain("identique-phrase");
  });

  it("avertit seulement pour un texte court identique, et ignore les sigles", () => {
    const court = A.validerTraduction("Mission", "Mission", {
      motif: false,
      config: configEs,
      exceptions: new Set(),
      verifArabe: true,
    });
    expect(court.map((p) => p.categorie)).toEqual(["identique-court"]);
    expect(valider("TVA", "TVA")).toEqual([]);
    expect(valider("Mission", "Mission", false, ["Mission"])).toEqual([]);
  });

  it("refuse les caractères d'un script interdit", () => {
    expect(valider("Enregistrer", "Guardar مرحبا")).toContain("script-interdit");
    expect(valider("Enregistrer", "Guardar 保存")).toContain("script-interdit");
    expect(valider("Enregistrer", "Сохранить")).toContain("script-interdit");
  });

  it("refuse les retours chariot et caractères de contrôle", () => {
    expect(valider("Enregistrer", "Guardar\r")).toContain("caractere-controle");
    expect(valider("Enregistrer", "Guar\u0001dar")).toContain("caractere-controle");
  });

  it("avertit sur balises, guillemets, nombres et ponctuation finale", () => {
    expect(valider("Un <b>texte</b> utile", "Un texto útil")).toContain("balises");
    expect(valider("Le « mot » clé", "La palabra clave")).toContain("guillemets");
    expect(valider("Trois fois 12 jours", "Tres veces 13 días")).toContain("nombres");
    expect(valider("Voulez-vous continuer ?", "¿Desea continuar")).toContain("ponctuation-finale");
  });

  it("n'impose pas la casse initiale", () => {
    expect(valider("Enregistrer", "guardar")).toEqual([]);
  });

  it("exige des lettres arabes pour la langue ar (désactivable)", () => {
    const ar = A.LANGUES["ar"];
    const sans = (verifArabe: boolean) =>
      A.validerTraduction("Voir toutes les missions du cabinet", "See all the missions", {
        motif: false,
        config: ar,
        exceptions: new Set(),
        verifArabe,
      }).map((p) => p.categorie);
    expect(sans(true)).toContain("arabe-absent");
    expect(sans(false)).not.toContain("arabe-absent");
  });
});

describe("validerGabarit", () => {
  it("refuse un gabarit sans littéral", () => {
    expect(A.validerGabarit("{0}").map((p) => p.categorie)).toEqual(["motif-sans-litteral"]);
    expect(A.validerGabarit("{0} {1}").map((p) => p.categorie)).toEqual(["motif-sans-litteral"]);
  });
  it("accepte un gabarit avec littéral", () => {
    expect(A.validerGabarit("Mission {0}")).toEqual([]);
  });
});

describe("assembler", () => {
  const web: Entree[] = [
    { fr: "Enregistrer le projet" },
    { fr: "Mission {0} : {1}", motif: true },
    { fr: "Annuler" },
  ];

  it("écrit seulement les entrées valides, dans l'ordre des chunks", () => {
    const r = racine({
      web,
      api: [{ fr: "Accès refusé" }],
      tradWeb: {
        Annuler: "Cancelar",
        "Mission {0} : {1}": "Misión {1} ({0})",
        "Enregistrer le projet": "Enregistrer le projet",
      },
      tradApi: { "Accès refusé": "Acceso denegado" },
    });
    const rapport = A.assembler("es", { racine: r });
    expect(Object.keys(rapport.catalogues.web.exact)).toEqual(["Annuler"]);
    expect(rapport.catalogues.web.motifs).toEqual({ "Mission {0} : {1}": "Misión {1} ({0})" });
    expect(rapport.catalogues.api.exact).toEqual({ "Accès refusé": "Acceso denegado" });
    expect(rapport.categories["identique-phrase"]?.total).toBe(1);
    expect(rapport.erreurs).toBe(1);
    expect(rapport.succes).toBe(false);
  });

  it("applique les seuils de couverture", () => {
    const r = racine({
      web: [{ fr: "Annuler" }, { fr: "Supprimer" }],
      tradWeb: { Annuler: "Cancelar" },
    });
    const bas = A.assembler("es", { racine: r, seuilExact: 98, seuilMotifs: 100 });
    expect(bas.couvertures["webExact"]?.pourcentage).toBe(50);
    expect(bas.seuilsAtteints).toBe(false);
    const permissif = A.assembler("es", { racine: r, seuilExact: 50, seuilMotifs: 100 });
    expect(permissif.seuilsAtteints).toBe(true);
    expect(permissif.succes).toBe(true);
    expect(permissif.categories["manquante"]?.gravite).toBe("manque");
  });

  it("signale les clés orphelines (y compris d'un autre chunk)", () => {
    const r = racine({
      web: [{ fr: "Annuler" }],
      api: [{ fr: "Accès refusé" }],
      tradWeb: { Annuler: "Cancelar", inconnue: "x" },
      tradApi: { "Accès refusé": "Acceso denegado", Annuler: "Cancelar" },
    });
    const rapport = A.assembler("es", { racine: r });
    expect(rapport.categories["orpheline"]?.total).toBe(2);
    expect(rapport.erreurs).toBe(0);
  });

  it("intègre les compléments et contrôle leurs motifs", () => {
    const r = racine({
      web: [{ fr: "Annuler" }],
      tradWeb: { Annuler: "Cancelar" },
      complements: {
        exact: { "Fermer la fenêtre": "Cerrar la ventana" },
        motifs: { "Dossier {0}": "Carpeta {0}", "{0}": "{0}" },
      },
    });
    const rapport = A.assembler("es", { racine: r });
    expect(rapport.catalogues.web.exact["Fermer la fenêtre"]).toBe("Cerrar la ventana");
    expect(rapport.catalogues.web.motifs).toEqual({ "Dossier {0}": "Carpeta {0}" });
    expect(rapport.categories["motif-sans-litteral"]?.total).toBe(1);
  });

  it("signale une erreur de format sur un JSON illisible", () => {
    const r = racine({ web: [{ fr: "Annuler" }] });
    fs.mkdirSync(path.join(r, "apps/web/src/i18n/traductions/es"), { recursive: true });
    fs.writeFileSync(
      path.join(r, "apps/web/src/i18n/traductions/es/web-001.json"),
      "{ pas du json",
    );
    expect(A.assembler("es", { racine: r }).formats).toHaveLength(1);
  });
});

describe("principal (écriture)", () => {
  const web: Entree[] = [{ fr: "Annuler" }, { fr: "Mission {0}", motif: true }];
  const tradWeb = { Annuler: "Cancelar", "Mission {0}": "Misión {0}" };

  const lancer = (r: string, extra: string[] = []) => {
    const sorties: string[] = [];
    const code = A.principal(["es", "--racine", r, ...extra], (t) => sorties.push(t));
    return { code, texte: sorties.join("\n") };
  };

  it("écrit des catalogues déterministes et rappelle pnpm i18n:catalogues", () => {
    const r = racine({ web, tradWeb, api: [] });
    const { code, texte } = lancer(r);
    expect(code).toBe(0);
    expect(texte).toContain("pnpm i18n:catalogues");
    const fichier = path.join(r, "apps/web/src/i18n/catalogues/es.json");
    const premier = fs.readFileSync(fichier, "utf8");
    expect(JSON.parse(premier)).toEqual({
      exact: { Annuler: "Cancelar" },
      motifs: { "Mission {0}": "Misión {0}" },
    });
    expect(premier).toBe(JSON.stringify(JSON.parse(premier), null, 2) + "\n");
    lancer(r);
    expect(fs.readFileSync(fichier, "utf8")).toBe(premier);
    expect(fs.existsSync(path.join(r, "apps/api/src/i18n/catalogues/es.json"))).toBe(true);
  });

  it("n'écrit rien avec --sans-ecriture", () => {
    const r = racine({ web, tradWeb });
    lancer(r, ["--sans-ecriture"]);
    expect(fs.existsSync(path.join(r, "apps/web/src/i18n/catalogues/es.json"))).toBe(false);
  });

  it("retourne 1 quand les seuils ne sont pas atteints, et 2 pour une langue inconnue", () => {
    const r = racine({ web, tradWeb: { Annuler: "Cancelar" } });
    expect(lancer(r, ["--sans-ecriture"]).code).toBe(1);
    expect(A.principal(["fr"], () => undefined)).toBe(2);
  });

  it("produit un rapport JSON exploitable", () => {
    const r = racine({ web, tradWeb });
    const { texte } = lancer(r, ["--sans-ecriture", "--json"]);
    const rapport = JSON.parse(texte) as Rapport;
    expect(rapport.couvertures["webExact"]?.pourcentage).toBe(100);
  });

  it("bloque l'écriture sur une erreur de format", () => {
    const r = racine({ web });
    fs.mkdirSync(path.join(r, "apps/web/src/i18n/traductions/es"), { recursive: true });
    fs.writeFileSync(path.join(r, "apps/web/src/i18n/traductions/es/web-001.json"), "[");
    const { code, texte } = lancer(r);
    expect(code).toBe(1);
    expect(texte).toContain("BLOQUÉE");
    expect(fs.existsSync(path.join(r, "apps/web/src/i18n/catalogues/es.json"))).toBe(false);
  });
});
