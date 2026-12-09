import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  creerRechercheCatalogue,
  estCatalogue,
  placeholdersDe,
  type Catalogue,
} from "@missionpilot/shared";

/**
 * Non-régression du catalogue espagnol (web et API) : forme, placeholders, scripts, espaces de bord
 * et couverture des chunks sources. Échoue tant que les vrais catalogues (et non la démonstration
 * d'une vingtaine d'entrées) ne sont pas produits par le lot de traduction.
 */
const SEUIL_EXACT = 98; // % minimal d'entrées exactes traduites (web et api séparément)
const SEUIL_MOTIFS = 100; // % minimal de motifs traduits

const RACINE = path.resolve(__dirname, "../../../../..");
const SCRIPTS_INTERDITS = new RegExp(
  "[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF\u3040-\u30FF\u4E00-\u9FFF\u0400-\u04FF]",
);

interface EntreeChunk {
  fr: string;
  motif: boolean;
}

function lire<T>(relatif: string): T {
  return JSON.parse(fs.readFileSync(path.join(RACINE, relatif), "utf8")) as T;
}

function chunks(dossier: string, prefixe: string): EntreeChunk[] {
  const base = path.join(RACINE, dossier);
  return fs
    .readdirSync(base)
    .filter((f) => new RegExp(`^${prefixe}-\\d+\\.json$`).test(f))
    .sort()
    .flatMap((f) => lire<{ entrees: EntreeChunk[] }>(path.join(dossier, f)).entrees);
}

const bord = (t: string) => [/^\s*/.exec(t)?.[0], /\s*$/.exec(t)?.[0]];
const pct = (n: number, total: number) => (total === 0 ? 100 : (n / total) * 100);

const domaines = [
  {
    nom: "web",
    catalogue: lire<unknown>("apps/web/src/i18n/catalogues/es.json"),
    entrees: chunks("apps/web/src/i18n/source/chunks", "web"),
  },
  {
    nom: "api",
    catalogue: lire<unknown>("apps/api/src/i18n/catalogues/es.json"),
    entrees: chunks("apps/api/src/i18n/source/chunks", "api"),
  },
];

for (const { nom, catalogue: brut, entrees } of domaines) {
  describe(`catalogue espagnol ${nom}`, () => {
    it("a la forme d'un catalogue", () => {
      expect(estCatalogue(brut)).toBe(true);
    });

    const cat = (estCatalogue(brut) ? brut : { exact: {} }) as Catalogue;
    const exact = Object.entries(cat.exact);
    const motifs = Object.entries(cat.motifs ?? {});

    it("garde les mêmes placeholders dans chaque motif", () => {
      const fautifs = motifs.filter(
        ([gabarit, trad]) => placeholdersDe(gabarit).join() !== placeholdersDe(trad).join(),
      );
      expect(fautifs.map(([g]) => g).slice(0, 20)).toEqual([]);
    });

    it("n'a aucune traduction vide ni dans un script interdit", () => {
      const fautifs = [...exact, ...motifs].filter(
        ([, trad]) => trad.trim() === "" || SCRIPTS_INTERDITS.test(trad),
      );
      expect(fautifs.map(([fr]) => fr).slice(0, 20)).toEqual([]);
    });

    it("n'a aucun placeholder dans une entrée exacte", () => {
      const fautifs = exact.filter(([, trad]) => placeholdersDe(trad).length > 0);
      expect(fautifs.map(([fr]) => fr).slice(0, 20)).toEqual([]);
    });

    it("conserve les espaces de début et de fin des entrées des chunks", () => {
      const fautifs: string[] = [];
      for (const e of entrees) {
        const trad = e.motif ? cat.motifs?.[e.fr] : cat.exact[e.fr];
        if (trad !== undefined && bord(trad).join("|") !== bord(e.fr).join("|")) fautifs.push(e.fr);
      }
      expect(fautifs.slice(0, 20)).toEqual([]);
    });

    it(`couvre au moins ${SEUIL_EXACT} % des entrées exactes`, () => {
      const attendues = entrees.filter((e) => !e.motif);
      const manquantes = attendues.filter((e) => !Object.hasOwn(cat.exact, e.fr));
      const couverture = pct(attendues.length - manquantes.length, attendues.length);
      expect(
        couverture,
        `${manquantes.length} / ${attendues.length} manquantes, ex. ${manquantes
          .slice(0, 3)
          .map((e) => e.fr)
          .join(" | ")}`,
      ).toBeGreaterThanOrEqual(SEUIL_EXACT);
    });

    it(`couvre ${SEUIL_MOTIFS} % des motifs`, () => {
      const attendus = entrees.filter((e) => e.motif);
      const manquants = attendus.filter((e) => !Object.hasOwn(cat.motifs ?? {}, e.fr));
      const couverture = pct(attendus.length - manquants.length, attendus.length);
      expect(
        couverture,
        `${manquants.length} / ${attendus.length} manquants, ex. ${manquants
          .slice(0, 3)
          .map((e) => e.fr)
          .join(" | ")}`,
      ).toBeGreaterThanOrEqual(SEUIL_MOTIFS);
    });

    it("résout chaque motif par la recherche et rend ses marqueurs", () => {
      const recherche = creerRechercheCatalogue(cat);
      const fautifs: string[] = [];
      for (const [gabarit, trad] of motifs) {
        const phs = placeholdersDe(gabarit);
        const marqueur = (i: string) => `§${i}§`;
        const texte = gabarit.replace(/\{(\d+)\}/g, (_t, i: string) => marqueur(i));
        const rendu = recherche(texte);
        const ok =
          rendu !== undefined &&
          phs.every((i) => rendu.includes(marqueur(i))) &&
          placeholdersDe(trad).length === phs.length;
        if (!ok) fautifs.push(gabarit);
      }
      expect(fautifs.slice(0, 20)).toEqual([]);
    });
  });
}
