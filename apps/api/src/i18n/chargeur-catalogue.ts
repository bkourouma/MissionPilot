import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  creerRechercheCatalogue,
  estCatalogue,
  estLangueACatalogue,
  type Catalogue,
  type Langue,
  type LangueACatalogue,
  type RechercheCatalogue,
} from "@missionpilot/shared";

/** Source des recherches par langue : injectable dans `traduireMessage` (tests sans fichiers de production). */
export type CataloguesApi = (langue: LangueACatalogue) => RechercheCatalogue | null;

/** Lecteur de catalogues de l'API : `Catalogue` de la langue, ou `null` (fr, en, absent, invalide). */
export interface ChargeurCatalogue {
  catalogue(langue: Langue): Catalogue | null;
  /** Recherche prête à l'emploi (index des motifs construit une fois), ou `null`. */
  recherche: CataloguesApi;
}

/**
 * Chargeur pur et testable : lit `<dossier>/<langue>.json`, valide la forme avec `estCatalogue`,
 * ne lève jamais (le repli est l'anglais). Seuls les succès sont mis en cache : un catalogue absent
 * est relu à l'appel suivant (déploiement qui le dépose après coup). Même contrat que le chargeur web.
 */
export function creerChargeurCatalogue(dossier: string): ChargeurCatalogue {
  const catalogues = new Map<Langue, Catalogue>();
  const recherches = new Map<Langue, RechercheCatalogue>();

  const catalogue = (langue: Langue): Catalogue | null => {
    if (!estLangueACatalogue(langue)) return null;
    const connu = catalogues.get(langue);
    if (connu) return connu;
    let lu: unknown;
    try {
      lu = JSON.parse(readFileSync(join(dossier, `${langue}.json`), "utf8"));
    } catch {
      return null;
    }
    if (!estCatalogue(lu)) return null;
    catalogues.set(langue, lu);
    return lu;
  };

  const recherche: CataloguesApi = (langue) => {
    const connue = recherches.get(langue);
    if (connue) return connue;
    const c = catalogue(langue);
    if (!c) return null;
    try {
      const cree = creerRechercheCatalogue(c);
      recherches.set(langue, cree);
      return cree;
    } catch {
      // Motif de catalogue non compilable : traité comme un catalogue invalide (repli anglais).
      return null;
    }
  };

  return { catalogue, recherche };
}

/**
 * Dossier des catalogues de production : `src/i18n/catalogues`, à côté de ce module. L'API tourne
 * toujours depuis les sources (`tsx src/server.ts`, vitest) : `import.meta.url` pointe sur `src/`
 * et les JSON n'ont donc rien à copier.
 */
export function dossierCataloguesApi(): string {
  return fileURLToPath(new URL("./catalogues/", import.meta.url));
}

const chargeurProduction = creerChargeurCatalogue(dossierCataloguesApi());

/** Catalogues de production (es, ar), chargés à la demande et mis en cache. */
export const cataloguesApi: CataloguesApi = (langue) => chargeurProduction.recherche(langue);
