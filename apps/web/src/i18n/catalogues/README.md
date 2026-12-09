# Catalogues de traduction (es, ar)

**ATTENTION : `es.json` et `ar.json` sont des catalogues de DÉMONSTRATION** (une vingtaine d'entrées
et trois motifs, textes réels de l'application). Les vrais catalogues, produits par le lot de
traduction, écraseront ces fichiers. Le format JSON n'admet pas de champ de marquage : ce README et
`scripts/i18n-construire-catalogues.cjs` portent la mention.

Format figé (ADR-015, `packages/shared/src/langue-catalogue.ts`) :
`{ "exact": { "<français>": "<traduction>" }, "motifs": { "<gabarit {0}>": "<traduction {0}>" } }`.

- `versions.json` est GÉNÉRÉ (`pnpm i18n:catalogues`) : empreinte courte du contenu, utilisée comme
  `?v=` de la balise script du catalogue (invalidation du cache navigateur). Ne pas l'éditer.
- `apps/web/public/i18n/<langue>.js` est généré aussi et commité (nécessaire au déploiement).
- Le serveur lit ces JSON via `lib/i18n/serveur.ts` ; le navigateur reçoit le même contenu par le
  script bloquant du layout racine.
