import { cookies, headers } from "next/headers";
import {
  COOKIE_LANGUE,
  creerTraduire,
  resoudreLangue,
  type Catalogue,
  type Langue,
  type Traduire,
} from "@missionpilot/shared";
import {
  creerChargeurCatalogue,
  dossierCatalogues,
  type ChargeurCatalogue,
} from "./chargeur-catalogue";

export { creerChargeurCatalogue } from "./chargeur-catalogue";

/**
 * Langue de la requête, côté serveur (Server Components, layouts, `generateMetadata`) : cookie
 * du sélecteur, sinon `Accept-Language`, sinon français. À ne pas importer dans un composant
 * client (dépend de `next/headers`) : côté client, `useLangue` / `useT`.
 *
 * Publie aussi le catalogue de la langue (`publierCatalogueServeur`) : tout code serveur qui a obtenu
 * la langue peut appeler `creerTraduire(langue)` sans catalogue (bibliothèques de `lib/`) et
 * traduire en es / ar, même rendu avant le layout racine (`generateMetadata`, segments parallèles).
 */
export async function obtenirLangue(): Promise<Langue> {
  const choix = (await cookies()).get(COOKIE_LANGUE)?.value;
  const langue = resoudreLangue(choix, (await headers()).get("accept-language"));
  publierCatalogueServeur(langue);
  return langue;
}

// Un chargeur par processus, créé à la première utilisation (le dossier se résout au premier appel).
let chargeur: ChargeurCatalogue | null = null;
function chargeurCourant(): ChargeurCatalogue {
  return (chargeur ??= creerChargeurCatalogue(dossierCatalogues()));
}

/** Catalogue es/ar (JSON de `src/i18n/catalogues`), ou `null` pour fr/en/absent/invalide. Jamais d'exception. */
export function chargerCatalogue(langue: Langue): Catalogue | null {
  return chargeurCourant().catalogue(langue);
}

/** Empreinte du catalogue d'une langue (`?v=` du script), ou `null`. */
export function versionCatalogue(langue: Langue): string | null {
  return chargeurCourant().version(langue);
}

/** `t(fr, en)` dans la langue de la requête. */
export async function obtenirT(): Promise<Traduire> {
  const langue = await obtenirLangue();
  return creerTraduire(langue, chargerCatalogue(langue));
}

/**
 * Pose le catalogue de la langue dans `globalThis.__MP_CATALOGUE__` du processus serveur, avant le
 * rendu de `FournisseurLangue`. POURQUOI : ce composant est client, mais Next le rend aussi côté
 * serveur (SSR) ; il y lit le même global que le navigateur (posé là par `/i18n/<langue>.js`), donc
 * serveur et client calculent `t` à partir du même contenu, sans passer le catalogue en prop (qui
 * finirait dans le payload RSC de chaque page : des centaines de Ko répétés à chaque navigation).
 * Contenu immuable et propre à la langue : aucun état par requête, donc sans risque de fuite.
 */
export function publierCatalogueServeur(langue: Langue): void {
  const catalogue = chargerCatalogue(langue);
  if (!catalogue) return;
  const g = globalThis as { __MP_CATALOGUE__?: Record<string, Catalogue> };
  if (g.__MP_CATALOGUE__?.[langue] === catalogue) return; // déjà publié (appel à chaque requête)
  g.__MP_CATALOGUE__ = { ...g.__MP_CATALOGUE__, [langue]: catalogue };
}
