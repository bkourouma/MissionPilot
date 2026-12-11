import type { FastifyRequest } from "fastify";
import {
  COOKIE_LANGUE,
  ENTETE_LANGUE,
  estLangueACatalogue,
  resoudreLangue,
  type Langue,
} from "@missionpilot/shared";
import { cataloguesApi, type CataloguesApi } from "./chargeur-catalogue.js";
import { MESSAGES_EN, MOTIFS_EN } from "./messages-en.js";

/**
 * Langue d'une requête : en-tête des appels serveur du web (`x-mp-langue`), puis cookie du
 * sélecteur (navigateur, même origine), puis `Accept-Language`, puis français.
 */
export function langueDeRequete(request: FastifyRequest): Langue {
  const entete = request.headers[ENTETE_LANGUE];
  const choix =
    (typeof entete === "string" ? entete : undefined) ?? request.cookies?.[COOKIE_LANGUE];
  return resoudreLangue(choix, request.headers["accept-language"]);
}

/**
 * Message d'erreur dans la langue demandée. Les messages sont écrits en français dans le code
 * (langue de référence). fr : tel quel. en : table exacte, puis motifs (messages à partie variable).
 * es et ar : catalogue de la langue (texte exact, puis motifs), sinon repli sur l'anglais, sinon le
 * français. `catalogues` est injectable pour les tests (défaut : fichiers `catalogues/<langue>.json`).
 */
export function traduireMessage(
  message: string,
  langue: Langue,
  catalogues: CataloguesApi = cataloguesApi,
): string {
  if (langue === "fr") return message;
  if (estLangueACatalogue(langue)) {
    const traduit = catalogues(langue)?.(message);
    if (traduit !== undefined) return traduit;
  }
  return traduireEnAnglais(message);
}

/** Anglais : table exacte puis motifs ; sans traduction connue, le message français est rendu tel quel. */
function traduireEnAnglais(message: string): string {
  const exact = MESSAGES_EN[message];
  if (exact !== undefined) return exact;
  for (const [motif, rendu] of MOTIFS_EN) {
    const m = motif.exec(message);
    if (m) return rendu(...m.slice(1).map((g) => traduireFragment(g ?? "")));
  }
  return message;
}

/** Fragment variable d'un motif (« Mission » de « Mission introuvable. ») : traduit s'il est connu. */
function traduireFragment(fragment: string): string {
  return MESSAGES_EN[fragment] ?? fragment;
}
