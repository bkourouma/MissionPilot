import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";
import * as React from "react";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { creerTraduire, type Catalogue, type Langue } from "@missionpilot/shared";
import { creerChargeurCatalogue } from "../../lib/i18n/chargeur-catalogue";
import { FournisseurLangue, useT } from "./FournisseurLangue";
import { T } from "./T";

// Vitest transpile les .tsx en JSX « classique » (tsconfig `jsx: preserve`) : le runtime attend `React`.
(globalThis as { React?: unknown }).React = React;

const require_ = createRequire(import.meta.url);
const racine = resolve(__dirname, "../../../../..");
const { construire } = require_(join(racine, "scripts", "i18n-construire-catalogues.cjs")) as {
  construire: (source: string, sortie: string) => Record<string, string>;
};
const dossierCatalogues = join(racine, "apps/web/src/i18n/catalogues");

const temporaires: string[] = [];
afterEach(() => {
  for (const d of temporaires.splice(0)) rmSync(d, { recursive: true, force: true });
  delete (globalThis as { __MP_CATALOGUE__?: unknown }).__MP_CATALOGUE__;
});

function Client() {
  const t = useT();
  return createElement("p", null, t("Bienvenue, Awa", "Welcome, Awa"));
}

function page(langue: Langue, catalogue?: Catalogue | null): string {
  return renderToString(
    createElement(
      FournisseurLangue,
      { langue, catalogue },
      createElement(T, { fr: "Enregistrer", en: "Save" }),
      createElement(
        "i",
        null,
        createElement(T, { fr: "Texte inconnu du catalogue", en: "Unknown" }),
      ),
      createElement(Client),
    ),
  );
}

describe("FournisseurLangue + T + useT avec le catalogue de démonstration", () => {
  const es = creerChargeurCatalogue(dossierCatalogues).catalogue("es");
  const ar = creerChargeurCatalogue(dossierCatalogues).catalogue("ar");

  it("le catalogue de démonstration est lisible", () => {
    expect(es).not.toBeNull();
    expect(ar).not.toBeNull();
  });
  it("es : texte traduit, motif, repli anglais (jamais le français)", () => {
    // Le motif « Bienvenue, {0} » n'est pas dans le catalogue es complet : il est ajouté pour ce test.
    const avecMotif: Catalogue = {
      exact: es?.exact ?? {},
      motifs: { ...es?.motifs, "Bienvenue, {0}": "Bienvenido, {0}" },
    };
    const html = page("es", avecMotif);
    expect(html).toContain("Guardar");
    expect(html).toContain("Bienvenido, Awa");
    expect(html).toContain("Unknown");
    expect(html).not.toContain("Texte inconnu");
  });
  it("ar : texte traduit, motif, repli anglais", () => {
    const html = page("ar", ar);
    expect(html).toContain("حفظ");
    expect(html).toContain("مرحبًا، Awa");
    expect(html).toContain("Unknown");
  });
  it("fr et en ignorent le catalogue", () => {
    expect(page("fr", es)).toContain("Enregistrer");
    expect(page("en", es)).toContain("Save");
  });
  it("sans catalogue, es rend l'anglais", () => {
    expect(page("es", null)).toContain("Save");
  });

  it("identique entre serveur (JSON) et client (global posé par public/i18n/es.js généré)", () => {
    const sortie = mkdtempSync(join(tmpdir(), "mp-pub-"));
    temporaires.push(sortie);
    const copie = mkdtempSync(join(tmpdir(), "mp-src-"));
    temporaires.push(copie);
    for (const l of ["es", "ar"]) {
      writeFileSync(join(copie, `${l}.json`), readFileSync(join(dossierCatalogues, `${l}.json`)));
    }
    construire(copie, sortie);
    for (const langue of ["es", "ar"] as const) {
      const serveur = page(langue, creerChargeurCatalogue(dossierCatalogues).catalogue(langue));
      // « Navigateur » : le script généré s'exécute dans un contexte vierge puis le global est repris.
      const sandbox: { globalThis?: unknown; __MP_CATALOGUE__?: unknown } = {};
      sandbox.globalThis = sandbox;
      runInNewContext(readFileSync(join(sortie, `${langue}.js`), "utf8"), sandbox);
      (globalThis as { __MP_CATALOGUE__?: unknown }).__MP_CATALOGUE__ = JSON.parse(
        JSON.stringify(sandbox.__MP_CATALOGUE__),
      );
      const client = page(langue);
      expect(client).toBe(serveur);
      expect(client).not.toContain("Save");
    }
  });
  it("creerTraduire du serveur et du fournisseur donnent les mêmes résultats", () => {
    const t = creerTraduire("es", es);
    expect(t("Annuler", "Cancel")).toBe("Cancelar");
    expect(t("Page 2 sur 5", "Page 2 of 5")).toBe("Página 2 de 5");
  });
});

describe("script de construction des catalogues", () => {
  function source(contenu: Record<string, unknown>): { source: string; sortie: string } {
    const s = mkdtempSync(join(tmpdir(), "mp-s-"));
    const o = mkdtempSync(join(tmpdir(), "mp-o-"));
    temporaires.push(s, o);
    for (const [l, c] of Object.entries(contenu))
      writeFileSync(join(s, `${l}.json`), JSON.stringify(c));
    return { source: s, sortie: o };
  }
  function evaluer(fichier: string): Record<string, Catalogue> {
    const sandbox: { globalThis?: unknown; __MP_CATALOGUE__?: Record<string, Catalogue> } = {};
    sandbox.globalThis = sandbox;
    runInNewContext(readFileSync(fichier, "utf8"), sandbox);
    return sandbox.__MP_CATALOGUE__ as Record<string, Catalogue>;
  }

  it("écrit un .js évaluable, versions.json et échappe < et U+2028", () => {
    const piege = "</script>" + String.fromCharCode(0x2028) + "x";
    const d = source({ es: { exact: { a: piege }, motifs: { "x {0}": "y {0}" } } });
    const versions = construire(d.source, d.sortie);
    const texte = readFileSync(join(d.sortie, "es.js"), "utf8");
    expect(texte).not.toContain("</script>");
    expect(texte).not.toContain(String.fromCharCode(0x2028));
    expect(texte).toMatch(/^globalThis\.__MP_CATALOGUE__\s*=\s*Object\.assign\(/);
    expect(evaluer(join(d.sortie, "es.js")).es).toEqual({
      exact: { a: piege },
      motifs: { "x {0}": "y {0}" },
    });
    expect(versions.es).toMatch(/^[0-9a-f]{8}$/);
    expect(JSON.parse(readFileSync(join(d.source, "versions.json"), "utf8"))).toEqual(versions);
  });
  it("l'empreinte change avec le contenu", () => {
    const a = source({ es: { exact: { a: "1" } } });
    const b = source({ es: { exact: { a: "2" } } });
    expect(construire(a.source, a.sortie).es).not.toBe(construire(b.source, b.sortie).es);
  });
  it("refuse un placeholder incohérent, sans rien écrire", () => {
    const d = source({ ar: { exact: {}, motifs: { "Page {0} sur {1}": "صفحة {0}" } } });
    expect(() => construire(d.source, d.sortie)).toThrow(/placeholders incohérents/);
    expect(() => readFileSync(join(d.sortie, "ar.js"))).toThrow();
  });
  it("refuse une forme invalide et un JSON invalide", () => {
    expect(() => {
      const d = source({ es: { exact: { a: 1 } } });
      construire(d.source, d.sortie);
    }).toThrow(/exact/);
    const d = source({});
    writeFileSync(join(d.source, "es.json"), "{ nope");
    expect(() => construire(d.source, d.sortie)).toThrow(/JSON invalide/);
  });
  it("les catalogues de démonstration du dépôt se construisent", () => {
    const o = mkdtempSync(join(tmpdir(), "mp-o-"));
    temporaires.push(o);
    const s = mkdtempSync(join(tmpdir(), "mp-s-"));
    temporaires.push(s);
    for (const l of ["es", "ar"]) {
      writeFileSync(join(s, `${l}.json`), readFileSync(join(dossierCatalogues, `${l}.json`)));
    }
    expect(Object.keys(construire(s, o)).sort()).toEqual(["ar", "es"]);
  });
});
