import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { creerChargeurCatalogue } from "./chargeur-catalogue";

const dossiers: string[] = [];
function dossier(): string {
  const d = mkdtempSync(join(tmpdir(), "mp-cat-"));
  dossiers.push(d);
  return d;
}
afterEach(() => {
  for (const d of dossiers.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("creerChargeurCatalogue", () => {
  it("lit un catalogue valide d'une langue à catalogue", () => {
    const d = dossier();
    writeFileSync(join(d, "es.json"), JSON.stringify({ exact: { Annuler: "Cancelar" } }));
    expect(creerChargeurCatalogue(d).catalogue("es")).toEqual({ exact: { Annuler: "Cancelar" } });
  });
  it("renvoie null pour fr et en, même si un fichier existe", () => {
    const d = dossier();
    writeFileSync(join(d, "fr.json"), JSON.stringify({ exact: {} }));
    writeFileSync(join(d, "en.json"), JSON.stringify({ exact: {} }));
    const c = creerChargeurCatalogue(d);
    expect(c.catalogue("fr")).toBeNull();
    expect(c.catalogue("en")).toBeNull();
  });
  it("renvoie null pour un fichier ou un dossier absent", () => {
    expect(creerChargeurCatalogue(dossier()).catalogue("ar")).toBeNull();
    expect(creerChargeurCatalogue(join(dossier(), "inexistant")).catalogue("ar")).toBeNull();
  });
  it("renvoie null pour un JSON invalide ou une forme invalide, sans exception", () => {
    const d = dossier();
    writeFileSync(join(d, "es.json"), "{ pas du json");
    writeFileSync(join(d, "ar.json"), JSON.stringify({ exact: { a: 1 } }));
    const c = creerChargeurCatalogue(d);
    expect(c.catalogue("es")).toBeNull();
    expect(c.catalogue("ar")).toBeNull();
  });
  it("met en cache les succès (le fichier n'est plus relu)", () => {
    const d = dossier();
    const f = join(d, "es.json");
    writeFileSync(f, JSON.stringify({ exact: { a: "b" } }));
    const c = creerChargeurCatalogue(d);
    const premier = c.catalogue("es");
    writeFileSync(f, JSON.stringify({ exact: { a: "autre" } }));
    expect(c.catalogue("es")).toBe(premier);
  });
  it("relit un fichier d'abord absent", () => {
    const d = dossier();
    const c = creerChargeurCatalogue(d);
    expect(c.catalogue("es")).toBeNull();
    writeFileSync(join(d, "es.json"), JSON.stringify({ exact: {} }));
    expect(c.catalogue("es")).toEqual({ exact: {} });
  });
  it("lit les versions et refuse les valeurs douteuses", () => {
    const d = dossier();
    writeFileSync(join(d, "versions.json"), JSON.stringify({ es: "d4d6c0c4", ar: "<x>" }));
    const c = creerChargeurCatalogue(d);
    expect(c.version("es")).toBe("d4d6c0c4");
    expect(c.version("ar")).toBeNull();
    expect(c.version("fr")).toBeNull();
    expect(creerChargeurCatalogue(dossier()).version("es")).toBeNull();
  });
});
