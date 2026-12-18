# Sources de traduction extraites (web)

Générées par `pnpm i18n:extraire` (`node scripts/i18n-extraire.cjs [--decouper [N]] [--racine d] [--sortie d]`).
Ne pas éditer à la main.

- `web.json` : `{ version, entrees: [{ fr, en, motif, fichiers }], total }`, une entrée par paire unique (fr, en).
  `motif: true` si le français contient des placeholders `{0}`, `{1}`… (numérotés dans l'ordre du français ;
  l'anglais est ré-indexé sur la même expression).
- `non-extractibles.json` : appels `t(` / `<T` à arguments dynamiques (`[{ fichier, ligne, source }]`).
- `accolades.json` : textes contenant une accolade littérale `{` ou `}` hors placeholder (collision avec le format).
- `chunks/web-NNN.json` (option `--decouper`) : `{ morceau, sur, entrees }`, groupés par premier fichier d'apparition.
- `extraire.test.ts` : test Vitest du script (placé ici car seul le vitest d'apps/web est lancé par `pnpm test`).

Couverts : `t(fr, en)` (identifiant exact `t`, 2 arguments), littéraux, gabarits, concaténations littérales,
`<T fr en />`. Non couverts : `t` renommé, `fr`/`en` en variables, `<T>` avec attributs étalés.
