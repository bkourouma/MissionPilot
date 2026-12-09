# ADR-015 : Interface en quatre langues (fr, en, es, ar)

## Statut

accepté — 2026-12-09 (étend ADR-014 ; les règles de `t(fr, en)` d'ADR-014 restent en vigueur). Mise à jour le
2026-12-09 : les catalogues es et ar sont COMPLETS (lots 2a et 2b) ; mise en page RTL traitée au lot 1.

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
  page (propriétés CSS logiques, police arabe, menu de langue) a été traitée au lot 1 (décision 12).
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
     l'**anglais**, jamais le français ;
   - sans catalogue passé en argument (appel `creerTraduire(langue)` d'une fonction de `lib/`),
     la recherche se fait, à chaque appel, dans le catalogue publié sur
     `globalThis.__MP_CATALOGUE__[langue]` (navigateur : script `/i18n/<langue>.js` ; serveur :
     `obtenirLangue()` le publie), puis en anglais ; `catalogue === null` force l'anglais ;
   - un choix entre deux valeurs structurées (tables de libellés, listes d'options) passe par
     `traduireValeurs(langue, fr, en)` : chaque chaîne de la valeur anglaise est traduite par
     `t(fr[k], en[k])`, les fonctions et valeurs non textuelles sont gardées. Ne jamais écrire
     `langue !== "fr" ? EN : FR` : la branche anglaise court-circuite le catalogue
     (codemod `scripts/i18n-codemod-ternaires.cjs`, 2026-12-09) ;
   - `flecheFin(langue)` rend la flèche d'une plage (« → », « ← » isolée par des marques RLM en arabe).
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
     le travail de traduction), traduction (assembleurs, ci-dessous), construction
     (`scripts/i18n-construire-catalogues.cjs`, qui produit `apps/web/src/i18n/catalogues/{es,ar}.json`,
     `apps/web/public/i18n/{es,ar}.js` et `versions.json`). Un texte nouveau ne s'ajoute jamais
     à la main au catalogue.
   - les fichiers `es.json` et `ar.json` sont **complets** (lots 2a et 2b) : environ 9 050 entrées
     exactes et 1 400 motifs chacun côté web, 1 410 exactes et 194 motifs côté API (mesure du
     2026-12-09). Ils sont produits par deux assembleurs distincts : `scripts/i18n-assembler.cjs`
     (es) et `scripts/i18n-assembler-ar.cjs` (ar), dont les formats de fichiers de traduction et les
     validations diffèrent (procédure : `docs/workflows/RUNBOOK.md`). Les tests
     `fraicheur.test.ts` et `pluriels.test.ts` (`apps/web/src/i18n/catalogues/`) les gardent.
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
9. **Extracteurs** : `scripts/i18n-extraire.cjs` pour le web et `packages/shared/src` (appels
   `t(fr, en)` à deux arguments, raccourcis `const tr = creerTraduire(l)`, `creerTraduire(l)(fr, en)`,
   `traduireValeurs(l, FR, EN)`, `<T fr en />`, objets portant `libelle`/`libelleEn` ou `fr`/`en`) ;
   les tables désignées par un identifiant sont résolues dans le fichier et à travers les imports
   relatifs et `@missionpilot/shared`, puis appariées clé à clé. Le codemod
   `scripts/i18n-codemod-aligner-langue.cjs` aligne l'appel de formatage de la branche française
   sur celui de la branche anglaise (même langue), pour qu'une paire reste extractible. L'extracteur de l'API, `scripts/i18n-extraire-api.cjs`, lit les
   tables anglaises (exactes et motifs, dont les regex converties en gabarits `{0}`) et produit
   `apps/api/src/i18n/source/api.json` et ses morceaux ; les motifs non convertibles (groupes
   imbriqués ou non capturants) sont listés à part.
10. **Messages d'erreur de l'API** (`apps/api/src/i18n/langue.ts`, `traduireMessage`) : les messages
    restent écrits en français dans le code. Pour es et ar, la recherche est : catalogue propre à la
    langue, puis table anglaise (`messages-en.ts`, `messages-en-tables.ts`, `messages-en-motifs.ts`),
    puis message français. Les catalogues `apps/api/src/i18n/catalogues/{es,ar}.json` sont lus par fs (cache des succès,
    jamais d'exception : absent ou invalide revient à l'anglais) ; ceux du dépôt sont complets.
11. **Saisie des nombres** : en espagnol, la virgule est la décimale ; en arabe, les chiffres
    arabo-indiens sont acceptés en saisie et convertis en chiffres latins. Règles dans `normaliserNombreSaisi`
    (`apps/web/src/lib/saisie.ts`) : en cas de doute (ex. `1.500` en es, groupes de milliers
    irréguliers en ar) la saisie est refusée plutôt que lue de travers.
12. **Mise en page RTL (lot 1)** : les feuilles de style et styles en ligne du web emploient des
    propriétés logiques (`margin-inline-start`…), gardées par `apps/web/src/styles/rtl-css.test.ts`
    (exceptions listées avec leur raison) ; `tokens.css` inverse `--mp-sens` sous `[dir="rtl"]` et pose
    une police arabe (Noto Sans Arabic Variable) sous `html[lang="ar"]` ; le menu de langue
    (`SelecteurLangue.tsx`) donne à chaque entrée son `lang` et son `dir`. Écran de recette des quatre
    langues : pas traité ici.
13. **Suffixes de pluriel** : un placeholder de suffixe (`{0} jour{1}`, `{1}` valant `s` ou vide) peut
    capter la chaîne vide quand il est collé à un caractère littéral non blanc qui le précède
    (`jour{1}`) ou qu'il termine le gabarit (`compilerMotif`, `packages/shared/src/langue-catalogue.ts`) :
    « 1 jour » se règle au singulier. Ailleurs un placeholder exige au moins un caractère, pour que
    `Mission {0} introuvable` ne reconnaisse pas « Mission  introuvable ». Limites : un pluriel écrit
    entre parenthèses (`{0} an(s)`) n'est pas résolu par ce mécanisme, et en arabe le suffixe français
    (`s`, `x`, `ue`, `nt`) est rendu vide par le catalogue : le nom reste au singulier générique
    (« 3 يوم »), sans dual ni pluriel brisé ; les gabarits arabes sont reformulés (« المهام: {0} »).

## Conséquences positives

- Un texte nouveau n'exige que ses versions française et anglaise. Le catalogue espagnol et arabe se
  régénère par script, sans bloquer le développeur.
- La forme du code ne change pas : `t(fr, en)` reste la règle, et ADR-014 tient pour fr et en.
- Le payload RSC ne grossit pas avec la taille du catalogue ; serveur et client rendent les mêmes
  textes.
- Le cache du navigateur est invalidé par l'empreinte `?v=` à chaque nouveau catalogue.

## Conséquences négatives

- Un texte absent du catalogue (texte nouveau non traduit, ou dont le français a changé) s'affiche en
  anglais en es et en ar.
- Les catalogues JSON et les `public/i18n/*.js` sont générés et versionnés. Modifier un texte
  français sans relancer extraction et construction laisse la traduction périmée, sans erreur.
  Un texte dont le français change perd sa traduction et retombe sur l'anglais.
- La balise bloquante charge le catalogue complet de la langue avant le premier rendu.
- Les messages de l'API ont deux sources à tenir ensemble (table anglaise et catalogues).
- Les dates et nombres des tables `Intl` indexées par langue (`kpi-graphiques`, `observatoire`,
  `semaine`, `temps-admin`) utilisent le formateur anglais pour es et ar, en cohérence avec le
  texte de repli ; à revoir maintenant que les catalogues sont complets.
- Le middleware web (`apps/web/src/middleware.ts`) doit exclure `i18n/` de son matcher pour que
  `/i18n/<langue>.js` soit servi sans session ; sans cela le client ne charge pas le catalogue. Cette modification de
  `apps/web/src/middleware.ts` (matcher excluant `i18n/`, asset public) est faite et approuvée par
  l'utilisateur.
- La mise en page RTL est traitée par propriétés logiques (décision 12), mais seul le CSS est gardé
  par un test : les écrans doivent encore être vérifiés visuellement en arabe avant toute mise en
  service de `ar` (voir « Limites connues »).
- **Poids du catalogue (mesuré le 2026-12-09, `next start` en production)** : `public/i18n/es.js` pèse
  886 Ko (203 Ko en brotli niveau par défaut), `ar.js` 1 036 Ko (213 Ko en brotli) ; servis en gzip par Next
  (`Accept-Encoding: gzip`), ils sortent à **269 Ko** (es) et **294 Ko** (ar), sous le seuil de 300 Ko par
  langue (marge faible pour l'arabe : un catalogue qui grossit de 2 % le dépasse). Next ne sert pas le brotli :
  un proxy frontal (nginx, Caddy) peut le faire. Le script est bloquant par construction (Décision 7) : il
  retarde le premier rendu du temps de son téléchargement, une seule fois ensuite grâce au cache.
  Réductions faites : fichiers générés **minifiés** (une ligne, sans indentation : environ 10 % de
  moins, 4 % en gzip). Réductions écartées : supprimer les entrées dont la traduction égale le français ou
  l'anglais (40 en es, 3 en ar : gain négligeable, et `exact` sert aussi à traduire les valeurs capturées
  des motifs ; les tests de couverture exigent la clé) ; clés courtes (le français est la clé, contrat figé).
  Pistes si le seuil est dépassé : découper le catalogue par zone de l'application et le charger à la demande
  (rupture avec la Décision 7), ou servir le brotli.
- **Cache** : `/i18n/<langue>.js?v=<empreinte>` est servi `public, max-age=31536000, immutable`
  (`apps/web/next.config.mjs`) ; sans `?v`, `public, max-age=0, must-revalidate`. L'empreinte (`versions.json`)
  change avec le contenu : après un déploiement la page référence une nouvelle URL, aucun catalogue périmé n'est
  resservi. Le service worker (`public/sw.js`) ne met en cache que `/_next/static/*`, le manifeste et les icônes :
  `/i18n/*` passe sans cache applicatif.

## Terminologie

Les décisions de glossaire sont dans `docs/i18n/glossaire-es.md` et `docs/i18n/glossaire-ar.md` (un seul
équivalent par terme ; ils priment sur l'intuition du traducteur). En résumé :

- **Registre** : espagnol neutre et professionnel, infinitif pour les boutons, impératif formel « usted »
  pour les consignes, forme impersonnelle pour les erreurs ; jamais « tú » ni « vosotros ». Arabe standard
  moderne simplifié : masdar pour les boutons, impératif masculin neutre pour les consignes, tournure
  impersonnelle ou passive pour les erreurs, aucun dialectalisme.
- **Genre et pluriel** : l'espagnol garde les marques « (s) » et « (e) » du français collées au mot
  (`{0} día(s)`) ; l'arabe reformule les pluriels à placeholder (« nom pluriel : {0} »), sans accorder le nom
  sur le nombre (décision 13).
- **Termes de cabinet et de finance** : cabinet = « despacho » (es) ; mission = « misión » ; associé = « socio » ;
  débours = « gastos » ; avoir = « nota de crédito » ; redressement = « recuperación » ; notation =
  « calificación ». En arabe, le lexique métier (sections 2 et 7 du glossaire) fixe par exemple état financier =
  « القائمة المالية » et encours = « الأعمال قيد التنفيذ ».
- **Sigles** : KPI, OKR, SWOT, PESTEL, ROI, API, PDF, OHADA, SYSCOHADA et les noms de produit restent latins en
  es ; TRI devient TIR, EBE devient EBITDA, TVA devient IVA. En arabe, KPI, API, PDF, CSV et les codes de devise
  restent latins ; IA, CV, HT, TTC, RH, PME, TVA et RGPD se traduisent (sauf exception de libellé court).
- **Chiffres, devises, guillemets** : chiffres latins 0 à 9 en arabe, jamais arabo-indiens ; FCFA, XOF, XAF, EUR, USD
  inchangés ; guillemets « » conservés ; virgule « ، », point-virgule « ؛ » et point d'interrogation « ؟ » arabes en
  prose.
- **Direction** : aucune marque de direction (LRM, RLM, isolats) dans les traductions ; le rendu est confié à
  `dir="rtl"`. Une flèche directionnelle est retournée en arabe (« ← » devient « → »).
- **Points à faire relire** : le glossaire espagnol liste des choix à valider par des locuteurs natifs
  (§ 19 : « despacho », « misión », « recuperación », « gastos »…).

## Limites connues

- **Valeurs capturées non traduites** : la valeur d'un placeholder est rendue telle quelle, sauf si elle figure
  dans `exact`. Restent donc en français : les dates formatées par `formaterDate` (« 12 janv. 2027 »), les
  libellés issus de tables françaises, les noms de colonnes ou de codes affichés.
- **Repli anglais** : environ 11 appels côté web et environ 8 côté API tombent encore sur le repli anglais
  (chiffres mesurés à part par le chef de lot ; ordre de grandeur seulement).
- **Flèches** : des textes contiennent « → » ; le catalogue arabe en donne le miroir « ← » selon les cas. À
  vérifier visuellement.
- **Fragments concaténés en RTL** : un texte coupé en plusieurs `t()`, ou assemblé avec des variables, peut
  s'afficher dans le désordre en arabe.
- **`{0} an(s)`** : le pluriel entre parenthèses n'est pas résolu par le suffixe ; l'espagnol garde « año(s) »,
  l'arabe reformule (« السنوات: {0} »).
- **Pluriel arabe** : le suffixe français « s » est neutralisé (rendu vide) ; « 3 يوم », sans dual ni pluriel brisé.
- **Relecture** : les termes de finance et de gestion de cabinet, en es comme en ar, restent à faire relire par
  des locuteurs natifs.
- **API et espagnol** : à la lecture de `scripts/i18n-assembler.cjs`, seuls les morceaux `api-NNN.json` alimentent
  le catalogue API es (le fichier de compléments ne vaut que pour le web) ; un message d'API ajouté après
  l'extraction initiale n'a pas de fichier d'accueil prévu en es (en ar : `extra-*.json`). Non éprouvé.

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
- `scripts/i18n-extraire.cjs`, `scripts/i18n-extraire-api.cjs`, `scripts/i18n-codemod-langue.cjs`,
  `scripts/i18n-construire-catalogues.cjs`, `scripts/i18n-assembler.cjs` (es), `scripts/i18n-assembler-ar.cjs` (ar)
- `docs/i18n/glossaire-es.md`, `docs/i18n/glossaire-ar.md`, `docs/workflows/RUNBOOK.md` (« Modifier ou ajouter un
  texte (traductions) »)
- `apps/web/src/i18n/catalogues/fraicheur.test.ts`, `pluriels.test.ts`, `catalogue-es.test.ts`, `ar.test.ts`,
  `apps/web/src/styles/rtl-css.test.ts`
- `apps/api/src/i18n/langue.ts`, `apps/api/src/i18n/messages-en.ts`
- ADR-014 (étendu par le présent ADR), `AGENTS.md` (« Règles propres au projet », « Langue et monnaie »),
  `.claude/rules/review-checklist.md` (« Interface et textes affichés »)
- Commit ou PR d'implémentation : à compléter une fois connu.
