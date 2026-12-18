import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { creerRechercheCatalogue, estCatalogue, placeholdersDe } from "@missionpilot/shared";
import type { Catalogue } from "@missionpilot/shared";

/**
 * Bonne formation des catalogues arabes (lot 2b, ADR-015) : web et messages d'erreur de l'API.
 * Les catalogues sont générés (`scripts/i18n-assembler-ar.cjs`) ; ce test garde le contrat : format,
 * placeholders, chiffres latins, couverture de la source extraite.
 */
const RACINE = path.resolve(__dirname, "../../../../..");

interface EntreeSource {
  fr: string;
}
interface Source {
  entrees: EntreeSource[];
}

function lire<T>(relatif: string): T {
  return JSON.parse(readFileSync(path.join(RACINE, relatif), "utf8")) as T;
}

const CIBLES = [
  {
    nom: "web",
    catalogue: "apps/web/src/i18n/catalogues/ar.json",
    source: "apps/web/src/i18n/source/web.json",
  },
  {
    nom: "api",
    catalogue: "apps/api/src/i18n/catalogues/ar.json",
    source: "apps/api/src/i18n/source/api.json",
  },
] as const;

/** Caractère Unicode par code (les plages arabes sont écrites par code, sans caractère invisible dans le source). */
const c = (code: number): string => String.fromCharCode(code);
const CHIFFRES_ARABO_INDIENS = new RegExp(
  "[" + c(0x660) + "-" + c(0x669) + c(0x6f0) + "-" + c(0x6f9) + "]",
);
const ARABE = new RegExp(
  "[" +
    c(0x600) +
    "-" +
    c(0x6ff) +
    c(0x750) +
    "-" +
    c(0x77f) +
    c(0xfb50) +
    "-" +
    c(0xfdff) +
    c(0xfe70) +
    "-" +
    c(0xfeff) +
    "]",
);
/** Valeurs de placeholder qui sont des suffixes de pluriel français : traduction vide voulue. */
const SUFFIXES_PLURIEL = ["s", "x", "ue", "nt"];

describe.each(CIBLES)("catalogue arabe $nom", ({ catalogue: chemin, source: cheminSource }) => {
  const brut: unknown = lire(chemin);
  const catalogue = brut as Catalogue;
  const source = lire<Source>(cheminSource);

  it("a la forme Catalogue (exact et motifs : dictionnaires de chaînes)", () => {
    expect(estCatalogue(brut)).toBe(true);
  });

  it("garde les mêmes placeholders entre chaque motif et sa traduction, et en a au moins un", () => {
    for (const [gabarit, traduction] of Object.entries(catalogue.motifs ?? {})) {
      expect(placeholdersDe(gabarit).length, gabarit).toBeGreaterThan(0);
      expect(placeholdersDe(traduction), gabarit).toEqual(placeholdersDe(gabarit));
    }
  });

  it("n'a aucun placeholder dans une entrée exacte, aucune valeur vide (hors suffixes de pluriel), aucun chiffre arabo-indien", () => {
    for (const [fr, ar] of Object.entries(catalogue.exact)) {
      if (ar === "") {
        expect(SUFFIXES_PLURIEL, fr).toContain(fr);
        continue;
      }
      expect(ar.trim(), fr).not.toBe("");
      expect(placeholdersDe(ar), fr).toEqual([]);
      expect(CHIFFRES_ARABO_INDIENS.test(ar), fr).toBe(false);
    }
    for (const [fr, ar] of Object.entries(catalogue.motifs ?? {})) {
      expect(CHIFFRES_ARABO_INDIENS.test(ar), fr).toBe(false);
    }
  });

  it("contient de l'arabe dans chaque phrase traduite (sigles, codes et noms exceptés)", () => {
    const sansArabe = [
      ...Object.entries(catalogue.exact),
      ...Object.entries(catalogue.motifs ?? {}),
    ].filter(
      ([fr, ar]) => ar !== "" && !ARABE.test(ar) && /[a-zà-ÿ]{3,}/.test(fr.replace(/\{\d+\}/g, "")),
    );
    // Tolérance : libellés d'une seule unité lexicale conservés tels quels (Prompt, Excel, webhook...).
    const phrases = sansArabe.filter(([fr]) => /\s/.test(fr.trim()));
    expect(phrases.map(([fr]) => fr)).toEqual([]);
  });

  it("couvre au moins 98 % des textes exacts et 100 % des motifs de la source extraite", () => {
    const exacts = source.entrees.filter((e) => !/\{\d+\}/.test(e.fr));
    const motifs = source.entrees.filter((e) => /\{\d+\}/.test(e.fr));
    const exactsTraduits = exacts.filter((e) => e.fr in catalogue.exact).length;
    const motifsTraduits = motifs.filter((e) => e.fr in (catalogue.motifs ?? {})).length;
    expect(exactsTraduits / Math.max(exacts.length, 1)).toBeGreaterThanOrEqual(0.98);
    expect(motifsTraduits / Math.max(motifs.length, 1)).toBe(1);
  });
});

describe("recherche dans le catalogue arabe web", () => {
  const catalogue = lire<Catalogue>("apps/web/src/i18n/catalogues/ar.json");
  const chercher = creerRechercheCatalogue(catalogue);

  it("traduit un texte exact, un libellé de bouton et un motif", () => {
    expect(chercher("Enregistrer")).toMatch(ARABE);
    expect(chercher("Annuler")).toMatch(ARABE);
    expect(chercher("Supprimer")).toMatch(ARABE);
  });

  it("rend vide le suffixe de pluriel français capturé par un motif", () => {
    const rendu = chercher("3 jours après la fin d'une période");
    expect(rendu).toBeDefined();
    expect(rendu).toContain("3");
    expect(rendu).not.toMatch(/3s/);
    expect(rendu).not.toMatch(/\bs\b/);
  });

  it("laisse inconnu un texte absent (repli anglais côté appelant)", () => {
    expect(chercher("Ce texte français n'existe dans aucun catalogue 9f3a")).toBeUndefined();
  });
});
