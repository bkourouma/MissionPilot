import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { creerTraduire, estCatalogue, type Catalogue } from "@missionpilot/shared";

/**
 * Pluriels « {0} jour{1} » sur les VRAIS catalogues es / ar : la valeur capturée (« », « s ») doit
 * se résoudre par un motif, jamais par l'anglais de repli.
 */
const REPLI = "FALLBACK";
const ARABE = /[؀-ۿ]/;

function charger(langue: "es" | "ar"): Catalogue {
  const brut: unknown = JSON.parse(fs.readFileSync(path.join(__dirname, `${langue}.json`), "utf8"));
  if (!estCatalogue(brut)) throw new Error(`catalogue ${langue} invalide`);
  return brut;
}

const NBSP = " ";

/** Textes tels que le code les produit (routage-cache.ts met une espace insécable avant « heure »). */
const PAIRES = [
  ["Depuis 1 jour", "Depuis 3 jours"],
  [`1${NBSP}heure`, `2${NBSP}heures`],
  ["1 élément", "5 éléments"],
  ["1 alerte", "3 alertes"],
  ["1 jour après la fin d'une période", "3 jours après la fin d'une période"],
] as const;
const CAS: string[] = [...PAIRES.flat(), "3 jours"];

const ATTENDU_ES: Record<string, string> = {
  "Depuis 1 jour": "Desde hace 1 día",
  "Depuis 3 jours": "Desde hace 3 días",
  [`1${NBSP}heure`]: "1 hora",
  [`2${NBSP}heures`]: "2 horas",
  "1 élément": "1 elemento",
  "5 éléments": "5 elementos",
  "1 alerte": "1 alerta",
  "3 alertes": "3 alertas",
  "1 jour après la fin d'une période": "1 día después del final de un período",
  "3 jours après la fin d'une période": "3 días después del final de un período",
  "3 jours": "3 días",
};

for (const langue of ["es", "ar"] as const) {
  describe(`pluriels ${langue}`, () => {
    const t = creerTraduire(langue, charger(langue));

    it.each(CAS)("%s : jamais l'anglais de repli ni un placeholder résiduel", (texte) => {
      const rendu = t(texte, REPLI);
      expect(rendu).not.toBe(REPLI);
      expect(rendu).not.toMatch(/\{\d+\}/);
    });

    if (langue === "es") {
      it.each(CAS)("%s : rendu espagnol correct", (texte) => {
        expect(t(texte, REPLI)).toBe(ATTENDU_ES[texte]);
      });
    } else {
      it.each(CAS)("%s : lettres arabes, chiffre conservé, sans « s » résiduel", (texte) => {
        const rendu = t(texte, REPLI);
        expect(rendu).toMatch(ARABE);
        expect(rendu).toContain(/\d+/.exec(texte)![0]);
        expect(rendu).not.toMatch(/\d\s*s(\s|$)/);
      });

      it("singulier et pluriel donnent un rendu propre (même mot, aucune lettre latine)", () => {
        for (const [un, plusieurs] of PAIRES) {
          for (const texte of [un, plusieurs]) {
            expect(t(texte, REPLI).replace(/[\d\s]/g, "")).not.toMatch(/[A-Za-z]/);
          }
        }
      });
    }
  });
}
