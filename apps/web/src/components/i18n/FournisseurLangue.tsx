"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import {
  COOKIE_LANGUE,
  creerTraduire,
  estCatalogue,
  LANGUE_PAR_DEFAUT,
  type Catalogue,
  type Langue,
  type Traduire,
} from "@missionpilot/shared";

declare global {
  // Posé par `/i18n/<langue>.js` (navigateur) ou par `publierCatalogueServeur` (rendu serveur).
  var __MP_CATALOGUE__: Partial<Record<Langue, unknown>> | undefined;
}

interface ContexteLangue {
  langue: Langue;
  t: Traduire;
}

const Contexte = createContext<ContexteLangue>({
  langue: LANGUE_PAR_DEFAUT,
  t: creerTraduire(LANGUE_PAR_DEFAUT),
});

/**
 * Monté au layout racine avec la langue lue côté serveur : rendu serveur et client identiques.
 *
 * Le catalogue (es, ar) n'est PAS passé en prop depuis le serveur : une prop de composant client
 * est sérialisée dans le payload RSC de chaque page (des centaines de Ko répétés). Il est lu dans
 * `globalThis.__MP_CATALOGUE__`, posé dans le navigateur par le script bloquant `/i18n/<langue>.js`
 * (balise du `<head>`, exécutée avant l'hydratation) et, au rendu serveur, par
 * `publierCatalogueServeur` : même contenu des deux côtés, donc pas d'écart d'hydratation.
 * La prop `catalogue` (tests) prime sur le global ; `null` force « sans catalogue ».
 */
export function FournisseurLangue({
  langue,
  catalogue,
  children,
}: {
  langue: Langue;
  catalogue?: Catalogue | null;
  children?: ReactNode;
}) {
  const valeur = useMemo(() => {
    const source = catalogue !== undefined ? catalogue : globalThis.__MP_CATALOGUE__?.[langue];
    return { langue, t: creerTraduire(langue, estCatalogue(source) ? source : null) };
  }, [langue, catalogue]);
  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

/** Langue de l'interface (composants clients). */
export function useLangue(): Langue {
  return useContext(Contexte).langue;
}

/** `t(fr, en)` dans la langue de l'interface (composants clients). */
export function useT(): Traduire {
  return useContext(Contexte).t;
}

const UN_AN_S = 365 * 24 * 60 * 60;

/**
 * Enregistre le choix (cookie lu par le web et relayé à l'API) puis recharge la page : serveur et
 * client repartent ensemble dans la nouvelle langue, sans état mêlé.
 */
export function changerLangue(langue: Langue): void {
  document.cookie = `${COOKIE_LANGUE}=${langue}; Path=/; Max-Age=${UN_AN_S}; SameSite=Lax`;
  window.location.reload();
}
