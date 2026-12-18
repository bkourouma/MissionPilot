# Catalogues de traduction (es, ar)

Catalogues COMPLETS de l'interface web en espagnol et en arabe (ADR-015). Le français est la clé :
un texte `t(fr, en)` non trouvé dans le catalogue de la langue s'affiche en anglais.

Format figé (`packages/shared/src/langue-catalogue.ts`) :
`{ "exact": { "<français>": "<traduction>" }, "motifs": { "<gabarit {0}>": "<traduction {0}>" } }`.

- `exact` : texte français complet → traduction.
- `motifs` : gabarit français à placeholders `{0}`, `{1}`… (valeurs variables d'un `t(\`…${x}…\`, …)`).
  La traduction porte les mêmes placeholders (ordre libre). Un placeholder collé à une lettre ou à un
  signe qui le précède (`jour{1}`) ou qui termine le gabarit peut capter la chaîne vide : c'est ce qui
  règle « 1 jour » au singulier (`compilerMotif`). Ailleurs il exige au moins un caractère.

## Fichiers

| Fichier                             | Rôle                                                         | Édition                  |
| ----------------------------------- | ------------------------------------------------------------ | ------------------------ |
| `es.json`, `ar.json`                | catalogues (environ 9 050 entrées exactes et 1 390 à 1 420 motifs chacun) | GÉNÉRÉS (assembleurs)    |
| `versions.json`                     | empreinte courte de chaque catalogue (`?v=` de la balise script) | GÉNÉRÉ (`pnpm i18n:catalogues`) |
| `apps/web/public/i18n/{es,ar}.js`   | même contenu, pour le navigateur                             | GÉNÉRÉS, commités        |

Tailles mesurées le 2026-12-09 : `es.json` 9 049 exactes et 1 390 motifs ; `ar.json` 9 057 exactes et
1 417 motifs (source extraite : 10 072 entrées dont 1 070 motifs). L'API a ses propres catalogues
(`apps/api/src/i18n/catalogues/`).

**Ne jamais éditer ces fichiers à la main**, ni `versions.json`, ni les `public/i18n/*.js` : ils sont
produits par les assembleurs puis par `pnpm i18n:catalogues`, et commités (le déploiement en a besoin).
Une modification manuelle est écrasée au prochain assemblage.

## Qui les lit

- Le serveur lit les JSON par `fs` (`apps/web/src/lib/i18n/serveur.ts`, `chargeur-catalogue.ts`).
- Le navigateur reçoit le même contenu par `public/i18n/<langue>.js`, chargé par une balise `<script>`
  synchrone du layout racine (`?v=<empreinte>` de `versions.json` pour invalider le cache). Le catalogue
  n'est jamais passé en prop d'un composant client.

## Tests qui les gardent

Dans ce dossier : `catalogue-es.test.ts` et `ar.test.ts` (forme, placeholders, scripts, chiffres latins,
couverture des morceaux sources `source/chunks/`, web et API), puis `fraicheur.test.ts` (chaque texte
de `source/web.json` a sa traduction ; échoue sinon, en listant les textes manquants) et
`pluriels.test.ts` (suffixes de pluriel). Un texte ajouté après l'extraction initiale n'entre pas
dans les morceaux : seul le test de fraîcheur le détecte.

## Ajouter ou modifier un texte

Un texte nouveau ne s'ajoute jamais à la main à un catalogue : voir
`docs/workflows/RUNBOOK.md`, « Modifier ou ajouter un texte (traductions) ». Terminologie :
`docs/i18n/glossaire-es.md` et `docs/i18n/glossaire-ar.md`. Sources extraites :
`../source/README.md`.
