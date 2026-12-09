# ADR-015 : Interface en quatre langues (fr, en, es, ar)

## Statut

accepté — 2026-12-09 (étend ADR-014 ; les règles de `t(fr, en)` d'ADR-014 restent en vigueur)

## Date

2026-12-09

## Contexte

- ADR-014 (2026-11-13) rend l'interface bilingue français / anglais. Chaque texte porte ses deux
  versions là où il est écrit, `t("…", "…")`. Le dépôt compte environ 14 000 appels de ce type
  (chiffre de la demande de lot, non recompté pour cet ADR).
- Le besoin s'étend à l'espagnol et à l'arabe. Réécrire 14 000 appels pour quatre langues, ou
  passer à un dictionnaire de clés, n'est pas réalisable dans un lot ; ADR-014 écarte d'ailleurs
  le dictionnaire central.
- L'arabe s'écrit de droite à gauche : le sens d'écriture doit être posé sur `<html>`. La mise en
  page (CSS RTL, police arabe) relève d'un lot ultérieur.
- Un catalogue complet d'espagnol ou d'arabe ne doit pas être sérialisé dans chaque réponse RSC.
  Le navigateur et le serveur doivent calculer les mêmes textes.
- Contraintes transverses (`AGENTS.md`, « Règles propres au projet ») : devises FCFA (XOF, XAF),
  EUR et USD inchangées ; localisation du PRD (« Localisation »). Le français reste la langue de
  référence et par défaut.

## Décision

1. **Quatre langues** : `LANGUES = ["fr", "en", "es", "ar"]`, type `Langue`, défaut `fr`
   (`packages/shared/src/langue.ts`). Autonymes pour le sélecteur (`LIBELLES_LANGUES` : Français,
   English, Español, العربية).
2. **Locales `Intl`** (`LOCALES_INTL`) : `fr-FR`, `en-GB`, `es-ES`, `ar-u-nu-latn`. L'arabe garde
   des chiffres latins (0 à 9) pour que montants et dates restent comparables et saisissables.
3. **Sens d'écriture** : `DIRECTIONS` et `directionDe(langue)` (`ar` vaut `rtl`, les autres `ltr`).
   Le layout racine pose `<html lang={langue} dir={directionDe(langue)}>`
   (`apps/web/src/app/layout.tsx`).
4. **Choix de la langue** : `resoudreLangue(choix, acceptLanguage)`. Le choix explicite prime :
   cookie `mp_langue` (`COOKIE_LANGUE`) côté navigateur, en-tête `x-mp-langue` (`ENTETE_LANGUE`)
   pour les appels serveur du web vers l'API. À défaut, le premier code reconnu de
   `Accept-Language` (régions comprises), puis le français. Le sélecteur FR / EN d'ADR-014 est devenu un
   menu à quatre entrées (autonymes de `LIBELLES_LANGUES`) ; le cookie et le rechargement restent
   ceux d'ADR-014.
5. **Signature inchangée** : `t(fr, en)` garde le type `Traduire` ; `useT()`, `obtenirT()` et
   `<T>` ne changent pas. `creerTraduire(langue, catalogue)` se comporte ainsi :
   - `fr` rend son argument français ; `en` rend l'anglais ;
   - `es` et `ar` cherchent le texte français dans le catalogue généré ; à défaut, ils rendent
     l'**anglais**, jamais le français.
6. **Catalogue es / ar** (`Catalogue`, `packages/shared/src/langue-catalogue.ts`) :
   - `exact` : texte français complet → traduction ;
   - `motifs` : gabarit français à placeholders `{0}`, `{1}`… (valeurs variables d'un
     `t(\`…${x}…\`, …)`). La traduction peut réordonner ou répéter les placeholders, mais doit
     porter les mêmes ; un contrôle les vérifie à la construction. Une valeur capturée est rendue
     telle quelle, ou traduite si elle figure dans `exact` (ex. « Mission ») ;
   - recherche : texte exact, puis motifs (index par préfixe littéral, le plus précis d'abord),
     puis motifs sans préfixe, puis repli anglais. Le résultat est mémoïsé par chaîne.
   - le catalogue est **généré** : extraction (`scripts/i18n-extraire.cjs`, sorties dans
     `apps/web/src/i18n/source/`, dont `chunks/web-NNN.json` d'environ 350 entrées pour découper
     le travail de traduction), traduction (lot de traduction à venir), construction
     (`scripts/i18n-construire-catalogues.cjs`, qui produit `apps/web/src/i18n/catalogues/{es,ar}.json`,
     `apps/web/public/i18n/{es,ar}.js` et `versions.json`). Un texte nouveau ne s'ajoute jamais
     à la main au catalogue.
   - les fichiers `es.json` et `ar.json` actuels sont des **catalogues de démonstration** (une
     vingtaine d'entrées) ; le lot de traduction les remplace.
7. **Chargement** :
   - **serveur** : `apps/web/src/lib/i18n/serveur.ts` et `chargeur-catalogue.ts` lisent les JSON par
     `fs`, valident la forme (`estCatalogue`) et mettent en cache les seuls succès. Un catalogue
     absent ou invalide donne l'anglais et ne lève jamais d'exception ;
   - **navigateur** : `public/i18n/<langue>.js` pose `globalThis.__MP_CATALOGUE__[langue]`. Une balise
     `<script>` synchrone (ni `async` ni `defer`), dans le `<head>` du layout racine, ne sert que pour
     `es` et `ar`, avec `?v=<empreinte>` pour invalider le cache. Elle s'exécute avant l'hydratation.
     `FournisseurLangue` lit ce global ; au rendu serveur, `publierCatalogueServeur` le pose aussi :
     serveur et client calculent `t` à partir du même contenu ;
   - le catalogue n'est **jamais passé en prop** d'un composant client (payload RSC).
8. **Règle du codemod « non français »** (`scripts/i18n-codemod-langue.cjs`) : une comparaison
   typée `langue === "en"` devient `langue !== "fr"` (et l'inverse). Elle ne vaut que pour une union
   de codes de langue contenant `en`. Règle : es et ar retombent sur l'anglais, donc toute condition
   qui choisit entre un texte anglais et un texte français s'écrit « non français ».
9. **Extracteurs** : `scripts/i18n-extraire.cjs` pour le web (appels `t(fr, en)` à deux arguments,
   `<T fr en />`). L'extracteur de l'API, `scripts/i18n-extraire-api.cjs`, lit les
   tables anglaises (exactes et motifs, dont les regex converties en gabarits `{0}`) et produit
   `apps/api/src/i18n/source/api.json` et ses morceaux ; les motifs non convertibles (groupes
   imbriqués ou non capturants) sont listés à part.
10. **Messages d'erreur de l'API** (`apps/api/src/i18n/langue.ts`, `traduireMessage`) : les messages
    restent écrits en français dans le code. Pour es et ar, la recherche est : catalogue propre à la
    langue, puis table anglaise (`messages-en.ts`, `messages-en-tables.ts`, `messages-en-motifs.ts`),
    puis message français. Les catalogues `apps/api/src/i18n/catalogues/{es,ar}.json` sont lus par fs (cache des succès,
    jamais d'exception : absent ou invalide revient à l'anglais) ; ceux du dépôt sont de démonstration.
11. **Saisie des nombres** : en espagnol, la virgule est la décimale ; en arabe, les chiffres
    arabo-indiens sont acceptés en saisie et convertis en chiffres latins. Règles dans `normaliserNombreSaisi`
    (`apps/web/src/lib/saisie.ts`) : en cas de doute (ex. `1.500` en es, groupes de milliers
    irréguliers en ar) la saisie est refusée plutôt que lue de travers.
12. **Hors périmètre de ce lot** : CSS du menu de langue et CSS RTL (marges, positions et flèches
    physiques), traités au lot 1 ; police arabe, écran de recette des quatre langues. Ils relèvent
    des lots suivants.

## Conséquences positives

- Un texte nouveau n'exige que ses versions française et anglaise. Le catalogue espagnol et arabe se
  régénère par script, sans bloquer le développeur.
- La forme du code ne change pas : `t(fr, en)` reste la règle, et ADR-014 tient pour fr et en.
- Le payload RSC ne grossit pas avec la taille du catalogue ; serveur et client rendent les mêmes
  textes.
- Le cache du navigateur est invalidé par l'empreinte `?v=` à chaque nouveau catalogue.

## Conséquences négatives

- Tant que le catalogue espagnol ou arabe est incomplet, les textes absents s'affichent en anglais.
  Les `es.json` et `ar.json` actuels étant de démonstration, seule une petite partie de l'interface
  est traduite.
- Les catalogues JSON et les `public/i18n/*.js` sont générés et versionnés. Modifier un texte
  français sans relancer extraction et construction laisse la traduction périmée, sans erreur.
  Un texte dont le français change perd sa traduction et retombe sur l'anglais.
- La balise bloquante charge le catalogue complet de la langue avant le premier rendu : son poids
  augmente avec le lot de traduction, à mesurer alors.
- Les messages de l'API ont deux sources à tenir ensemble (table anglaise et catalogues).
- Les dates et nombres des tables `Intl` indexées par langue (`kpi-graphiques`, `observatoire`,
  `semaine`, `temps-admin`) utilisent le formateur anglais pour es et ar, en cohérence avec le
  texte de repli ; à revoir quand le catalogue sera complet.
- Le middleware web (`apps/web/src/middleware.ts`) doit exclure `i18n/` de son matcher pour que
  `/i18n/<langue>.js` soit servi sans session ; sans cela le client ne charge pas le catalogue. Cette modification de
  `apps/web/src/middleware.ts` (matcher excluant `i18n/`, asset public) est faite et approuvée par
  l'utilisateur.
- La mise en page arabe (RTL) n'est pas traitée dans ce lot : marges, flèches et tableaux peuvent
  s'afficher mal. Les écrans doivent être vérifiés en RTL avant toute mise en service de `ar`.

## Alternatives écartées

- **Catalogue passé en prop depuis le layout serveur** : il serait sérialisé dans le payload RSC de
  chaque page, répété à chaque navigation.
- **`t` à quatre arguments, `t(fr, en, es, ar)`** : il faudrait réécrire les environ 14 000 appels et
  faire traduire chaque texte au moment de l'écriture du code, par son auteur.
- **Bibliothèque i18n à clés** : écartée par ADR-014 (clés à inventer, fichier commun modifié par
  tous les chantiers, français illisible dans le code).
- **Script de catalogue `async` ou `defer`** : le premier rendu hydraterait avant le catalogue, avec
  texte anglais au départ ou écart d'hydratation. D'où un script synchrone dans le `<head>`, et
  seulement pour es et ar.
- **Préfixe d'URL par langue** : exclu par ADR-014 en V1, et maintenu.

## Liens

- `packages/shared/src/langue.ts`, `packages/shared/src/langue-catalogue.ts`
- `apps/web/src/components/i18n/FournisseurLangue.tsx`, `apps/web/src/lib/i18n/serveur.ts`,
  `apps/web/src/lib/i18n/chargeur-catalogue.ts`, `apps/web/src/app/layout.tsx`
- `apps/web/src/i18n/catalogues/README.md`, `apps/web/src/i18n/source/README.md`
- `scripts/i18n-extraire.cjs`, `scripts/i18n-codemod-langue.cjs`, `scripts/i18n-construire-catalogues.cjs`
- `apps/api/src/i18n/langue.ts`, `apps/api/src/i18n/messages-en.ts`
- ADR-014 (étendu par le présent ADR), `AGENTS.md` (« Règles propres au projet », « Langue et monnaie »),
  `.claude/rules/review-checklist.md` (« Interface et textes affichés »)
- Commit ou PR d'implémentation : à compléter une fois connu.
