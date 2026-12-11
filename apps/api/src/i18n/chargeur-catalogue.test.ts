import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { creerChargeurCatalogue, dossierCataloguesApi } from "./chargeur-catalogue.js";

const dossiers: string[] = [];
function dossierTemp(): string {
  const d = mkdtempSync(join(tmpdir(), "mp-cat-"));
  dossiers.push(d);
  return d;
}
afterEach(() => {
  for (const d of dossiers.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("chargeur de catalogues de l'API", () => {
  it("lit un catalogue valide, cherche en exact puis en motif", () => {
    const d = dossierTemp();
    writeFileSync(
      join(d, "es.json"),
      JSON.stringify({
        exact: { Oui: "Sí" },
        motifs: { "{0} introuvable.": "{0} no encontrado." },
      }),
    );
    const c = creerChargeurCatalogue(d);
    expect(c.catalogue("es")?.exact["Oui"]).toBe("Sí");
    expect(c.recherche("es")?.("Oui")).toBe("Sí");
    expect(c.recherche("es")?.("Facture introuvable.")).toBe("Facture no encontrado.");
  });

  it("catalogue absent, invalide, ou langue sans catalogue : null, sans exception", () => {
    const d = dossierTemp();
    writeFileSync(join(d, "ar.json"), "{pas du json");
    writeFileSync(join(d, "es.json"), JSON.stringify({ exact: { a: 1 } }));
    const c = creerChargeurCatalogue(d);
    expect(c.catalogue("ar")).toBeNull();
    expect(c.recherche("es")).toBeNull();
    expect(c.catalogue("fr")).toBeNull();
    expect(c.catalogue("en")).toBeNull();
    expect(creerChargeurCatalogue(join(d, "inexistant")).recherche("ar")).toBeNull();
  });

  it("n'enregistre que les succès : un catalogue déposé après coup est repris", () => {
    const d = dossierTemp();
    const c = creerChargeurCatalogue(d);
    expect(c.recherche("es")).toBeNull();
    writeFileSync(join(d, "es.json"), JSON.stringify({ exact: { Oui: "Sí" } }));
    expect(c.recherche("es")?.("Oui")).toBe("Sí");
  });

  it("les catalogues fournis (es complet, ar démonstration) sont valides", () => {
    const c = creerChargeurCatalogue(dossierCataloguesApi());
    for (const langue of ["es", "ar"] as const) {
      const cat = c.catalogue(langue);
      expect(cat).not.toBeNull();
      expect(Object.keys(cat?.exact ?? {}).length).toBeGreaterThanOrEqual(10);
      expect(Object.keys(cat?.motifs ?? {}).length).toBeGreaterThanOrEqual(2);
    }
  });
});
