import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  estCatalogue,
  estLangueACatalogue,
  type Catalogue,
  type Langue,
} from "@missionpilot/shared";

/** Lecteur de catalogues : `Catalogue` de la langue, ou `null` (fr, en, absent, invalide). */
export interface ChargeurCatalogue {
  catalogue(langue: Langue): Catalogue | null;
  /** Empreinte courte du catalogue (versions.json), pour le `?v=` de la balise script ; `null` si inconnue. */
  version(langue: Langue): string | null;
}

/**
 * Chargeur pur et testable : lit `<dossier>/<langue>.json` (et `versions.json`), valide la forme avec
 * `estCatalogue`, ne lève jamais (le repli est l'anglais). Seuls les succès sont mis en cache : un
 * catalogue absent est relu à la requête suivante (cas du déploiement qui le dépose après coup).
 * Hors module : aucun état global, un chargeur par dossier.
 */
export function creerChargeurCatalogue(dossier: string): ChargeurCatalogue {
  const cache = new Map<Langue, Catalogue>();
  let versions: Record<string, unknown> | null = null;

  const lireJson = (fichier: string): unknown => {
    try {
      return JSON.parse(readFileSync(fichier, "utf8"));
    } catch {
      return undefined;
    }
  };

  return {
    catalogue(langue) {
      if (!estLangueACatalogue(langue)) return null;
      const connu = cache.get(langue);
      if (connu) return connu;
      const lu = lireJson(join(dossier, `${langue}.json`));
      if (!estCatalogue(lu)) return null;
      cache.set(langue, lu);
      return lu;
    },
    version(langue) {
      if (!estLangueACatalogue(langue)) return null;
      if (versions === null) {
        const lu = lireJson(join(dossier, "versions.json"));
        if (typeof lu !== "object" || lu === null || Array.isArray(lu)) return null;
        versions = lu as Record<string, unknown>;
      }
      const v = versions[langue];
      return typeof v === "string" && /^[0-9a-f]{4,40}$/.test(v) ? v : null;
    },
  };
}

const SOUS_DOSSIER = join("src", "i18n", "catalogues");

/**
 * Dossier des catalogues. `next dev|build|start` tournent avec `apps/web` pour répertoire courant
 * (pnpm --filter y lance le script) ; on accepte aussi la racine du monorepo. Premier dossier
 * existant, sinon le premier candidat (le chargeur renverra alors `null`, repli anglais).
 * `import.meta`/`__dirname` ne sont pas fiables dans le code empaqueté par Next : non utilisés.
 */
export function dossierCatalogues(cwd: string = process.cwd()): string {
  const candidats = [join(cwd, SOUS_DOSSIER), join(cwd, "apps", "web", SOUS_DOSSIER)];
  return candidats.find((c) => existsSync(c)) ?? (candidats[0] as string);
}
