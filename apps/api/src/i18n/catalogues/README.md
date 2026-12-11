# Catalogues de l'API (es, ar)

Catalogues COMPLETS des messages d'erreur de l'API en espagnol et en arabe (ADR-015). Format `Catalogue`
(`@missionpilot/shared`) : `{ "exact": { "<français>": "<traduction>" }, "motifs": { "<gabarit {0}>": "<traduction {0}>" } }`.
Un motif peut capter une valeur vide quand son placeholder est collé à un caractère qui le précède ou
termine le gabarit (`compilerMotif`, `packages/shared/src/langue-catalogue.ts`).

- `es.json` : 1 410 entrées exactes et 194 motifs ; `ar.json` : 1 410 exactes et 194 motifs (mesure du
  2026-12-09).
- Ces fichiers sont GÉNÉRÉS par les assembleurs (`scripts/i18n-assembler.cjs`, `scripts/i18n-assembler-ar.cjs`)
  à partir de `../source/chunks/` et de `../traductions/<langue>/` : ne jamais les éditer à la main.
- Lecture : `chargeur-catalogue.ts`, par `fs` au premier besoin, cache des seuls succès. Un catalogue
  absent ou invalide donne le repli anglais, sans exception. Ordre de recherche d'un message (ADR-015,
  décision 10) : catalogue de la langue, puis table anglaise (`messages-en*.ts`), puis message français.
- Gardes : `chargeur-catalogue.test.ts`, `erreurs-langue.test.ts`, `langue.test.ts`.
- Les sources à traduire sont produites par `pnpm i18n:extraire-api` (`../source/`).

Ajout ou modification d'un message : `docs/workflows/RUNBOOK.md`, « Modifier ou ajouter un texte
(traductions) ». Terminologie : `docs/i18n/glossaire-es.md`, `docs/i18n/glossaire-ar.md`.
