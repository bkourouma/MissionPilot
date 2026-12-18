# Glossaire de traduction français -> espagnol (es-ES neutre) — MissionPilot

Un seul glossaire pour tous les traducteurs. Le français fait foi ; l'anglais
déjà traduit lève les ambiguïtés. Espagnol neutre, registre professionnel,
compris en Espagne, en Amérique latine et en Afrique francophone hispanophone.
**Un seul équivalent par terme** : ne pas varier, ne pas inventer de synonyme.
Une entrée non listée se traduit par analogie avec les entrées voisines.

## 1. Règles de style

### Registre et formes verbales

| Cas | Règle | Exemple |
| --- | --- | --- |
| Boutons, actions, entrées de menu | Infinitif | Enregistrer -> Guardar ; Supprimer -> Eliminar |
| Phrase qui s'adresse à l'utilisateur | Impératif formel « usted » | Choisissez une mission. -> Seleccione una misión. ; Saisissez un montant. -> Introduzca un importe. |
| Message d'état ou d'erreur | Forme impersonnelle (« se ») ou participe, sans sujet | Le KPI n'a pas pu être chargé. -> No se pudo cargar el KPI. |
| Pronoms | Jamais « tú » ni « vosotros » ; « su » / « usted » seulement si le français a « votre / vous » | Votre mot de passe -> Su contraseña |
| Liste vide | « No hay + pluriel » (phrase) ; « Sin + nom » (libellé court) | Aucun appel d'offres -> No hay licitaciones ; Sans verdict -> Sin veredicto |
| Titre de page ou de section | Groupe nominal, pas de verbe conjugué | Historique des niveaux -> Historial de niveles |

### Majuscules, ponctuation, typographie

- Majuscule seulement à la première lettre de la phrase ou du libellé et aux noms propres. Pas de Title Case : « Plan estratégico », jamais « Plan Estratégico ». Jours de la semaine, mois, langues, nationalités en minuscules (« lunes », « enero », « francés »).
- Signes d'ouverture obligatoires : « ¿Eliminar este elemento? », « ¡Listo! ».
- Guillemets « » conservés quand le français les emploie ; guillemets droits conservés tels quels.
- Deux-points sans espace avant : « Importe: {0} ». Un source qui se termine par « : » (espace puis deux-points) donne « : » sans l'espace avant, en gardant l'espace final éventuel du source.
- Ellipse « … » (un seul caractère) conservée : « Guardando… ».
- Espaces insécables du français (avant « ; ! ? : ») supprimées. Le « % » garde l'espace du source : « 12 % » reste « 12 % ».
- Nombres, dates, unités, symboles inchangés : le formatage est géré par le code. Ne jamais convertir « 1 500 » en « 1.500 ».
- Espace de début ou de fin dans le source : même espace dans la traduction (les fragments sont concaténés par le code).
- Même ponctuation finale que le source (point, pas de point, deux-points).

### Placeholders, balises, éléments invariables

- `{0}` `{1}`… conservés **à l'identique**, réordonnables, jamais traduits, supprimés ni dupliqués. Un `{n}` collé à un mot (`minute{1}`, `{0}l'échéance`) est un fragment de code : le garder collé, à la même place logique.
- Balises (`<b>`, `<strong>`, `<br>`), entités HTML, codes (`DIRECTEUR_REQUIS`), identifiants techniques (`revue_contradictoire`, `contexte.{0}`), noms de champs, formats (ZIP, JSON, PDF, DOCX, PPTX, CSV) : inchangés.
- Noms de produit et de marque : MissionPilot, CabinetPilot, OpenRouter, Mobile Money, WhatsApp, SMS, Meet, Zoom, Teams : inchangés.
- Sigles conservés : KPI, OKR, SWOT, PESTEL, ROI, VAN, API, CV, PDF, OHADA, SYSCOHADA, RCCM, NCC, NINEA, IFU, ONUDI (nom français conservé). Sigles qui changent : TRI -> TIR, EBE -> EBITDA, TVA -> IVA (voir §6).
- Devises : FCFA, XOF, XAF, EUR, USD inchangés ; ne pas écrire « euros » ou « dólares » en toutes lettres quand le source porte le code.

### Longueur

- Boutons, onglets, en-têtes de tableau, libellés de champ : aussi courts que le français (idéalement 20 caractères ou moins). Utiliser le terme du glossaire, jamais une périphrase.
- Messages et textes d'aide : traduction fidèle, sans ajout ni omission.

### Genre et nombre : formes « (s) » et « (e) »

| Source | Règle | Exemple |
| --- | --- | --- |
| `jour(s)`, `{0} jour(s)` | Garder la marque entre parenthèses, collée au mot | `{0} día(s)`, `{0} semana(s)` |
| `élément(s)`, `document(s)` | Même règle : singulier + `(s)` | `elemento(s)`, `documento(s)` |
| Mot au pluriel irrégulier (`mois`, `an`) | Écrire la forme `(es)` ou `(s)` correcte | `{0} mes(es)`, `{0} año(s)`, `{0} día(s) laborable(s)` |
| Accord « (e) » d'un participe | Accorder avec le nom espagnol ; « (a) » seulement si le genre est inconnu | `enregistré(e)` sur « facture » -> `guardada` ; sur un nom inconnu -> `guardado(a)` |
| `{0} minute{1}` (suffixe pluriel fourni par le code) | Reprendre `{0} minuto{1}` : le « s » du code convient aux noms terminés par une voyelle ; sinon utiliser `(es)` et le signaler | `Caduca en {0} minuto{1}.` |
| Compteur `{0}` de genre inconnu | Formulation compatible singulier et pluriel | `{0} supprimée(s)` -> `{0} eliminado(s)` |

Article des noms invariables : la due diligence, el KPI, la IA, el gasto.

## 2. Décisions de terminologie structurantes (à respecter partout)

| Concept | Choix | Pourquoi |
| --- | --- | --- |
| cabinet (de conseil) | **despacho** | « firma » est déjà « signature » dans un logiciel qui signe des lettres de mission ; « despacho » (despacho profesional) est compris en Espagne et en Amérique latine ; reprend `es.json` |
| mission | **misión** | cohérent avec `es.json` ; « proyecto » réservé à project ; « encargo » seulement dans « carta de encargo » |
| associé | **socio** | usage universel |
| directeur / chef de mission | **director de misión** / **jefe de misión** | hiérarchie lisible ; « gerente » évité |
| livrable | **entregable** | usage courant dans les deux zones |
| feuille de temps | **hoja de tiempos** | la saisie se fait en jours, pas en heures |
| appel d'offres | **licitación** | terme juridique commun aux deux zones |
| portail client | **portal del cliente** | littéral, sans ambiguïté |
| due diligence | **due diligence** (féminin, invariable) | anglicisme standard du conseil et de la finance |
| redressement (d'entreprise) | **recuperación** | « turnaround » ; « reestructuración » réservé à « restructuration » |
| débours | **gastos** | couvre notes de frais et frais refacturés |
| avoir | **nota de crédito** | compris partout |
| notation | **calificación** | « rating » ; « nota » réservé à note (mémo, note) |
| brique | **bloque** | « building block » de l'anglais |
| validé / approuvé | **validado** / **aprobado** | l'anglais disait « Approved » pour les deux : en espagnol « validar » = valider, « aprobar » = approuver |

## 3. Organisation, rôles et personnes

Rôles de `packages/shared/src/roles.ts`. Libellés au masculin générique ; le
féminin éventuel est géré hors glossaire.

| Français | Espagnol | Notes (à éviter / contexte) |
| --- | --- | --- |
| cabinet | despacho | Éviter « firma », « bufete », « gabinete ». Pluriel : despachos. « inter-cabinets » -> entre despachos |
| organisation | organización | |
| plateforme | plataforma | « Console plateforme » -> Consola de la plataforma |
| super administrateur | superadministrador | |
| utilisateur | usuario | |
| personne | persona | |
| membre | miembro | |
| équipe | equipo | « équipe type » -> equipo tipo |
| collaborateur | colaborador | Membre du personnel du despacho. Jamais pour « contributeur » |
| Associé | Socio | Rôle `associe`. Éviter « asociado » |
| Directeur de mission | Director de misión | Rôle `directeur_mission`. Dans une phrase : « el director de la misión » |
| Chef de mission | Jefe de misión | Rôle `chef_mission` |
| Consultant | Consultor | Rôle `consultant` |
| Responsable des ressources | Responsable de recursos | Rôle `ressources` |
| Gestionnaire administratif et financier | Gestor administrativo y financiero | Rôle `gestionnaire` |
| Expert métier | Experto en la materia | Rôle `expert_metier`. Éviter « experto sectorial » (secteur est un autre concept) |
| Expert externe | Experto externo | Rôle `expert_externe` |
| Dirigeant client | Directivo del cliente | Rôle `client_dirigeant`. Éviter « dirigente » |
| Contributeur client | Participante del cliente | Rôle `client_contributeur`. Jamais « contribuyente » (contribuable) ni « colaborador » |
| Investisseur | Inversor | Rôle `client_investisseur` ; « portail investisseur » -> portal del inversor |
| dirigeant | directivo | Hors rôle : « Synthèse du dirigeant » -> Resumen del directivo |
| client | cliente | |
| prospect | cliente potencial | |
| partenaire | socio estratégico | « socio » seul = associé : toujours préciser |
| sous-traitant | subcontratista | |
| fournisseur | proveedor | |
| contact | contacto | « contact principal » -> contacto principal |
| destinataire | destinatario | |
| auteur | autor | |
| propriétaire | propietario | |
| responsable | responsable | Invariable |
| rôle | rol | |
| droits (d'accès) | permisos | « Modifier vos droits » -> modificar sus permisos |
| grade | categoría | Niveau hiérarchique d'un collaborateur |
| compétence | competencia | « référentiel de compétences » -> marco de competencias |
| référentiel | marco de referencia | EN « framework » ; « Le référentiel est vide » -> El marco de referencia está vacío |

## 4. Mission, dossier et livrables

| Français | Espagnol | Notes (à éviter / contexte) |
| --- | --- | --- |
| mission | misión | Pluriel : misiones. Éviter « proyecto », « encargo » |
| type de mission | tipo de misión | |
| catalogue | catálogo | |
| fiche | ficha | « fiche mission » -> ficha de la misión ; si EN = « Profile » -> perfil |
| proposition | propuesta | Proposition commerciale |
| opportunité | oportunidad | |
| pipeline | pipeline | Anglicisme conservé ; « pipeline pondéré » -> pipeline ponderado |
| carnet de commandes | cartera de pedidos | |
| lettre de mission | carta de encargo | Seul emploi de « encargo ». Éviter « carta de misión » |
| signer | firmar | |
| signature | firma | « signature électronique » -> firma electrónica |
| demande de signature | solicitud de firma | |
| demande | solicitud | « Demande IA » -> Solicitud de IA |
| phase | fase | |
| lot | paquete de trabajo | EN « work package ». Éviter « lote » |
| tâche | tarea | |
| jalon | hito | |
| livrable | entregable | |
| étape | etapa | Étape d'un pipeline. Étape d'un assistant (EN « Step ») -> paso |
| activité interne | actividad interna | |
| mise en œuvre | implementación | « Passer en mise en œuvre » -> Pasar a implementación |
| suivi | seguimiento | |
| avancement | avance | « taux d'avancement » -> porcentaje de avance |
| reste à faire | pendiente | Libellé court ; en phrase : trabajo restante |
| atterrissage | previsión final | Projection de fin de mission. Éviter « aterrizaje » |
| clôture | cierre | |
| clôturer | cerrar | |
| clos / clôturé | cerrado | |
| bilan de clôture | evaluación de cierre | Éviter « balance » (comptable) |
| bilan de rentabilité | análisis de rentabilidad | |
| retour d'expérience | lecciones aprendidas | |
| brief (du jour) | resumen del día | « Mon brief » -> Mi resumen |
| dossier (client, de mission) | expediente | EN « file ». Éviter « carpeta » sauf stockage de fichiers |
| dossier client vivant | expediente vivo del cliente | |
| document | documento | |
| pièce | documento | « pièce jointe » -> archivo adjunto |
| fichier | archivo | Éviter « fichero » |
| rapport | informe | |
| synthèse | resumen | « synthèse exécutive » -> resumen ejecutivo |
| note (mémo, compte rendu) | nota | « note au comité » -> nota al comité |
| commentaire | comentario | |
| revue | revisión | « revue contradictoire » -> revisión contradictoria |
| relire | revisar | « relecture » -> revisión ; « à relire » -> por revisar |
| constat | hallazgo | EN « finding » |
| décision | decisión | |
| action | acción | |
| plan d'action | plan de acción | |
| quick win | quick win | Anglicisme conservé |
| comité | comité | |
| ordre du jour | orden del día | |
| salle de mission | sala de la misión | EN « engagement room » |
| salle de données | sala de datos | |
| demande documentaire | solicitud de documentos | |
| dépôt (de pièces) | carga | EN « upload ». Pour un dépôt d'offre : voir « soumission » (§11) |
| méthode | método | « comité méthode » -> comité de métodos |
| gabarit | plantilla | EN « template » |
| modèle (de document, de mission) | plantilla | Seulement si EN = « template » ; « modèle financier » -> modelo financiero (§8) |
| dérogation | excepción | EN « waiver » ; « demander une dérogation » -> solicitar una excepción |
| check-list | lista de verificación | |
| base de connaissances | base de conocimientos | |
| capitalisation (des connaissances) | capitalización de conocimientos | |
| veille | vigilancia | « veille des guichets » -> vigilancia de ventanillas de financiación |
| guichet (de financement) | ventanilla de financiación | EN « funding source » |
| diagnostic flash | diagnóstico exprés | |
| observatoire | observatorio | |

## 5. Temps, planification et ressources

| Français | Espagnol | Notes (à éviter / contexte) |
| --- | --- | --- |
| temps (saisis) | tiempos | « saisie des temps » -> registro de tiempos |
| feuille de temps | hoja de tiempos | Éviter « hoja de horas », « parte de horas » |
| saisir (un champ) | introducir | « Saisissez » -> Introduzca |
| saisir (temps, mesure) | registrar | « Saisir mon temps » -> Registrar mi tiempo |
| saisie | registro | Nom ; pour un champ de formulaire : entrada |
| jour | día | |
| jour ouvré | día laborable | « jours ouvrés » -> días laborables |
| jour-homme | día-persona | « jours-homme » -> días-persona |
| semaine | semana | |
| mois | mes | Pluriel meses |
| trimestre | trimestre | |
| semestre | semestre | |
| année / an | año | |
| exercice (fiscal) | ejercicio | |
| période | período | |
| durée | duración | |
| début / fin | inicio / fin | « date de début » -> fecha de inicio |
| date | fecha | |
| échéance | vencimiento | Paiement. Pour un jalon, une action ou une demande : fecha límite |
| délai | plazo | « délai de paiement » -> plazo de pago |
| retard | retraso | |
| planning | calendario | EN « schedule » |
| planification | planificación | « Planification… » -> Planificando… |
| plan de charge | plan de carga | |
| charge (de travail) | carga | |
| capacité | capacidad | |
| surcharge | sobrecarga | |
| sous-occupation | infraocupación | |
| affectation | asignación | « affecter » -> asignar |
| disponibilité | disponibilidad | |
| congé | permiso | « vacances » -> vacaciones |
| absence | ausencia | |
| verrouillé | bloqueado | « saisie verrouillée » -> registro bloqueado |
| période clôturée | período cerrado | |
| correction | corrección | |
| contre-passation | anulación contable | EN « reversal » |
| relance | recordatorio | « Relancer » (verbe) -> Enviar recordatorio |
| historique | historial | « Historique en ajout seul » -> Historial de solo adición |
| frise | línea de tiempo | |
| aujourd'hui | hoy | |
| hier / demain | ayer / mañana | |
| lundi | lunes | Jours en minuscules ; abrégés : lun., mar., mié., jue., vie., sáb., dom. |
| mardi | martes | |
| mercredi | miércoles | |
| jeudi | jueves | |
| vendredi | viernes | |
| samedi | sábado | |
| dimanche | domingo | |
| janvier | enero | Mois en minuscules ; abrégés : ene., feb., mar., abr., may., jun., jul., ago., sep., oct., nov., dic. |
| février / mars / avril | febrero / marzo / abril | |
| mai / juin / juillet | mayo / junio / julio | |
| août / septembre / octobre | agosto / septiembre / octubre | « septiembre » (pas « setiembre ») |
| novembre / décembre | noviembre / diciembre | |

## 6. Finance, facturation et encaissements

| Français | Espagnol | Notes (à éviter / contexte) |
| --- | --- | --- |
| finance (module) | finanzas | |
| facture | factura | |
| facturation | facturación | |
| émettre (une facture) | emitir | « facture émise » -> factura emitida |
| avoir | nota de crédito | Éviter « abono », « factura rectificativa » |
| encaissement | cobro | EN « payment received » ; encaisser -> cobrar |
| paiement | pago | |
| moyen de paiement | medio de pago | |
| acompte | anticipo | Éviter « señal », « entrega a cuenta » |
| solde | saldo | |
| honoraires | honorarios | |
| débours | gastos | EN « expenses ». Éviter « suplidos ». « Mes débours » -> Mis gastos |
| note de frais | nota de gastos | |
| taux journalier / prix journalier | tarifa diaria | |
| taux (pourcentage) | tasa | « taux de TVA » -> tasa de IVA |
| grille de taux | tabla de tarifas | |
| coût | coste | Éviter « costo » ; pluriel costes |
| coût journalier | coste diario | « coût journalier chargé » -> coste diario cargado |
| prix | precio | « prix fixe » -> precio fijo ; « prix unitaire » -> precio unitario |
| montant | importe | « Montant du marché » -> Importe del contrato |
| total / sous-total | total / subtotal | |
| TVA | IVA | Taxe générique : toujours « IVA », jamais « TVA ». Si le source vise un pays précis (liste de taxes locales), garder « TVA » et signaler |
| hors taxes / toutes taxes comprises | sin IVA / con IVA | HT -> sin IVA ; TTC -> con IVA |
| retenue (à la source) | retención | Si EN = « Selected » (sélectionnée) -> seleccionada |
| coordonnées bancaires | datos bancarios | |
| banque (financière) | banco | « banque de CV » -> banco de CV |
| virement | transferencia | |
| chèque | cheque | |
| Mobile Money | Mobile Money | Inchangé ; « opérateur » -> operador |
| devise | divisa | Éviter « moneda » |
| taux de change | tipo de cambio | |
| marge | margen | |
| taux de marge | tasa de margen | |
| rentabilité | rentabilidad | |
| seuil de rentabilité | umbral de rentabilidad | Chiffre d'affaires minimal ; différent de « point mort » |
| point mort | punto de equilibrio | |
| exportation comptable | exportación contable | |
| plan comptable | plan contable | |
| écriture comptable | asiento contable | |
| comptabilité | contabilidad | |
| créance | cuenta por cobrar | |
| impayé | impagado | |
| arriérés (d'impôts, de cotisations) | atrasos | « arriérés d'impôts » -> atrasos fiscales |
| annuler (une facture, une mesure) | anular | Distinct du bouton « Annuler » = Cancelar (§15) |

## 7. Budget et pilotage financier d'une mission

| Français | Espagnol | Notes (à éviter / contexte) |
| --- | --- | --- |
| budget | presupuesto | |
| budget initial | presupuesto inicial | Figé à la signature |
| révision (du budget) | revisión | « réviser » -> revisar |
| budgété | presupuestado | |
| réalisé | real | « jours réalisés » -> días reales |
| prévu | previsto | |
| écart | desviación | EN « variance ». « écart entre répondants » -> diferencia |
| dépassé | superado | « Budget dépassé » -> Presupuesto superado |
| consommé | consumido | |
| reste | restante | |
| figé | congelado | EN « frozen ». « Figée le » -> Congelada el |
| version | versión | « nouvelle version » -> nueva versión ; « version validée » -> versión validada |
| ligne (de budget) | línea | |
| ratio | ratio | Pluriel ratios |
| facteur | factor | |
| paramètre | parámetro | |
| plafond | tope | EN « ceiling ». Éviter « techo » |
| limite | límite | |
| quota | cuota | |
| seuil | umbral | « seuil rouge » -> umbral rojo |
| calcul | cálculo | |
| moteur de calcul | motor de cálculo | |
| simulation | simulación | |
| hypothèse | hipótesis | |
| scénario | escenario | « scénario de base » -> escenario base |
| optimiste / pessimiste | optimista / pesimista | |
| cible (valeur d'un KPI) | meta | Cible chiffrée. Pas « objetivo » (réservé à « objectif ») |
| objectif | objetivo | |

## 8. Plan stratégique, modèle financier, notation et KPI

| Français | Espagnol | Notes (à éviter / contexte) |
| --- | --- | --- |
| plan stratégique | plan estratégico | |
| plan opérationnel | plan operativo | |
| vision | visión | |
| axe (stratégique) | eje | |
| initiative | iniciativa | « initiative type » -> iniciativa estándar |
| feuille de route | hoja de ruta | EN « roadmap » |
| porteur (d'une initiative) | responsable | |
| dépendance | dependencia | |
| tableau de bord | panel de control | Reprend `es.json` |
| tableau de bord prospectif | cuadro de mando integral | |
| perspective | perspectiva | |
| modèle financier | modelo financiero | |
| compte de résultat | cuenta de resultados | |
| bilan (comptable) | balance | Seulement le bilan comptable |
| trésorerie | tesorería | |
| chiffre d'affaires | ingresos | Éviter « cifra de negocios », « facturación » |
| résultat net | resultado neto | |
| EBE | EBITDA | |
| capacité d'autofinancement | capacidad de autofinanciación | |
| besoin en fonds de roulement | necesidad de capital circulante | |
| capitaux propres | patrimonio neto | |
| emplois et ressources | usos y fuentes | |
| investissement | inversión | |
| emprunt | préstamo | |
| dette | deuda | |
| amortissement | amortización | « amortissement du capital » -> amortización del principal |
| différé | carencia | « différé d'amortissement » -> carencia de amortización |
| dividende | dividendo | |
| fiscalité | fiscalidad | |
| actualisation | actualización | |
| VAN | VAN | Valor actual neto |
| TRI | TIR | Tasa interna de retorno |
| ROI | ROI | Inchangé |
| gain net | beneficio neto | « gains nets annuels » -> beneficios netos anuales |
| re-prévision | previsión revisada | EN « reforecast » ; éviter « reproyección » |
| notation | calificación | « Lancer la notation » -> Iniciar la calificación |
| rapport de notation | informe de calificación | |
| score | puntuación | « score global » -> puntuación global |
| note (de notation) | nota | Valeur par dimension : puntuación |
| pondération | ponderación | |
| poids | peso | |
| dimension | dimensión | |
| pilier | pilar | |
| classe | clase | |
| grille (de notation, d'évaluation) | marco de evaluación | EN « framework ». « Grille générique » -> marco genérico |
| ajustement (motivé) | ajuste | |
| maturité | madurez | |
| force / faiblesse | fortaleza / debilidad | SWOT |
| menace | amenaza | |
| compétitivité | competitividad | |
| excellence opérationnelle | excelencia operativa | |
| questionnaire | cuestionario | |
| répondant | encuestado | « répondants cibles » -> encuestados objetivo |
| réponse | respuesta | |
| campagne | campaña | |
| entretien | entrevista | |
| note de terrain | nota de campo | |
| indicateur | indicador | |
| KPI | KPI | Invariable, masculin : el KPI, los KPI |
| mesure | medición | Valeur saisie d'un KPI ; pluriel mediciones |
| fréquence | frecuencia | |
| unité (de mesure) | unidad | |
| valeur | valor | |
| valeur aberrante | valor atípico | |
| alerte | alerta | |
| notification | notificación | |
| atteint | alcanzado | « Objectif atteint » -> Objetivo alcanzado |
| racine (KPI racine) | raíz | |
| tendance | tendencia | |
| atelier | taller | « Ateliers » -> Talleres |
| voter | votar | |
| prioriser | priorizar | |
| matrice | matriz | |
| mission flash | misión exprés | |
| bibliothèque | biblioteca | |
| item (banque d'items) | ítem | « banque d'items » -> banco de ítems |
| cartographie | cartografía | « cartographie des causes » -> mapa de causas |

## 9. Redressement et diagnostic

| Français | Espagnol | Notes (à éviter / contexte) |
| --- | --- | --- |
| redressement | recuperación | EN « turnaround ». Éviter « rectificación », « enderezamiento » |
| dossier de redressement | expediente de recuperación | |
| plan de redressement | plan de recuperación | |
| restructuration | reestructuración | |
| mise à niveau | mejora | « programme de mise à niveau » -> programa de mejora |
| diagnostic | diagnóstico | |
| pré-diagnostic | prediagnóstico | |
| urgence | urgencia | « questionnaire d'urgence » -> cuestionario de urgencia |
| créancier | acreedor | |
| covenant | covenant | Inchangé ; « covenant financier » -> covenant financiero |
| seuil d'alerte | umbral de alerta | |
| levier (d'action) | palanca | EN « lever ». Si EN = « driver » -> factor |
| cessation de paiements | cesación de pagos | |
| continuité d'exploitation | continuidad de la actividad | |
| action de restructuration | acción de reestructuración | 6 à 24 mois |
| validation du plan | validación del plan | Seul le directeur de la mission valide |
| cause racine | causa raíz | |
| secteur | sector | |
| pays | país | « Pays (code) » -> País (código) |
| régime fiscal | régimen fiscal | |
| numéro d'identification fiscale | número de identificación fiscal | NCC, NINEA, IFU inchangés |
| numéro RCCM | número RCCM | |
| raison sociale | razón social | |
| tribunal | tribunal | |

## 10. Due diligence

| Français | Espagnol | Notes (à éviter / contexte) |
| --- | --- | --- |
| due diligence | due diligence | Féminin : « la due diligence ». Éviter « diligencia debida » |
| dossier de due diligence | expediente de due diligence | |
| note de due diligence | nota de due diligence | |
| cadrage | alcance | « Cadrage » (étape) -> Definición del alcance |
| cible (société visée) | empresa objetivo | Éviter « meta » (réservé aux KPI) |
| type d'opération | tipo de operación | |
| acquisition | adquisición | |
| entrée de marché | entrada en el mercado | |
| partenariat | alianza | |
| marché (économique) | mercado | « Montant du marché » (contrat) -> Importe del contrato |
| chaîne de valeur | cadena de valor | |
| acteur | agente económico | |
| goulot d'étranglement | cuello de botella | |
| approvisionnement | aprovisionamiento | |
| signal | señal | « bibliothèque de signaux » -> biblioteca de señales |
| verdict | veredicto | |
| filtrage | cribado | EN « filtering » (tri d'exclusion) ; éviter « filtrado » |
| liste d'exclusion | lista de exclusión | |
| exclusion | exclusión | |
| risque | riesgo | « niveau de risque » -> nivel de riesgo |
| justification | justificación | |
| source | fuente | |
| assertion | afirmación | |
| preuve | evidencia | Éviter « prueba » |
| solidité | solidez | « indice de solidité » -> índice de solidez |
| triangulation | triangulación | |
| contradiction | contradicción | « arbitrer » -> resolver |
| acquitter (un nombre) | confirmar | EN « acknowledge ». « Acquittez-les » -> Confírmelos |
| extraction | extracción | |
| 5 forces de Porter | cinco fuerzas de Porter | |
| partage | uso compartido | EN « sharing » ; verbe partager -> compartir |
| publier | publicar | |
| retirer (une publication) | retirar | |

## 11. Appels d'offres

| Français | Espagnol | Notes (à éviter / contexte) |
| --- | --- | --- |
| appel d'offres | licitación | Pluriel licitaciones. Éviter « concurso », « convocatoria » |
| offre | oferta | EN « bid » |
| offre financière | oferta económica | |
| offre technique | oferta técnica | |
| soumission (acte) | presentación | « Prête au dépôt » -> Lista para presentar |
| soumettre | presentar | « Soumise » -> Presentada. Ne pas utiliser « enviar » (envoyer) |
| go / no-go | go / no-go | Inchangé ; « Décider no-go » -> Decidir no-go |
| banque de références | banco de referencias | |
| référence | referencia | |
| CV | CV | Inchangé ; « CV anonymisé » -> CV anonimizado |
| anonymisé | anonimizado | |
| date limite de dépôt | fecha límite de presentación | |
| critère | criterio | |
| bailleur | financiador | |
| marché (contrat public) | contrato | |
| équipe proposée | equipo propuesto | |

## 12. Portail client, collaboration et canaux

| Français | Espagnol | Notes (à éviter / contexte) |
| --- | --- | --- |
| portail client | portal del cliente | « Accès au portail » -> Acceso al portal |
| espace client | espacio del cliente | Reprend `es.json` |
| inviter | invitar | « invitation » -> invitación |
| partagé | compartido | « Partagé avec le client » -> Compartido con el cliente |
| confidentiel | confidencial | |
| assigner | asignar | |
| commenter | comentar | |
| canal | canal | |
| messagerie | mensajería | |
| téléphone | teléfono | « numéro de téléphone » -> número de teléfono |
| consentement | consentimiento | « consentement recueilli » -> consentimiento obtenido |
| e-mail / adresse e-mail | correo electrónico | Reprend `es.json` ; jamais « e-mail » en libellé |
| simulé | simulado | |
| synthèse hebdomadaire | resumen semanal | |
| rapport d'avancement | informe de avance | |
| transcription | transcripción | |
| téléverser | subir | « Téléverser un fichier » -> Subir un archivo |
| télécharger | descargar | |
| aperçu | vista previa | |
| langue (de l'interface) | idioma | Reprend `es.json`. Éviter « lengua » |
| automatisation | automatización | |
| coupe-circuit | disyuntor | EN « circuit breaker » ; « lever le coupe-circuit » -> rearmar el disyuntor |
| journal (d'envois) | registro | « journal d'audit » -> registro de auditoría |
| règle | regla | |
| déclencheur | desencadenante | |
| webhook | webhook | Inchangé |

## 13. IA et validation

| Français | Espagnol | Notes (à éviter / contexte) |
| --- | --- | --- |
| IA | IA | « la IA » |
| intelligence artificielle | inteligencia artificial | |
| brouillon | borrador | |
| brouillon IA | borrador de IA | Statut d'un contenu produit par l'IA ; jamais « borrador IA » |
| modifié | modificado | Statut ; accord avec le nom |
| validé | validado | Statut ; « validation » -> validación. Pas « aprobado » |
| rejeté | rechazado | |
| à valider | por validar | |
| en attente de validation | pendiente de validación | |
| approuver | aprobar | Seulement si le source dit « approuver » |
| contenu | contenido | |
| généré | generado | « génération » -> generación |
| agent (IA) | agente de IA | |
| copilote | copiloto | |
| brique | bloque | Éviter « ladrillo », « módulo » |
| autonomie | autonomía | « niveau d'autonomie » -> nivel de autonomía |
| prompt | prompt | Invariable |
| jeu d'essai | conjunto de pruebas | |
| non-régression | no regresión | « évaluation de non-régression » -> evaluación de no regresión |
| modèle (de langage) | modelo | Seulement le modèle d'IA |
| fournisseur d'IA | proveedor de IA | |
| clé d'API | clave de API | |
| coût IA | coste de IA | « Coûts IA » -> Costes de IA |
| incident | incidente | |
| second expert | segundo experto | |
| relecture à froid | revisión posterior | EN « cold review » |
| contradicteur | contradictor | « agent contradicteur » -> agente contradictor |
| contribution IA | contribución de la IA | |
| nombre / chiffre (calculé) | cifra | « nombres non vérifiés » -> cifras no verificadas |
| statut | estado | |
| traçabilité | trazabilidad | |

## 14. Sécurité et authentification

| Français | Espagnol | Notes (à éviter / contexte) |
| --- | --- | --- |
| connexion | inicio de sesión | Titre de page |
| se connecter | iniciar sesión | Reprend `es.json` |
| se déconnecter | cerrar sesión | « Déconnexion… » -> Cerrando sesión… |
| mot de passe | contraseña | Éviter « clave » seul |
| confirmer le mot de passe | confirmar contraseña | |
| double authentification | doble autenticación | Éviter « verificación en dos pasos » |
| code de vérification | código de verificación | |
| code de secours | código de respaldo | « Vos 10 codes de secours » -> Sus 10 códigos de respaldo |
| clé de secours | clave de respaldo | |
| code | código | |
| session | sesión | « session expirée » -> sesión caducada |
| compte | cuenta | |
| identifiant | identificador | |
| jeton | token | |
| accès | acceso | « Accès refusé » -> Acceso denegado |
| autorisé / non autorisé | autorizado / no autorizado | |
| expirer | caducar | « Expire le » -> Caduca el |
| chiffré | cifrado | |
| conservation (durée de) | conservación | « durée de conservation » -> plazo de conservación |
| confidentialité | confidencialidad | |
| données | datos | |
| sécurité | seguridad | |
| démonstration | demostración | « Mode démonstration » -> Modo de demostración ; « Démo » -> Demo |
| tentatives | intentos | « trop de tentatives » -> demasiados intentos |

## 15. Actions d'interface courantes (boutons, verbes à l'infinitif)

| Français | Espagnol | Notes (à éviter / contexte) |
| --- | --- | --- |
| Enregistrer | Guardar | « Enregistrement… » -> Guardando… ; « Enregistré(e) » -> Guardado(a) |
| Annuler (fermer un dialogue) | Cancelar | Bouton ; annuler un objet (facture, mesure) -> Anular (§6) |
| Supprimer | Eliminar | « Supprimée » -> Eliminada |
| Modifier | Modificar | Éviter « Editar » |
| Ajouter | Añadir | Éviter « Agregar » |
| Créer | Crear | « Créée » -> Creada |
| Nouveau / Nouvelle | Nuevo / Nueva | |
| Ouvrir | Abrir | |
| Fermer | Cerrar | |
| Rechercher | Buscar | |
| Filtrer | Filtrar | |
| Trier | Ordenar | |
| Afficher | Mostrar | |
| Masquer | Ocultar | |
| Voir | Ver | « Voir le détail » -> Ver detalle |
| Détail | Detalle | |
| Exporter | Exportar | « Exporter (ZIP) » -> Exportar (ZIP) |
| Importer | Importar | « Import… » -> Importando… |
| Valider | Validar | « Validation… » -> Validando… |
| Rejeter | Rechazar | |
| Confirmer | Confirmar | |
| Retour | Volver | « Retour au tableau de bord » -> Volver al panel de control |
| Précédent | Anterior | |
| Suivant | Siguiente | |
| Terminer | Finalizar | |
| Continuer | Continuar | |
| Envoyer | Enviar | « Envoi… » -> Enviando… |
| Relancer | Enviar recordatorio | |
| Réessayer | Reintentar | |
| Recharger | Recargar | |
| Actualiser | Actualizar | |
| Charger | Cargar | « Chargement… » -> Cargando… |
| Copier | Copiar | |
| Imprimer | Imprimir | |
| Générer | Generar | |
| Calculer | Calcular | |
| Lancer | Iniciar | « Lancer la notation » -> Iniciar la calificación |
| Appliquer | Aplicar | |
| Réinitialiser | Restablecer | |
| Retirer | Quitar | « se retirer » -> retirarse |
| Activer / Désactiver | Activar / Desactivar | |
| Archiver | Archivar | |
| Restaurer | Restaurar | |
| Sélectionner / Choisir | Seleccionar | « Choisissez une mission. » -> Seleccione una misión. |
| Saisissez | Introduzca | « Saisissez un montant. » -> Introduzca un importe. |
| Indiquez / Renseignez | Indique | « Renseignez le motif. » -> Indique el motivo. |
| Précisez | Especifique | |
| Réessayez plus tard | Inténtelo de nuevo más tarde | |
| Rechargez la page | Recargue la página | |
| Contactez un associé | Póngase en contacto con un socio | |
| Oui / Non | Sí / No | |
| OK | Aceptar | |
| Aide | Ayuda | |
| Paramètres | Ajustes | EN « Settings » ; éviter « Configuración » dans les menus |
| Options | Opciones | |
| Tout | Todo | « Tous » (filtre) -> Todos |
| Aucun / Aucune | Ninguno / Ninguna | |
| Facultatif | Opcional | |
| Obligatoire | Obligatorio | « Champ obligatoire » -> Campo obligatorio |
| Par défaut | Predeterminado | |
| En savoir plus | Más información | |
| Page {0} sur {1} | Página {0} de {1} | Reprend `es.json` |

## 16. Statuts courants (libellés courts)

Accord avec le nom : « La facture est annulée » -> « La factura está anulada ».
Sans nom connu, utiliser le masculin.

| Français | Espagnol | Notes (à éviter / contexte) |
| --- | --- | --- |
| statut | estado | |
| actif / inactif | activo / inactivo | |
| en cours | en curso | |
| terminé / terminée | finalizado / finalizada | |
| en attente | pendiente | |
| planifié / non planifié | planificado / no planificado | |
| suspendu | suspendido | |
| brouillon | borrador | |
| accepté | aceptado | |
| refusé | denegado | Différent de rechazado (rejeté) |
| soumis / soumise | presentado / presentada | |
| envoyé | enviado | |
| publié | publicado | |
| annulé | anulado | EN « Cancelled » |
| supprimé | eliminado | |
| expiré | caducado | |
| ouvert | abierto | |
| en retard | con retraso | |
| à jour | al día | |
| prêt | listo | |
| incomplet | incompleto | |
| inconnu | desconocido | « Agent inconnu » -> Agente desconocido |
| introuvable | no encontrado | « Brique introuvable. » -> Bloque no encontrado. |
| indisponible | no disponible | |
| invalide | no válido | |
| vide | vacío | « Bibliothèque vide. » -> Biblioteca vacía. |
| déjà | ya | « déjà validé » -> ya validado |
| définitif | definitivo | « Contenu validé : définitif. » -> Contenido validado: definitivo. |
| visible | visible | |
| positif / négatif | positivo / negativo | |
| élevé / faible | alto / bajo | « Marge faible » -> Margen bajo |
| critique | crítico | |
| moyen | medio | Qualité ; « moyenne » (calcul) -> promedio |
| maximal / minimal | máximo / mínimo | |

## 17. Messages d'erreur et formulations d'API

| Français | Espagnol | Notes (à éviter / contexte) |
| --- | --- | --- |
| n'a pas pu être chargé(e) | No se pudo cargar ... | « Ce CV n'a pas pu être chargé. » -> No se pudo cargar este CV. |
| n'a pas pu être enregistré(e) | No se pudo guardar ... | |
| n'a pas pu être créé(e) | No se pudo crear ... | |
| impossible | no se puede / no es posible | « Dépôt impossible » -> No se puede cargar |
| introuvable | no encontrado | « Mission introuvable » -> Misión no encontrada |
| existe déjà | ya existe | |
| requis | obligatorio | « Connexion requise. » -> Inicio de sesión obligatorio. |
| invalide | no válido | « Corps invalide. » -> Cuerpo no válido. |
| refusé | denegado | « Export refusé » -> Exportación denegada |
| trop long / trop court | demasiado largo / demasiado corto | |
| caractères | caracteres | « {0} caractères au plus » -> máximo {0} caracteres |
| au plus / au moins | como máximo / como mínimo | |
| entre {0} et {1} | entre {0} y {1} | |
| doit être | debe ser | |
| ne peut pas être | no puede ser | |
| nombre entier | número entero | |
| minuscules / majuscules | minúsculas / mayúsculas | |
| ex. | p. ej. | Début de phrase : « Ej. » |
| ci-dessous | a continuación | |
| curseur de pagination | cursor de paginación | |
| corps (de requête) | cuerpo | |

## 18. Divers fréquents

| Français | Espagnol | Notes (à éviter / contexte) |
| --- | --- | --- |
| nom | nombre | |
| prénom | nombre de pila | |
| titre | título | |
| libellé | etiqueta | « Libellé du KPI » -> Etiqueta del KPI |
| description | descripción | |
| motif | motivo | « Motif : » -> Motivo: |
| type | tipo | |
| catégorie | categoría | |
| numéro | número | |
| adresse | dirección | |
| liste | lista | |
| tableau | tabla | |
| colonne | columna | |
| page | página | |
| élément | elemento | |
| carte (composant visuel) | tarjeta | Carte géographique -> mapa |
| texte | texto | |
| exemple | ejemplo | |
| remarque | observación | |
| à savoir | información útil | |
| mode | modo | |
| lien | enlace | Éviter « link » |
| gabarit CabinetPilot | plantilla CabinetPilot | Marque conservée |
| recommandé par | recomendado por | |

## 19. Décisions de terminologie à signaler au superviseur

1. **cabinet = despacho** : courant en Espagne, moins en Amérique latine (où « firma » ou « consultora » dominent) ; « firma » écarté car homonyme de « signature ». À confirmer par un relecteur latino-américain.
2. **mission = misión** : acceptable en conseil mais « proyecto » ou « encargo » sont plus courants ; choix conservé pour cohérence avec `es.json`.
3. **lettre de mission = carta de encargo** : seule exception qui introduit « encargo » ; cohérence interne imparfaite avec « misión ».
4. **feuille de temps = hoja de tiempos** et non « hoja de horas » (consigne initiale) : la saisie se fait en jours.
5. **redressement = recuperación** : correct en Amérique latine ; en Espagne on dit plutôt « reestructuración », d'où un risque de confusion avec « restructuration ».
6. **validé = validado** alors que l'anglais disait « Approved » : ne pas s'aligner sur l'anglais pour ce terme.
7. **TVA = IVA** : traduit systématiquement comme taxe générique ; une chaîne qui vise une taxe locale d'un pays africain précis garderait « TVA ».
8. **débours = gastos** : perd la nuance « refacturés sans marge » (« suplidos » en Espagne).
9. **écart = desviación** (l'anglais variait entre Variance, Gap et Difference) ; « diferencia » pour l'écart entre répondants.
10. **chiffre d'affaires = ingresos** : « cifra de negocios » est plus exact comptablement en Espagne.
11. **contributeur client = participante del cliente** : « colaborador » est pris par « collaborateur ».
12. **Annuler** : « Cancelar » (bouton de dialogue) mais « Anular » pour annuler un objet ; ambigu quand le bouton est seul.
13. **Choix libres alignés sur l'anglais** : dérogation = excepción, retour d'expérience = lecciones aprendidas, brique = bloque, levier = palanca, constat = hallazgo, grille = marco de evaluación ; à valider par un expert métier hispanophone.
14. **mise à niveau = mejora**, **EBE = EBITDA** (notions proches mais non identiques en SYSCOHADA) ; ONUDI conservé en français.

## 20. Exemples de phrases-types

| # | Type | Français | Espagnol |
| --- | --- | --- | --- |
| 1 | Message d'erreur (chargement) | Ce CV n'a pas pu être chargé. | No se pudo cargar este CV. |
| 2 | Message d'erreur (droits) | Votre rôle ne vous permet pas d'ouvrir cette page. Si vous pensez en avoir besoin, demandez à un associé de votre cabinet de modifier vos droits. | Su rol no le permite abrir esta página. Si cree que la necesita, pida a un socio de su despacho que modifique sus permisos. |
| 3 | Erreur API (champ) | Date de mesure hors de la période de suivi du KPI. | Fecha de medición fuera del período de seguimiento del KPI. |
| 4 | Erreur API (verrou) | {0} : période clôturée, saisie verrouillée. | {0}: período cerrado, registro bloqueado. |
| 5 | Bouton | Enregistrer | Guardar |
| 6 | Bouton en cours | Enregistrement… | Guardando… |
| 7 | Phrase avec placeholder | Page {0} sur {1} | Página {0} de {1} |
| 8 | Phrase avec « (s) » | {0} jour(s) ouvré(s) | {0} día(s) laborable(s) |
| 9 | Libellé de statut | Brouillon IA à relire | Borrador de IA por revisar |
| 10 | Impératif formel | Choisissez une mission. | Seleccione una misión. |
| 11 | Impératif formel (saisie) | Saisissez le libellé (ex. Acompte à la signature). | Introduzca la etiqueta (p. ej. Anticipo a la firma). |
| 12 | Validation | Seul le directeur de la mission valide le plan de redressement. | Solo el director de la misión valida el plan de recuperación. |
| 13 | Quota avec placeholder | Quota de {0} générations IA par jour atteint : réessayez demain. | Cuota de {0} generaciones de IA por día alcanzada: inténtelo de nuevo mañana. |
| 14 | Question de confirmation | Supprimer ce document ? | ¿Eliminar este documento? |
| 15 | Phrase d'état avec accord | {0} supprimée | {0} eliminada |
| 16 | Liste vide | Aucun appel d'offres | No hay licitaciones |
| 17 | Suffixe pluriel du code | Expire dans {0} minute{1}. | Caduca en {0} minuto{1}. |
