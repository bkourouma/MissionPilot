# Glossaire de traduction français vers arabe — MissionPilot

Document de référence unique pour tous les traducteurs du catalogue arabe
(ADR-015). Il fixe **une seule traduction par terme**. En cas de doute, ce
fichier prime sur l'intuition du traducteur : on ne choisit pas un synonyme, on
applique l'entrée. Un terme absent se traduit par analogie avec les entrées
voisines et se signale au chef de lot pour ajout.

Le catalogue fait correspondre un texte français (clé) à sa traduction arabe.
Les gabarits à placeholders `{0}`, `{1}`… doivent porter **les mêmes
placeholders** (ordre libre, répétition permise).

Colonnes des tableaux : Français | Anglais | Arabe | Note. « À éviter » signale
un synonyme interdit.

---

## 1. Principes

### 1.1 Registre et style

- Arabe standard moderne (fusha simplifiée), registre professionnel d'un logiciel
  d'entreprise. Phrases courtes, vocabulaire courant dans la presse économique et
  les logiciels de gestion. Aucun dialectalisme (pas de « جانفي », « فيفري »,
  « ديال », « بزاف »…) ni terme uniquement local (ex. « ورقة الدوام »).
- Neutralité de personne : pas de « tu / vous » marqué. Les textes adressés à
  l'utilisateur utilisent l'impératif masculin neutre (voir 1.2) ou une tournure
  impersonnelle. Ne jamais écrire « أنت »/« أنتم » sauf nécessité.
- Pas de calque servile : traduire le sens, mais garder la structure
  d'information (même ordre des éléments importants, mêmes placeholders).
- Un seul terme par notion dans tout le catalogue (voir sections 2 et 3).

### 1.2 Conventions grammaticales par type de texte

| Type de texte | Convention | Exemples |
| --- | --- | --- |
| Bouton, lien, entrée de menu d'action (verbe français à l'infinitif ou à l'impératif) | **Masdar** (nom verbal), sans article | Enregistrer : حفظ ; Supprimer : حذف ; Annuler : إلغاء ; Ajouter : إضافة ; Modifier : تعديل ; Rechercher : بحث ; Fermer : إغلاق |
| Bouton composé d'un verbe et d'un complément | Masdar + complément en annexion (idafa), complément avec « ال » | Ajouter une action : إضافة إجراء ; Créer le suivi : إنشاء المتابعة ; Enregistrer la cotation : حفظ التقدير |
| Phrase d'invite, d'aide, consigne de formulaire | **Impératif masculin singulier** | Saisissez la date : أدخل التاريخ ; Choisissez un niveau : اختر مستوى ; Relisez avant d'enregistrer : راجع قبل الحفظ ; Renseignez… : أدخل… |
| Message d'erreur, refus, impossibilité | **Forme impersonnelle ou passive**, jamais d'accusation de l'utilisateur | تعذّر… ; لا يمكن… ; لم يتم… ; غير مسموح… ; يجب… |
| Message de réussite | Passif au passé (ou « تم + masdar ») | Enregistré : تم الحفظ ; Décision enregistrée : تم تسجيل القرار |
| Chargement ou action en cours (« Enregistrement… », « Préparation… ») | « جارٍ » + masdar + « … » | جارٍ الحفظ… ; جارٍ التحميل… ; جارٍ التحضير… |
| Titre, en-tête de colonne, libellé de champ | Groupe nominal, sans verbe, sans point final | Taux d'acceptation : نسبة القبول |
| Question de confirmation (« Supprimer la règle « {0} » ? ») | Pas de « هل تريد… » (adresse directe, trop long) : masdar + « ؟ » | حذف القاعدة « {0} »؟ |
| Choix de réponse de confirmation (« Oui, clôturer ») | « نعم، » + masdar | نعم، إقفال |

Précisions :

- Le masdar d'un verbe a une forme canonique (حفظ, حذف, إلغاء). En cas de
  plusieurs masdars possibles, **ce glossaire fait foi** (sections 3 et 4).
- Une expression française « Aucun(e) … » se rend par « لا يوجد » (nom
  masculin singulier) ou « لا توجد » (nom féminin, ou pluriel d'un nom non
  humain), suivi du nom **sans article, au nominatif** : لا توجد مهام ; لا يوجد
  عميل. Pour une personne au pluriel : لا يوجد + singulier (لا يوجد مقيِّم
  حاليًا).
- « n'a pas pu être chargé(e) » : « تعذّر تحميل + nom défini ». Idem pour
  « enregistré », « généré », « envoyé », « calculé » : تعذّر حفظ / إنشاء /
  إرسال / احتساب.
- « Chargement de X… » : « جارٍ تحميل X… ».
- Les phrases françaises comportant « (facultatif) » : « (اختياري) ».
  « (obligatoire) » : « (إلزامي) ».

### 1.3 Voyelles (tashkeel)

Aucune voyelle par défaut. Autorisées uniquement :

- la **shadda** quand sa omission rend le mot ambigu ou erroné (ex. « معدَّل »
  réservé à « modifié », « تعذّر »), et le **tanwin fatha** des adverbes courants
  (« حاليًا », « غالبًا ») ;
- la **hamza** doit toujours être écrite (أ، إ، ؤ، ئ، ء) conformément à
  l'orthographe standard.

Pas de tatweel (ـ). Pas de ligature artificielle.

### 1.4 Ponctuation

| Signe | Règle |
| --- | --- |
| Virgule | « ، » (arabe) en prose ; la virgule latine « , » est conservée dans les nombres, listes de codes, de valeurs latines, CSV et exemples |
| Point-virgule | « ؛ » en prose |
| Point d'interrogation | « ؟ » |
| Deux-points, point, points de suspension, parenthèses | « : » « . » « … » « ( ) » conservés tels quels |
| Guillemets français « » | conservés tels quels (ils servent aussi en arabe) ; ne pas les convertir en “ ” |
| Apostrophes et guillemets droits `'` `"` de la source | conservés exactement, quand ils entourent du code, un identifiant ou un exemple technique |
| Tirets, barres, `/`, `·`, `→`, `←` | conservés ; une flèche directionnelle « ← » (retour) se **retourne** en « → » dans un texte arabe : voir 5.4 |
| Espaces | une seule espace avant un placeholder s'il est séparé par un mot ; pas d'espace avant « ، » « ؛ » « ؟ » « : » « . » |
| Point d'interrogation français « ? » | toujours « ؟ » dans une phrase en prose arabe ; conservé tel quel dans un exemple technique |

### 1.5 Chiffres, dates, monnaies

- **Chiffres toujours latins 0-9** (jamais ٠-٩ ni ۰-۹). Séparateurs décimaux et
  de milliers de la source conservés (« 1,00 », « 2 000 »).
- Nombres, pourcentages (`95 %` s'écrit `95 %` ; l'espace suit la source),
  unités abrégées (`j`, `h`, `Mo`, `km`, `%`) conservés exactement.
- Dates : format de la source conservé (AAAA-MM-JJ, JJ/MM/AAAA). Les formats
  « AAAA-MM » deviennent « سنة-شهر » seulement s'ils sont des indications
  de saisie ; sinon conservés. Noms de mois et de jours : voir 3.5.
- Monnaies : codes latins **FCFA, XOF, XAF, EUR, USD** conservés ; ne jamais
  traduire en « فرنك », « يورو », « دولار » dans un libellé de montant ou de
  colonne. Dans une phrase explicative sans montant on peut écrire « اليورو »
  / « الدولار » / « الفرنك الإفريقي (FCFA) » : réserver ces mots à l'explication.
- Nombres littéraux dans une phrase (« 30 secondes », « 5 jours ») : accord
  arabe standard : 1 يوم, 2 يومان/يومين, 3 à 10 أيام, 11 et plus يومًا (tanwin
  facultatif : « 12 يوم » accepté). **Ne jamais accorder un placeholder**
  (voir 1.6).

### 1.6 Genre, nombre, article, pluriels

- Article « ال » : titres et libellés de colonnes **définis** quand le français
  porte un article (« La mission » : المهمة) ; un libellé sans article en
  français (« Date de début ») devient une annexion définie (« تاريخ البدء »).
- **Pluriels à placeholder** : le français écrit « {0} mission(s) », « {0}
  jour(s) ». L'arabe a quatre accords (singulier, duel, 3-10, 11+) : impossible
  à calculer sur un placeholder. **Règle** : reformuler en « nom pluriel : {0} »
  ou « عدد + nom pluriel : {0} », ou placer le nombre après le nom au singulier
  générique.

  | Français | Arabe retenu |
  | --- | --- |
  | `{0} mission(s)` | `المهام: {0}` ou `عدد المهام: {0}` |
  | `{0} semaine(s) en tension sur 13.` | `عدد الأسابيع المتوترة: {0} من أصل 13.` |
  | `{0} réalisé(s) hors de la fenêtre actuelle sont conservés` | `القيم الفعلية خارج النافذة الحالية محفوظة (العدد: {0}).` |
  | `{0} lignes au plus par version.` | `الحد الأقصى للأسطر في كل نسخة: {0}.` |
  | `Au plus {0} …` | `الحد الأقصى: {0} …` ou `لا يزيد عن {0} …` ; **jamais** d'accord du nom sur {0} |

  Quand le placeholder est précédé d'un nom (« Mission {0} », « Niveau {0}»,
  « Brique {0} »), garder l'ordre arabe naturel : nom puis valeur (« المهمة
  {0} » ; « المستوى {0} »). Pas d'accord.
- Genre des participes (« enregistré », « supprimé ») : accord avec le nom
  sujet ; pour un nom pluriel non humain, féminin singulier (« تم حفظ المهام »
  se dit ainsi, avec le passif invariable « تم + masdar »). **Préférer
  « تم + masdar » pour éviter les accords.**
- Pronoms : éviter « vous / votre » ; « Votre rôle ne vous permet pas… » :
  « لا يسمح دورك بـ… » (voir note 2.1) ou « غير مسموح لهذا الدور… ». Le
  possessif « ك » (دورك, حسابك) est toléré pour le singulier neutre ; ne pas
  utiliser le pluriel « كم ».

### 1.7 Sigles et mots latins : ce qui se traduit et ce qui reste latin

**Restent latins** (jamais traduits ni translittérés) : FCFA, XOF, XAF, EUR,
USD, KPI, PDF, CSV, XLSX, DOCX, JSON, HTML, URL, UUID, ID, API, SMS, OTP, SSO,
RLS, IP, CV (voir note), LLM, IA lorsqu'il s'agit du sigle dans un nom propre ou
un code (« N2 », « R0 », « RGPD » reste « RGPD »), TVA (reste « TVA »), EBITDA,
ISO, WhatsApp, e-mail (le mot « e-mail » se traduit « البريد الإلكتروني » ; une
adresse reste latine), identifiants techniques entre guillemets
(« revue_contradictoire »), codes d'exigence (FIN-02, SOC-06, TPS-09).

**Se traduisent** : « IA » (sens général) : « الذكاء الاصطناعي » ; « CV » :
« السيرة الذاتية » ; « RH » : « الموارد البشرية » ; « RGPD » :
« اللائحة العامة لحماية البيانات (RGPD) » à la première occurrence d'un texte
long, sinon « RGPD » ; « TVA » : « ضريبة القيمة المضافة » dans un texte
explicatif, « TVA » dans un libellé court ou un champ ; « KPI » reste « KPI »
mais « indicateur » se traduit « مؤشر » ; « PME » : « المؤسسات الصغيرة
والمتوسطة ».

Sigles internes du produit conservés tels quels : N0 à N4 (niveaux d'autonomie),
R0 à R3 (classes de risque), T1…T4 (trimestres si abrégés), BU.

---

## 2. Lexique métier central

Chaque terme n'a qu'**une** traduction. « À éviter » liste les synonymes
interdits.

### 2.1 Personnes et rôles

| Français | Anglais | Arabe | Note |
| --- | --- | --- | --- |
| cabinet (de conseil) | firm | المكتب | Un seul mot, toujours défini. À éviter : الشركة, المؤسسة, المكتب الاستشاري (long) |
| associé | partner | شريك | Féminin : شريكة non utilisé ; le rôle est neutre. À éviter : مساهم |
| directeur de mission | engagement director | مدير المهمة | Rôle ; validations budgétaires |
| chef de mission | engagement manager | رئيس المهمة | Rôle ; à éviter : قائد المهمة, مسؤول المهمة |
| consultant | consultant | مستشار | Rôle |
| gestionnaire (administratif et financier) | finance and administration manager | المسؤول الإداري والمالي | Libellé du rôle. « gestionnaire » seul : المسؤول الإداري والمالي |
| responsable des ressources | resource manager | مسؤول الموارد | Rôle « ressources » |
| expert métier | subject-matter expert | خبير مجال | À éviter : خبير تقني |
| expert externe | external expert | خبير خارجي | |
| dirigeant client | client executive | المسؤول التنفيذي للعميل | Rôle portail |
| contributeur client | client contributor | مشارك من العميل | Rôle portail ; à éviter : مساهم (actionnaire) |
| investisseur | investor | مستثمر | Rôle portail |
| collaborateur | staff member | موظف | Personne du cabinet (fiche RH) ; pluriel : الموظفون. À éviter : عامل |
| équipe | team | فريق | |
| membre de l'équipe | team member | عضو الفريق | |
| responsable | owner / lead | مسؤول | Pour un « responsable » d'action ou d'élément |
| assigné / affecté | assignee | المكلَّف | Personne à qui une tâche est attribuée |
| auteur | author | المؤلف | Auteur d'une version ou d'un texte |
| demandeur | requester | مقدّم الطلب | |
| approbateur | approver | المعتمِد | Celui qui valide |
| évaluateur | rater | مقيِّم | Pluriel : المقيّمون |
| participant | participant | مشارك | |
| utilisateur | user | مستخدم | |
| contact (du client) | contact | جهة اتصال | |
| personne | person | شخص | |
| client | client | عميل | À éviter : زبون |
| prospect | prospect | عميل محتمل | |
| partenaire | partner (external) | شريك خارجي | Ne pas confondre avec « associé » (شريك) : toujours ajouter « خارجي » |
| bailleur (de fonds) | funder | الجهة المموِّلة | |
| fournisseur | supplier | مورّد | |
| super administrateur (plateforme) | platform super admin | المشرف العام للمنصة | |
| administrateur | administrator | مسؤول النظام | |

### 2.2 Cabinet, organisation, structure

| Français | Anglais | Arabe | Note |
| --- | --- | --- | --- |
| organisation | organisation | منظمة | Entité isolée (tenant) |
| entreprise | company | شركة | Entreprise du client |
| société | company | شركة | Même mot |
| filiale | subsidiary | شركة تابعة | |
| direction | department | إدارة | |
| service (d'une entreprise) | department | قسم | |
| service (offre du produit : « Service 1 »…) | service | خدمة | |
| pratique (du cabinet) | practice | تخصص | « Pratique évaluée » dans la notation : ممارسة (voir 2.6) |
| secteur | sector | قطاع | |
| pays | country | بلد | |
| devise | currency | عملة | |
| siège | headquarters | المقر الرئيسي | |
| compétence | skill | كفاءة | À éviter : مهارة |
| grille de compétences | skills grid | شبكة الكفاءات | |
| profil | profile | ملف التعريف | |
| fiche | record / sheet | بطاقة | Fiche mission : بطاقة المهمة ; fiche collaborateur : بطاقة الموظف |
| annuaire | directory | الدليل | |
| paramètres | settings | الإعدادات | |
| préférences | preferences | التفضيلات | |
| langue | language | اللغة | |
| fuseau horaire | time zone | المنطقة الزمنية | |
| gabarit de CV | CV template | قالب السيرة الذاتية | |
| CV | CV | السيرة الذاتية | Pluriel : السير الذاتية |
| anonymiser | anonymise | إخفاء الهوية | Bouton : إخفاء الهوية ; l'action est irréversible |

### 2.3 Mission et planification

| Français | Anglais | Arabe | Note |
| --- | --- | --- | --- |
| mission | engagement | مهمة | Une prestation vendue à un client. À éviter : مشروع, تكليف. Pluriel de « mission » : المهمات (et non المهام, qui se lit « tâches » : séparation des tâches = فصل المهام) — décision recette R2, 2026-12-09 |
| type de mission | engagement type | نوع المهمة | |
| catalogue des types de missions | engagement catalogue | كتالوج أنواع المهام | |
| fiche mission | engagement record | بطاقة المهمة | |
| lettre de mission | engagement letter | خطاب المهمة | |
| cycle de vie | lifecycle | دورة الحياة | |
| opportunité | opportunity | فرصة | |
| signature | signature | توقيع | |
| démarrage | kick-off | الانطلاق | |
| clôture (de mission) | closure | الإقفال | |
| clôturer | close | إقفال | Mission, période, dossier. À éviter : إنهاء |
| clos / clôturé | closed | مقفل | |
| rouvrir | reopen | إعادة الفتح | |
| phase | phase | مرحلة | |
| lot | work package | حزمة عمل | |
| tâche | task | مهمة فرعية | À éviter : مهمة seul (réservé à « mission ») ; pluriel : المهام الفرعية (jamais « الالمهام », double article) ; « Mes tâches » : مهامي (libellé de page, recette R2) |
| sous-tâche | subtask | مهمة فرعية دنيا | |
| activité (interne) | activity | نشاط | Activité interne : نشاط داخلي |
| jalon | milestone | محطة | Pluriel : محطات. À éviter : معلم (ambigu : « enseignant ») |
| livrable | deliverable | مخرج | Pluriel : المخرجات |
| classe d'un livrable (R0 à R3) | deliverable class | فئة المخرج | |
| planning | schedule | الجدول الزمني | |
| planification | planning | التخطيط | |
| rétro-planning | backward schedule | الجدول الزمني العكسي | |
| échéance | due date | الموعد النهائي | |
| date de début | start date | تاريخ البدء | |
| date de fin | end date | تاريخ الانتهاء | |
| durée | duration | المدة | |
| dépendance | dependency | تبعية | |
| affectation | assignment | تكليف | Attribution d'une personne à une tâche. À éviter : تعيين (nomination) |
| capacité | capacity | الطاقة الاستيعابية | |
| charge | workload | عبء العمل | |
| disponibilité | availability | التوافر | |
| absence | absence | غياب | |
| congé | leave | إجازة | |
| retard | delay | تأخير | « en retard » : متأخر |
| à venir | upcoming | القادمة | |
| avancement | progress | التقدّم | |
| salle de mission | engagement room | غرفة المهمة | |
| journée / jour de travail | working day | يوم عمل | |
| jour budgété | budgeted day | يوم مدرج في الميزانية | |
| copie (d'une mission) | copy | نسخة | Duplication : voir 3.1 |
| modèle (gabarit) | template | قالب | Modèle de mission, de rapport, de CV |
| méthode | methodology | منهجية | « Méthode de la mission » |
| standard (du cabinet) | standard | المعيار | « Standard CabinetPilot » reste latin pour le nom |
| version publiée | published version | نسخة منشورة | |
| rétrospective | retrospective | مراجعة بعدية | |
| retour d'expérience | lessons learned | الدروس المستفادة | |
| base de connaissances | knowledge base | قاعدة المعرفة | |
| méthode de référence | reference methodology | المنهجية المرجعية | |
| amorçage (d'une méthode) | bootstrap | التهيئة الأولية | |

### 2.4 Temps, budget, finance

| Français | Anglais | Arabe | Note |
| --- | --- | --- | --- |
| budget | budget | الميزانية | Toujours « ميزانية ». À éviter : موازنة |
| budget initial | initial budget | الميزانية الأولية | Figé à la signature |
| budget révisé | revised budget | الميزانية المعدّلة | |
| révision du budget | budget revision | مراجعة الميزانية | |
| figé | frozen | مثبّت | « Le budget est figé » : الميزانية مثبّتة |
| version (d'un budget, plan…) | version | نسخة | Pluriel : النسخ. À éviter : إصدار |
| version courante | current version | النسخة الحالية | |
| coût | cost | تكلفة | |
| coût journalier | daily cost | التكلفة اليومية | Donnée financière interne (FIN-02) |
| taux (tarif) | rate | سعر | « taux journalier » : السعر اليومي |
| grille de taux | rate card | جدول الأسعار | |
| taux (pourcentage, ratio) | rate | نسبة | « Taux d'acceptation » : نسبة القبول |
| taux de change | exchange rate | سعر الصرف | |
| marge | margin | هامش | « Marge cible » : الهامش المستهدف |
| marge brute | gross margin | هامش الربح الإجمالي | |
| rentabilité | profitability | الربحية | |
| bilan de rentabilité | profitability review | تقرير الربحية | |
| honoraires | fees | الأتعاب | |
| prix | price | سعر | |
| montant | amount | المبلغ | |
| total | total | الإجمالي | |
| sous-total | subtotal | المجموع الفرعي | |
| facture | invoice | فاتورة | Pluriel : الفواتير |
| avoir | credit note | إشعار دائن | |
| facturation | invoicing | الفوترة | |
| émettre (une facture) | issue | إصدار | |
| solde | balance | الرصيد | |
| soldé | settled | مسدَّد | |
| échu | overdue (due) | مستحق | Facture échue : فاتورة مستحقة السداد |
| relance (de paiement) | payment reminder | تذكير بالسداد | « Relance de niveau {0} » : تذكير من المستوى {0} |
| paiement | payment | دفعة | Ou « سداد » comme action |
| encaissement | receipt | مقبوضات | |
| décaissement | disbursement | مدفوعات | |
| débours | disbursements (expenses) | مصاريف مسترجعة | |
| note de frais | expense report | تقرير المصاريف | |
| frais | expenses | مصاريف | |
| abonnement | subscription | اشتراك | |
| périodicité | frequency | الدورية | |
| feuille de temps | timesheet | سجل الأوقات | À éviter : ورقة الدوام |
| saisie des temps | time entry | تسجيل الأوقات | |
| temps (saisi) | time entry | قيد وقت | |
| heures | hours | ساعات | |
| temps prévu | planned time | الوقت المخطط | |
| réalisé | actual | الفعلي | Opposé de « prévu » : المخطط |
| prévu | planned | المخطط | |
| écart | variance | الفارق | |
| période (de temps) | period | فترة | |
| période clôturée | closed period | فترة مقفلة | Verrouillée : même mot (مقفلة) |
| verrouillé | locked | مقفل | |
| déverrouiller | unlock | فتح القفل | |
| correction (tracée) | correction | تصحيح | |
| validation | approval | اعتماد | Validation d'un contenu, d'un temps, d'une facture |
| approbation | approval | موافقة | Seulement quand la source dit « approuver » |
| chiffre d'affaires | revenue | رقم الأعمال | |
| bénéfice | profit | ربح | |
| résultat net | net income | صافي الدخل | |
| charges | expenses (costs) | الأعباء | |
| trésorerie | cash | السيولة النقدية | |
| prévision de trésorerie | cash forecast | توقعات السيولة النقدية | |
| point mort | break-even | نقطة التعادل | |
| plan de financement | financing plan | خطة التمويل | |
| covenant | covenant | التعهدات المالية | Singulier : تعهّد مالي |
| plancher | floor | الحد الأدنى | |
| plafond | ceiling / cap | الحد الأقصى | |
| ratio | ratio | نسبة | « ratios financiers » : النسب المالية |
| exercice (financier) | fiscal year | السنة المالية | |
| arrêté (date d'arrêté) | cut-off date | تاريخ الإقفال | |
| états financiers | financial statements | القوائم المالية | |
| rapport d'état financier | financial statement report | تقرير القوائم المالية | |
| bilan (comptable) | balance sheet | الميزانية العمومية | Uniquement quand il s'agit de la comptabilité du client |
| compte de résultat | income statement | قائمة الدخل | |
| flux de trésorerie | cash flow | التدفقات النقدية | |
| fonds de roulement | working capital | رأس المال العامل | |
| endettement | debt | المديونية | |
| levier financier | financial leverage | الرافعة المالية | |
| modèle financier | financial model | النموذج المالي | |
| devise du cabinet | firm currency | عملة المكتب | |
| TVA | VAT | TVA | Voir 1.7 |

### 2.5 Commercial et appels d'offres

| Français | Anglais | Arabe | Note |
| --- | --- | --- | --- |
| proposition commerciale | proposal | عرض تجاري | |
| offre | offer / bid | عرض | |
| appel d'offres | tender | مناقصة | À éviter : طلب عروض |
| avis (d'appel d'offres) | notice | إعلان | |
| veille (des appels d'offres) | monitoring | رصد المناقصات | |
| réponse (à un appel d'offres) | response | الرد | |
| matrice de conformité | compliance matrix | مصفوفة المطابقة | |
| exigence | requirement | متطلب | « Exigence obligatoire » : متطلب إلزامي |
| clause | clause | بند | |
| règlement | rules | اللائحة | |
| termes de référence | terms of reference | الشروط المرجعية | |
| mots-clés | keywords | الكلمات المفتاحية | |
| score (de rapprochement) | match score | درجة المطابقة | |
| rapprochement | matching | المطابقة | |
| adéquation | fit | الملاءمة | |
| opportunité commerciale | lead | فرصة تجارية | |
| pipeline | pipeline | مسار المبيعات | |
| contrat | contract | عقد | |
| devis | quote | عرض سعر | |
| signature (demande de) | signature request | طلب توقيع | |
| dépôt (d'un dossier) | submission | الإيداع | |
| date limite | deadline | الموعد النهائي | Même mot que « échéance » |
| bon de commande | purchase order | أمر شراء | |
| référence | reference | المرجع | |
| références clients | track record | المراجع | |
| gagné / perdu | won / lost | رابح / خاسر | |

### 2.6 Services de conseil (V2) : notation, due diligence, plan, KPI, redressement

| Français | Anglais | Arabe | Note |
| --- | --- | --- | --- |
| notation (service 1) | rating | التصنيف | À éviter : التنقيط, التقييم |
| compétitivité | competitiveness | القدرة التنافسية | |
| excellence opérationnelle | operational excellence | التميّز التشغيلي | |
| évaluation | assessment | التقييم | |
| dimension | dimension | بُعد | Pluriel : الأبعاد ; voyelle de « بُعد » facultative |
| pratique (évaluée) | practice | ممارسة | |
| item (d'une banque) | item | عنصر | « Banque d'items » : بنك العناصر |
| questionnaire | questionnaire | استبيان | |
| question | question | سؤال | |
| réponse | answer | إجابة | |
| jeu de réponses | response set | مجموعة إجابات | |
| ancrage (comportemental) | behavioural anchor | مرجع سلوكي | |
| comportement observable | observable behaviour | سلوك قابل للملاحظة | |
| échelle | scale | مقياس | |
| niveau | level | مستوى | |
| note / score | score | درجة | |
| cotation | rating (by a rater) | تقدير | « coter » : تقدير |
| calibration | calibration | معايرة | |
| session (de calibration) | session | جلسة | |
| cas (type) | case | حالة | « Cas type » : حالة نموذجية |
| tolérance d'accord | agreement tolerance | هامش الاتفاق | |
| à l'aveugle | blind | دون اطلاع | |
| indice de confiance | confidence index | مؤشر الثقة | |
| benchmark | benchmark | مقارنة مرجعية | |
| observatoire | observatory | المرصد | |
| voyant (rouge, orange, vert) | traffic light | إشارة لونية | |
| diagnostic | diagnostic | تشخيص | |
| due diligence | due diligence | العناية الواجبة | Terme juridique et financier |
| chaîne de valeur | value chain | سلسلة القيمة | |
| plan stratégique | strategic plan | الخطة الاستراتيجية | |
| plan opérationnel | operational plan | الخطة التشغيلية | |
| orientation stratégique | strategic orientation | التوجّه الاستراتيجي | |
| initiative | initiative | مبادرة | |
| objectif | objective | هدف | |
| résultat clé | key result | نتيجة رئيسية | |
| hypothèse | assumption | فرضية | |
| scénario | scenario | سيناريو | |
| simulation | simulation | محاكاة | |
| sensibilité | sensitivity | الحساسية | |
| arbitrage | trade-off decision | المفاضلة | |
| atelier | workshop | ورشة عمل | |
| tableau de bord | dashboard | لوحة المتابعة | |
| indicateur | indicator | مؤشر | |
| KPI | KPI | KPI | Conservé ; « indicateur de performance » : مؤشر أداء |
| arbre d'indicateurs | KPI tree | شجرة المؤشرات | |
| cible | target | المستهدف | |
| seuil | threshold | العتبة | |
| alerte | alert | تنبيه | |
| tendance | trend | الاتجاه | |
| synthèse | summary | ملخص | |
| constat | finding | ملاحظة | |
| gravité | severity | الخطورة | |
| preuve | evidence | دليل | « Registre des preuves » : سجل الأدلة |
| recommandation | recommendation | توصية | |
| action | action | إجراء | |
| plan d'action | action plan | خطة العمل | |
| quick win | quick win | مكسب سريع | |
| redressement | turnaround | التعافي | À éviter : الإنقاذ (insolvabilité), التصحيح |
| dossier de redressement | turnaround file | ملف التعافي | |
| plan de redressement | turnaround plan | خطة التعافي | |
| levier (de redressement) | lever | رافعة | Au pluriel : رافعات ; ne pas confondre avec « effet de levier » |
| restructuration | restructuring | إعادة الهيكلة | |
| mise à niveau | upgrade programme | التأهيل | |
| urgence | urgency | الاستعجال | |
| questionnaire d'urgence | urgency questionnaire | استبيان الاستعجال | |
| cause racine | root cause | السبب الجذري | |
| cartographie des causes | root-cause map | خريطة الأسباب | |
| suivi (post-mission) | follow-up | المتابعة | « Suivi post-mission » : المتابعة بعد المهمة |
| bilan de clôture | closure review | حصيلة الإقفال | Validée par le directeur |
| facteur | factor | عامل | |
| difficulté financière | financial distress | الصعوبة المالية | |
| incident de paiement | payment incident | حادثة سداد | |
| semaine en tension | strained week | أسبوع ضاغط | |
| solde minimum prévu | forecast minimum balance | الحد الأدنى المتوقع للرصيد | |
| demande de documents | document request | طلب مستندات | |
| pièce (demandée) | document | مستند | Pièce déposée par le client |
| fait (d'un dossier) | fact | واقعة | |
| contribution | contribution | مساهمة | |
| brief | brief | الموجز | Document de synthèse court |
| rapport | report | تقرير | |
| rapport hebdomadaire | weekly report | التقرير الأسبوعي | |
| faits saillants | highlights | أبرز النقاط | |
| copilote | copilot | المساعد الذكي | |

### 2.7 IA et automatisation

| Français | Anglais | Arabe | Note |
| --- | --- | --- | --- |
| intelligence artificielle (IA) | AI | الذكاء الاصطناعي | |
| IA | AI | الذكاء الاصطناعي | Sauf sigle dans un code |
| agent (IA) | agent | وكيل | « Agent IA » : وكيل ذكاء اصطناعي |
| agent contradicteur | adversarial agent | الوكيل المعارِض | |
| modèle (IA, LLM) | model | نموذج | Modèle de langage : نموذج لغوي |
| prompt | prompt | Prompt | Conservé en latin |
| brouillon IA | AI draft | مسودة الذكاء الاصطناعي | |
| proposition de l'IA | AI suggestion | اقتراح الذكاء الاصطناعي | |
| généré par l'IA | AI-generated | منشأ بالذكاء الاصطناعي | |
| clé API | API key | مفتاح API | |
| fournisseur (de modèles) | provider | المزوّد | |
| brique | building block | وحدة | « Brique {0} » : الوحدة {0} |
| autonomie | autonomy | الاستقلالية | |
| niveau d'autonomie | autonomy level | مستوى الاستقلالية | Niveaux « N0 » à « N4 » conservés |
| promotion (d'un niveau) | promotion | ترقية | |
| rétrogradation | demotion | خفض المستوى | |
| éligibilité | eligibility | الأهلية | |
| plafond appliqué | applied cap | الحد المطبّق | |
| coupe-circuit | kill switch | قاطع الطوارئ | |
| exécution | run | تنفيذ | |
| exécution automatique | automatic run | تنفيذ تلقائي | |
| automatisation | automation | الأتمتة | |
| incident | incident | حادثة | |
| incident majeur | major incident | حادثة جسيمة | |
| incident mineur | minor incident | حادثة ثانوية | |
| taux d'acceptation | acceptance rate | نسبة القبول | |
| évaluation de non-régression | non-regression evaluation | تقييم عدم التراجع | |
| jeu d'essai | test set | مجموعة اختبار | |
| classe (R0 à R3) | class | فئة | |
| relecture | review | مراجعة | |
| revue contradictoire | adversarial review | مراجعة معارِضة | |
| contenu | content | محتوى | |
| statut | status | الحالة | |
| brouillon | draft | مسودة | |
| modifié (statut) | edited | معدَّل | Avec shadda ; ne pas confondre avec « معدل » |
| validé (statut) | approved | معتمد | |
| rejeté | rejected | مرفوض | |
| accepté | accepted | مقبول | |
| accepté sous réserve | accepted with reservations | مقبول بتحفظ | |
| historique | history | السجل | |
| non vérifié | unverified | غير موثّق | |
| acquitter (une alerte) | acknowledge | إقرار | |
| relu | reviewed | تمت مراجعته | |

### 2.8 Gouvernance, sécurité, plateforme

| Français | Anglais | Arabe | Note |
| --- | --- | --- | --- |
| plateforme | platform | المنصة | |
| console plateforme | platform console | لوحة إدارة المنصة | |
| tenant / cabinet isolé | tenant | مستأجر | Ne pas utiliser ; dire « المكتب » |
| rôle | role | دور | |
| droit / permission | permission | صلاحية | |
| autorisation | authorisation | إذن | |
| accès | access | الوصول | |
| invitation | invitation | دعوة | |
| inviter | invite | دعوة | |
| compte | account | حساب | |
| profil utilisateur | user profile | ملف المستخدم | |
| mot de passe | password | كلمة المرور | |
| identifiant | login / identifier | معرّف | Pour un login : اسم المستخدم |
| double authentification | two-factor authentication | المصادقة الثنائية | |
| code de vérification | verification code | رمز التحقق | |
| jeton | token | رمز | |
| session (de connexion) | login session | جلسة | |
| connexion | login | تسجيل الدخول | Voir 3.1 |
| sécurité | security | الأمان | |
| confidentialité | privacy | الخصوصية | |
| confidentiel | confidential | سري | |
| données | data | بيانات | |
| donnée financière | financial data | بيانات مالية | |
| journal d'audit | audit log | سجل التدقيق | |
| traçabilité | traceability | التتبّع | |
| audit | audit | تدقيق | |
| conformité | compliance | الامتثال | |
| notification | notification | إشعار | |
| canal | channel | قناة | |
| e-mail | e-mail | البريد الإلكتروني | |
| message | message | رسالة | |
| commentaire | comment | تعليق | |
| pièce jointe | attachment | مرفق | |
| document | document | مستند | |
| fichier | file | ملف | Un fichier téléversé ; voir « dossier » ci-dessous |
| dossier (client, mission, revue) | file (case) | ملف | Même mot que « fichier » : lever l'ambiguïté par le complément (« ملف العميل ») |
| dossier (répertoire) | folder | مجلد | |
| import | import | استيراد | |
| export | export | تصدير | |
| démonstration | demo | العرض التجريبي | « Cabinet de démonstration » : مكتب تجريبي |
| environnement de test | test environment | بيئة الاختبار | |
| production | production | الإنتاج | |
| développement | development | التطوير | |
| lecture seule | read-only | للقراءة فقط | |
| portail client | client portal | بوابة العميل | À éviter : مدخل العميل |
| espace client | client area | مساحة العميل | |
| dépôt (de document par le client) | upload | إيداع | |
| accusé de réception | acknowledgement | إشعار الاستلام | |
| liste blanche | allowlist | القائمة المسموحة | |
| actif / inactif | active / inactive | نشط / غير نشط | |
| désactivé | disabled | معطّل | |
| activé | enabled | مفعّل | |
| version de référence | reference version | النسخة المرجعية | |
| différence | diff | الفرق | |
| décision | decision | قرار | |
| motif | reason | السبب | « Motif » comme champ de justification : السبب (champ) |
| justification | justification | تبرير | |
| objet | subject | الموضوع | |
| description | description | الوصف | |
| libellé | label | التسمية | |
| intitulé | title | العنوان | |
| titre | title | العنوان | |
| code | code | الرمز | Code d'un item, d'une règle : الرمز |
| identifiant (technique) | identifier | المعرّف | |
| règle | rule | قاعدة | |
| règle de contexte | context rule | قاعدة السياق | |
| contexte | context | السياق | |
| paramètre | parameter | معلمة | |
| option | option | خيار | |
| champ | field | حقل | |
| formulaire | form | نموذج | |
| tableau | table | جدول | |
| ligne | row / line | سطر | |
| colonne | column | عمود | |
| liste | list | قائمة | |
| menu | menu | قائمة | |
| page | page | صفحة | |
| onglet | tab | تبويب | |
| fenêtre (de dialogue) | dialog | نافذة | |
| bouton | button | زر | |
| catégorie | category | فئة | |
| type | type | النوع | |
| étiquette | tag | وسم | |
| favori | favourite | مفضّل | |
| tâche planifiée | scheduled job | مهمة مجدولة | |
| file d'attente | queue | قائمة الانتظار | |

---

## 3. Vocabulaire d'interface

### 3.1 Boutons et actions (masdar, sans article)

| Français | Anglais | Arabe | Note |
| --- | --- | --- | --- |
| Enregistrer | Save | حفظ | |
| Enregistrer et continuer | Save and continue | حفظ ومتابعة | |
| Annuler | Cancel | إلغاء | Aussi « annuler une action » |
| Supprimer | Delete | حذف | À éviter : مسح |
| Retirer | Remove | إزالة | Retirer d'une liste sans détruire |
| Fermer | Close | إغلاق | Dialogue, panneau |
| Clôturer | Close (a record) | إقفال | Mission, période, dossier |
| Rechercher | Search | بحث | |
| Retour | Back | رجوع | |
| Suivant | Next | التالي | |
| Précédent | Previous | السابق | |
| Valider | Approve | اعتماد | |
| Confirmer | Confirm | تأكيد | |
| Rejeter | Reject | رفض | |
| Refuser | Decline | رفض | |
| Accepter | Accept | قبول | |
| Approuver | Approve (formal) | موافقة | |
| Envoyer | Send | إرسال | |
| Soumettre | Submit | تقديم | |
| Télécharger | Download | تنزيل | |
| Téléverser | Upload | رفع | |
| Exporter | Export | تصدير | |
| Importer | Import | استيراد | |
| Ajouter | Add | إضافة | |
| Créer | Create | إنشاء | |
| Nouveau / Nouvelle | New | جديد | |
| Modifier | Edit | تعديل | |
| Mettre à jour | Update | تحديث | |
| Dupliquer | Duplicate | تكرار | |
| Copier | Copy | نسخ | |
| Coller | Paste | لصق | |
| Archiver | Archive | أرشفة | |
| Restaurer | Restore | استعادة | |
| Désarchiver | Unarchive | إلغاء الأرشفة | |
| Filtrer | Filter | تصفية | |
| Trier | Sort | ترتيب | |
| Réinitialiser | Reset | إعادة التعيين | |
| Actualiser | Refresh | تحديث | Même mot que « mettre à jour » : acceptable, contextes distincts |
| Charger plus | Load more | تحميل المزيد | |
| Voir | View | عرض | |
| Voir le détail | View details | عرض التفاصيل | |
| Afficher | Show | إظهار | |
| Masquer | Hide | إخفاء | |
| Ouvrir | Open | فتح | |
| Rouvrir | Reopen | إعادة الفتح | |
| Se connecter | Sign in | تسجيل الدخول | |
| Se déconnecter | Sign out | تسجيل الخروج | |
| Réessayer | Retry | إعادة المحاولة | |
| Continuer | Continue | متابعة | |
| Terminer | Finish | إنهاء | |
| Commencer | Start | بدء | |
| Lancer | Run / Start | تشغيل | |
| Relancer (ré-exécuter) | Re-run | إعادة التشغيل | |
| Relancer (rappel au client) | Send reminder | إرسال تذكير | |
| Arrêter | Stop | إيقاف | |
| Mettre en pause | Pause | إيقاف مؤقت | |
| Reprendre | Resume | استئناف | |
| Activer | Enable | تفعيل | |
| Désactiver | Disable | تعطيل | |
| Générer | Generate | إنشاء | |
| Régénérer | Regenerate | إعادة الإنشاء | |
| Calculer | Calculate | احتساب | |
| Recalculer | Recalculate | إعادة الاحتساب | |
| Simuler | Simulate | محاكاة | |
| Comparer | Compare | مقارنة | |
| Analyser | Analyse | تحليل | |
| Imprimer | Print | طباعة | |
| Partager | Share | مشاركة | |
| Publier | Publish | نشر | |
| Signer | Sign | توقيع | |
| Assigner / Affecter | Assign | تكليف | |
| Inviter | Invite | دعوة | |
| Joindre | Attach | إرفاق | |
| Déposer | Upload (client) | إيداع | |
| Lier | Link | ربط | |
| Délier | Unlink | فصل الربط | |
| Déclarer | Declare | إعلان | |
| Signaler | Report | إبلاغ | |
| Choisir | Choose (button) | اختيار | |
| Sélectionner | Select | تحديد | |
| Tout sélectionner | Select all | تحديد الكل | |
| Réaliser (un jalon) | Complete | إنجاز | |
| Reporter (un jalon) | Postpone | تأجيل | |
| Réexaminer | Re-examine | إعادة الفحص | |
| Promouvoir | Promote | ترقية | |
| Accorder | Grant | منح | |
| Révoquer | Revoke | سحب | |
| Lever (un blocage) | Lift | رفع | « Lever le coupe-circuit » : رفع قاطع الطوارئ |
| Couper (l'exécution) | Cut | إيقاف | « Couper l'exécution N4 » : إيقاف تنفيذ N4 |
| Appliquer | Apply | تطبيق | |
| Migrer | Migrate | ترحيل | |
| Préparer | Prepare | تحضير | |
| Collecter | Collect | جمع | |
| Fusionner | Merge | دمج | |
| Retirer le filtre | Clear filter | مسح التصفية | |
| Tout effacer | Clear all | مسح الكل | |
| Aide | Help | مساعدة | |
| Plus d'actions | More actions | مزيد من الإجراءات | |

### 3.2 États et statuts

| Français | Anglais | Arabe | Note |
| --- | --- | --- | --- |
| Chargement… | Loading… | جارٍ التحميل… | |
| Enregistrement… | Saving… | جارٍ الحفظ… | |
| Envoi… | Sending… | جارٍ الإرسال… | |
| Calcul… | Calculating… | جارٍ الاحتساب… | |
| Génération… | Generating… | جارٍ الإنشاء… | |
| Aucun résultat | No results | لا توجد نتائج | |
| Aucun élément | No items | لا توجد عناصر | |
| Aucune donnée | No data | لا توجد بيانات | |
| Aucun événement | No events | لا توجد أحداث | |
| Erreur | Error | خطأ | |
| Avertissement | Warning | تحذير | |
| Information | Info | معلومة | |
| Réussi | Success | ناجح | Adjectif d'état. Message « a réussi » : نجحت العملية |
| Échoué | Failed | فاشل | Message « a échoué » : فشلت العملية ; titre « Échec » : فشل |
| En cours | In progress | قيد التنفيذ | |
| En attente | Pending | قيد الانتظار | |
| Terminé | Done | مكتمل | |
| Terminé(e) (action) | Completed | تم الإنجاز | |
| Actif | Active | نشط | |
| Inactif | Inactive | غير نشط | |
| Archivé | Archived | مؤرشف | |
| Brouillon | Draft | مسودة | |
| Publié | Published | منشور | |
| Validé | Approved | معتمد | |
| Rejeté | Rejected | مرفوض | |
| Accepté | Accepted | مقبول | |
| Envoyé | Sent | مُرسل | |
| Reçu | Received | مستلم | |
| Signé | Signed | موقّع | |
| Clos | Closed | مقفل | |
| Ouvert | Open | مفتوح | |
| En retard | Late | متأخر | |
| Dépassé | Overdue | تجاوز الموعد | |
| À venir | Upcoming | قادم | |
| Réalisé | Done (actual) | منجز | |
| Atteint | Achieved | محقق | |
| Respecté | Met | ملتزَم به | Covenant respecté : تعهّد ملتزم به |
| Non respecté | Not met | غير ملتزَم به | |
| Majeur | Major | جسيم | |
| Mineur | Minor | ثانوي | |
| Critique | Critical | حرج | |
| Faible | Low | منخفض | |
| Moyen | Medium | متوسط | |
| Élevé | High | مرتفع | |
| Obligatoire | Required | إلزامي | |
| Facultatif | Optional | اختياري | |
| Inconnu | Unknown | غير معروف | |
| Non défini | Not set | غير محدد | |
| Sans objet | Not applicable | لا ينطبق | |
| Complet | Complete | مكتمل | |
| Incomplet | Incomplete | غير مكتمل | |
| Définitif | Final | نهائي | |
| Provisoire | Provisional | مؤقت | |
| Automatique | Automatic | تلقائي | |
| Manuel | Manual | يدوي | |
| Courant | Current | الحالي | |
| Autre | Other | أخرى | Genre du nom concerné ; défaut « آخر » |
| Tous / Toutes | All | الكل | « Tous les clients » : جميع العملاء |
| Aucun / Aucune | None | لا شيء | |
| Oui | Yes | نعم | |
| Non | No | لا | |

### 3.3 Libellés d'interface fréquents

| Français | Anglais | Arabe | Note |
| --- | --- | --- | --- |
| Tableau de bord (page d'accueil) | Dashboard | لوحة التحكم | Distinct de « لوحة المتابعة » (KPI) |
| Accueil | Home | الرئيسية | |
| Retour au tableau de bord | Back to dashboard | الرجوع إلى لوحة التحكم | |
| Détail | Detail | التفاصيل | |
| Détails | Details | التفاصيل | |
| Résumé | Summary | الملخص | |
| Historique | History | السجل | |
| Activité | Activity | النشاط | |
| Vue d'ensemble | Overview | نظرة عامة | |
| Liste | List | القائمة | |
| Recherche | Search | البحث | |
| Filtres | Filters | عوامل التصفية | |
| Tri | Sort | الترتيب | |
| Page {0} sur {1} | Page {0} of {1} | الصفحة {0} من {1} | |
| {0} sur {1} | {0} of {1} | {0} من {1} | |
| Date | Date | التاريخ | |
| Heure | Time | الوقت | |
| Nom | Name | الاسم | |
| Prénom | First name | الاسم الأول | |
| Nom de famille | Last name | اسم العائلة | |
| Adresse e-mail | Email address | عنوان البريد الإلكتروني | |
| Téléphone | Phone | الهاتف | |
| Adresse | Address | العنوان | |
| Pays (code) | Country (code) | البلد (الرمز) | |
| Notes | Notes | ملاحظات | |
| Progression | Progress | التقدّم | |
| Responsable | Owner | المسؤول | |
| Créé le | Created on | تاريخ الإنشاء | |
| Modifié le | Modified on | تاريخ التعديل | |
| Créé par | Created by | أُنشئ بواسطة | Invariable (pas d'accord de genre) |
| Modifié par | Modified by | عُدِّل بواسطة | Invariable |
| Validé par | Approved by | اعتُمد بواسطة | Invariable |
| Depuis le | Since | منذ | |
| Jusqu'au | Until | حتى | |
| Du … au … | From … to … | من … إلى … | |
| Aujourd'hui | Today | اليوم | |
| Hier | Yesterday | أمس | |
| Demain | Tomorrow | غدًا | |
| Maintenant | Now | الآن | |
| À jour | Up to date | محدّث | |
| Obsolète | Out of date | قديم | |
| Aperçu | Preview | معاينة | |
| Brouillon créé : ouverture de l'item. | Draft created: opening the item. | تم إنشاء المسودة، جارٍ فتح العنصر. | Modèle de message de réussite avec action suivante |

### 3.4 Messages génériques d'erreur et de refus

| Français | Anglais | Arabe | Note |
| --- | --- | --- | --- |
| Accès refusé | Access denied | الوصول مرفوض | |
| Erreur 403 | Error 403 | الخطأ 403 | |
| Erreur 404 | Error 404 | الخطأ 404 | |
| Introuvable | Not found | غير موجود | |
| Page introuvable | Page not found | الصفحة غير موجودة | |
| Données invalides | Invalid data | بيانات غير صالحة | |
| Valeur invalide | Invalid value | قيمة غير صالحة | |
| Connexion requise | Sign-in required | يلزم تسجيل الدخول | |
| Session expirée | Session expired | انتهت الجلسة | |
| Action non autorisée | Action not allowed | الإجراء غير مسموح | |
| Action réservée à un associé. | Action reserved to a partner. | هذا الإجراء مخصص للشريك فقط. | |
| Action irréversible | Irreversible action | إجراء لا رجعة فيه | |
| Cette action est définitive. | This action is permanent. | هذا الإجراء نهائي. | |
| Une erreur est survenue. | An error occurred. | حدث خطأ. | |
| Réessayez plus tard. | Try again later. | أعد المحاولة لاحقًا. | |
| réessayez plus tard | try again later | أعد المحاولة لاحقًا | Dans une phrase : « : أعد المحاولة لاحقًا » |
| Le serveur n'a pas répondu à temps. | The server did not respond in time. | لم يستجب الخادم في الوقت المناسب. | |
| Vérifiez votre réseau. | Check your network. | تحقق من الشبكة. | |
| Impossible d'enregistrer. | Unable to save. | تعذّر الحفظ. | |
| Impossible de charger les données. | Unable to load the data. | تعذّر تحميل البيانات. | |
| Ce champ est obligatoire. | This field is required. | هذا الحقل إلزامي. | |
| La description est obligatoire. | Description is required. | الوصف إلزامي. | Gabarit : « X est obligatoire » : X إلزامي |
| Choisissez … | Choose … | اختر … | |
| Indiquez … | Enter … | أدخل … | « Indiquez la date » : أدخل التاريخ |
| Précisez … | Specify … | حدّد … | |
| Saisissez … | Enter … | أدخل … | |
| Renseignez … | Fill in … | أدخل … | |
| Ajoutez au moins une cause. | Add at least one cause. | أضف سببًا واحدًا على الأقل. | |
| Au moins {0} … | At least {0} … | {0} على الأقل … | |
| Au plus {0} … | At most {0} … | الحد الأقصى: {0} … | Voir 1.6 |
| Le commentaire ne doit pas dépasser {0} caractères. | Comment must not exceed {0} characters. | يجب ألا يتجاوز التعليق {0} حرف. | Placeholder : « {0} حرف » sans tanwin ni accord |
| … est introuvable ou ne vous est plus accessible. | … is not found or no longer accessible. | … غير موجود أو لم يعد متاحًا. | |
| Votre rôle ne vous permet pas … | Your role does not allow you to … | لا يسمح دورك بـ … | Pas de « لا يسمح لك » (adresse directe) |
| Plus aucun … ne peut être … | No more … can be … | لم يعد ممكنًا … | |
| Réservé à … | Reserved to … | مخصص لـ … | |
| Inconnu(e) | Unknown | غير معروف / غير معروفة | Accord avec le nom ; sinon « غير معروف » |
| Déjà … | Already … | سبق … | « La campagne est déjà close » : الحملة مقفلة بالفعل |
| Trop de requêtes. | Too many requests. | عدد الطلبات أكبر من المسموح. | |
| Limite atteinte : réessayez plus tard. | Limit reached: try again later. | بلغ الحد المسموح: أعد المحاولة لاحقًا. | |

### 3.5 Jours, mois, périodes, unités

| Français | Anglais | Arabe | Note |
| --- | --- | --- | --- |
| lundi | Monday | الاثنين | |
| mardi | Tuesday | الثلاثاء | |
| mercredi | Wednesday | الأربعاء | |
| jeudi | Thursday | الخميس | |
| vendredi | Friday | الجمعة | |
| samedi | Saturday | السبت | |
| dimanche | Sunday | الأحد | |
| janvier | January | يناير | Noms grégoriens standard (pas « جانفي ») |
| février | February | فبراير | |
| mars | March | مارس | |
| avril | April | أبريل | |
| mai | May | مايو | |
| juin | June | يونيو | |
| juillet | July | يوليو | |
| août | August | أغسطس | |
| septembre | September | سبتمبر | |
| octobre | October | أكتوبر | |
| novembre | November | نوفمبر | |
| décembre | December | ديسمبر | |
| jour | day | يوم | Pluriel : أيام ; abréviation « j » conservée |
| semaine | week | أسبوع | Pluriel : أسابيع |
| mois | month | شهر | Pluriel : أشهر |
| trimestre | quarter | ربع سنة | Abrégé « T1 » conservé ; forme complète : الربع الأول |
| semestre | half-year | نصف سنة | |
| année / an | year | سنة | Pluriel : سنوات |
| heure | hour | ساعة | Pluriel : ساعات ; abréviation « h » conservée |
| minute | minute | دقيقة | Pluriel : دقائق |
| seconde | second | ثانية | Pluriel : ثوانٍ |
| jours ouvrés | working days | أيام العمل | |
| quotidien | daily | يومي | |
| hebdomadaire | weekly | أسبوعي | |
| mensuel | monthly | شهري | |
| trimestriel | quarterly | ربع سنوي | |
| annuel | yearly | سنوي | |
| exercice | fiscal year | السنة المالية | |
| mois courant | current month | الشهر الحالي | |
| mois partiel | partial month | شهر جزئي | |
| semaine précédente | previous week | الأسبوع السابق | |
| premier jour du mois | first day of month | أول يوم في الشهر | |
| point de pourcentage | percentage point | نقطة مئوية | |
| pourcentage | percentage | نسبة مئوية | |
| au plus / au moins | at most / at least | الحد الأقصى / الحد الأدنى | |
| caractères | characters | حرف | « 2 000 caractères au plus » : « 2 000 حرف كحد أقصى ». Écrire « {0} حرف » (sans tanwin) quand le nombre est un placeholder |
| Mo / Ko | MB / KB | Mo / Ko | **Conserver exactement** tel quel dans la source ; ne pas convertir en MB / KB ni en « ميغابايت » |
| octets | bytes | بايت | |

---

## 4. Gabarits de phrases récurrents

| Français | Arabe retenu |
| --- | --- |
| Aucun(e) X pour l'instant. | لا يوجد X حتى الآن. / لا توجد X حتى الآن. |
| Aucun(e) X pour cette mission. | لا يوجد X لهذه المهمة. |
| X n'a pas pu être chargé(e). | تعذّر تحميل X. |
| X n'a pas pu être enregistré(e). | تعذّر حفظ X. |
| Chargement de X… | جارٍ تحميل X… |
| X enregistré(e). | تم حفظ X. |
| X créé(e). | تم إنشاء X. |
| X supprimé(e). | تم حذف X. |
| Supprimer X ? | حذف X؟ |
| Supprimer ce brouillon et ses pièces ? Cette action est définitive. | حذف هذه المسودة ومستنداتها؟ هذا الإجراء نهائي. |
| Voulez-vous … ? | **ne pas traduire littéralement** ; utiliser le masdar + « ؟ » |
| X est obligatoire. | X إلزامي. |
| Au moins {0} X. | {0} على الأقل: X (reformuler : « يلزم {0} X على الأقل ») |
| Au plus {0} X par {1} minutes : réessayez plus tard. | الحد الأقصى {0} X كل {1} دقيقة: أعد المحاولة لاحقًا. |
| Ex. … | مثال: … |
| (facultatif) | (اختياري) |
| (obligatoire) | (إلزامي) |
| Pas encore de X. | لا يوجد X بعد. |
| Seuls les {0} X les plus récents sont affichés. | تظهر أحدث {0} X فقط. |
| X depuis le {0} | X منذ {0} |
| Version {0} | النسخة {0} |
| Brique {0} | الوحدة {0} |
| Mission {0} | المهمة {0} |
| Niveau {0} sur {1} | المستوى {0} من {1} |
| {0} sur {1} parcourus | تم تصفح {0} من {1} |
| Version {0}, début le {1} | النسخة {0}، تبدأ في {1} |
| Pour des raisons de sécurité … | لأسباب أمنية … |
| Contactez un associé. | تواصل مع شريك في المكتب. |
| Demandez à un associé de votre cabinet de modifier vos droits. | اطلب من أحد الشركاء في المكتب تعديل صلاحياتك. |
| Le dossier est clos : il est en lecture seule. | الملف مقفل: للقراءة فقط. |
| La mission est clôturée. | المهمة مقفلة. |

---

## 5. Pièges de bidirectionnel (bidi) et de typographie

### 5.1 Texte mixte arabe / latin

- Garder l'**ordre logique** : taper le texte comme on le lit, de droite à
  gauche pour l'arabe, sans réordonner manuellement les éléments latins.
- **Interdit d'insérer** des marques de direction (LRM U+200E, RLM U+200F,
  LRE/RLE/PDF U+202A-202E, isolats U+2066-2069), sauf cas listés en 5.3. Le
  rendu est géré par `dir="rtl"` sur `<html>` et par le navigateur.
- Jamais de caractères de contrôle ni d'espaces insécables inutiles ; conserver
  les espaces insécables de la source uniquement avant `%` ou une unité.

### 5.2 Placeholders, sigles et codes au milieu d'une phrase arabe

- `{0}`, `{1}`, … : conserver **exactement**, avec accolades et chiffre latin,
  entourés d'espaces, y compris au début ou à la fin du texte. Ne jamais les
  traduire, ni mettre de chiffres arabo-indiens.
- Un placeholder suivi d'un signe de ponctuation final : conserver la
  ponctuation après lui (« … {0}. »). La ponctuation est déjà RTL ; elle ne
  doit pas être déplacée.
- Un nombre latin suivi d'un mot arabe : « 12 مهمة », « 30 ثانية ».
- **Sigles latins collés à des particules arabes** : ne jamais coller un préfixe
  proclitique (« ل », « ب », « ك », « و », « ال ») à un mot ou sigle latin. Deux
  solutions autorisées, dans cet ordre de préférence :
  1. **reformuler** pour que le sigle suive un mot arabe séparé (« عبر ملف
     PDF » plutôt que « بـPDF » ; « مؤشرات KPI » plutôt que « الـKPI » ;
     « تصدير إلى ملف CSV ») ;
  2. à défaut, séparer le proclitique par une **espace** (« و KPI »,
     « في API »), en préférant les prépositions autonomes (في, من, إلى, عبر,
     على, مع) aux proclitiques « ب », « ل », « ك ».
  Pas de tiret ni de tatweel ni de « ـ » avant un sigle latin.
- Conjonction « et » entre deux sigles latins : « و » séparé : « PDF و CSV ».
- Pas de parenthèse orpheline : une parenthèse ouvrante dans la source doit être
  fermée au même endroit logique dans la traduction ; le moteur de rendu
  inverse les parenthèses en RTL automatiquement, **ne pas** les inverser à la
  main.

### 5.3 Quand un LRM est toléré

Seulement pour un texte entièrement latin placé en début ou fin de ligne arabe
et qui perturbe la ponctuation voisine (cas rare, ex. un code se terminant par
un point). Signaler la ligne au chef de lot plutôt que d'ajouter la marque soi-
même.

### 5.4 Flèches et symboles directionnels

« ← » (retour) devient « → » dans un texte arabe qui désigne l'action « revenir »
(le sens visuel est inversé en RTL). « → » (suite, navigation avant) devient
« ← ». Les autres symboles (« · », « / », « • », « ✓ ») restent identiques.
Exemple : « ← Toutes les demandes de la mission » → « → جميع طلبات المهمة ».

### 5.5 Listes, nombres et ponctuation

- Dans une liste séparée par des virgules, utiliser « ، » ; dans une liste de
  codes ou de valeurs latines (ex. « CI, SN, BF »), conserver « , ».
- Séparateur « ; » entre des éléments techniques conservé ; entre des phrases,
  « ؛ ».
- Pas de point final dans un titre ou un libellé court, comme dans la source.
- Mettre le mot arabe « أو » (ou) et « و » (et) séparés par une espace, sans
  attache au sigle latin voisin.

---

## 6. Termes à ne pas traduire

| Terme | Raison |
| --- | --- |
| MissionPilot | nom du produit |
| CabinetPilot | nom du standard |
| OpenRouter | nom de service |
| ACC-STANDARD | nom d'outil interne |
| SANKORIA | nom propre |
| FCFA, XOF, XAF, EUR, USD | codes de monnaie |
| KPI, PDF, CSV, XLSX, DOCX, JSON, HTML, URL, UUID, API, SMS, OTP, SSO, RLS, ID, IP, LLM | sigles techniques |
| N0, N1, N2, N3, N4 | niveaux d'autonomie |
| R0, R1, R2, R3 | classes de risque |
| FIN-02, TPS-09, SOC-01, SOC-06, … | codes d'exigence |
| T1, T2, T3, T4 | trimestres abrégés |
| Prompt | terme technique d'usage courant |
| EBITDA, ISO, TVA, RGPD (libellé court) | sigles ; voir 1.7 |
| Noms de personnes, d'entreprises, de clients, de bailleurs | données utilisateur |
| Identifiants entre guillemets (« revue_contradictoire ») | valeurs techniques |
| Adresses e-mail, URL, chemins, extensions de fichier | données |
| Unités abrégées : j, h, Mo, Ko, km, % | conservées telles quelles |

Les noms de modules, de pages et de fonctions (ex. « Salle de mission »,
« Tableau de bord », « Veille ») **se traduisent** selon ce glossaire ; seuls
les noms propres du tableau ci-dessus restent latins.


---

## 7. Décisions du chef de lot (ajouts et arbitrages, prioritaires sur les sections 2 et 3)


- grade (collaborateur) = الرتبة ; « Sans grade » = دون رتبة
- Total HT = الإجمالي دون ضريبة ; Total TTC = الإجمالي بالضريبة
- Go/no-go = قرار المتابعة أو عدمها
- empreinte (de l'entrée, hash) = بصمة
- mode dégradé = الوضع المتدهور
- déterministe = حتمي
- per diem = بدل الإقامة اليومي
- critères éliminatoires = المعايير الإقصائية
- déclencheur = المُشغِّل
- Banque de CV = بنك السير الذاتية
- Pagination = ترقيم الصفحات
- Prompt = Prompt (reste en latin, comme dans l'interface source)
- plan de charge = خطة عبء العمل ; surcharge = حالات العبء الزائد
- découpage (d'un type de mission) = التقسيم ; Équipe type = الفريق النموذجي
- raison sociale = الاسم القانوني للشركة ; compte contribuable = الحساب الضريبي
- coût journalier chargé = التكلفة اليومية الشاملة للأعباء
- dirigeant (du client) = المسؤول التنفيذي ; Synthèse du dirigeant = ملخص المسؤول التنفيذي
- date d'effet = تاريخ السريان
- Installer (un catalogue, un modèle) = تثبيت
- QR code = رمز QR ; code de secours = رمز احتياطي
- diagnostic flash = تشخيص سريع
- assertion = ادعاء ; verdict = حكم ; dérogation = استثناء
- critère (évalué, condition) = شرط ; critère (de notation, de sélection) = معيار
- détention (graphe de détention) = الحيازة
- clé d'idempotence = مفتاح عدم التكرار
- code (programme informatique) = الشيفرة البرمجية
- taxonomie = التصنيف الهرمي ; rejeu = إعادة التشغيل
- Limites de débit « Au plus {0} X par {1} minutes » = « الحد الأقصى {0} من X كل {1} دقيقة »
- état financier = القائمة المالية (pluriel : القوائم المالية)
- fiche (client, collaborateur) = بطاقة
- Collaborateur = موظف (y compris expert externe)
- « À faire » (statut) = للإنجاز ; « En cours » (statut) = قيد التنفيذ
- Les sigles IA, CV, HT, TTC, RH, PME, TVA, RGPD sont traduits (pas d'avertissement « sigle absent »).

## Ajouts de la vague 1 (décisions)
- Atterrissage / version d'atterrissage = التوقع النهائي / نسخة التوقع النهائي
- cadrage = تحديد النطاق ; dimensionnement = تحديد الحجم
- bloquant / non bloquant = مانع / غير مانع ; « Clôture bloquée » = الإقفال ممنوع
- étayé = مدعوم ; fragile = هش ; solide = متين ; confirmée = مؤكَّدة ; infirmée = مدحوضة ; non concluante = غير حاسمة
- affirmation = ادعاء
- encours = الأعمال قيد التنفيذ ; créances = الذمم المدينة ; balance âgée = أعمار الذمم
- référentiel = الإطار المرجعي ; contre-passation = قيد عكسي ; imputation = تخصيص ; avance (client) = دفعة مقدمة
- sous-traitance = التعاقد من الباطن ; plan comptable = دليل الحسابات ; expert-comptable = الخبير المحاسب ; remise = خصم ; retenue = اقتطاع
- échéance (de facturation) = استحقاق ; échéancier = جدول الاستحقاقات ; régie = الفوترة حسب الوقت
- Porteur (d'une action) = المسؤول ; Propriétaire = المالك ; Animateur = المُيسِّر
- Compte rendu = المحضر ; ordre du jour = جدول الأعمال ; feuille de route = خارطة الطريق
- Bureau (champ de formulaire) = الفرع ; Mobile Money = الأموال عبر الهاتف المحمول
- Débours = مصاريف مسترجعة ; Lot (de travail) = حزمة عمل
- KPI reste « KPI » ; « indicateurs » = مؤشرات ; EBE = الفائض الإجمالي للاستغلال (EBE) ; ROI = العائد على الاستثمار (ROI) ; SWOT = تحليل SWOT
- « Descendre / Monter / Déplacer vers » = تحريك لأسفل / تحريك لأعلى / نقل إلى
- Fiche client / fiche du client = بطاقة العميل

## RÈGLE : placeholders de suffixe de pluriel
Dans « {0} jour{1} », « {1} facture{2} », « alerte{0} » le placeholder suffixe vaut « s » ou vide en français. CONSERVE-LE (le validateur l'exige), place-le directement après le nombre ou à la fin du groupe nominal arabe (« الفواتير: {1}{2} ») ; le catalogue arabe rend la valeur « s » vide. Jamais de texte arabe collé juste avant ou après un tel placeholder qui dépendrait d'un « s ».
## RÈGLE : lettres collées
Une lettre arabe ne doit jamais être collée à une lettre latine dans un même mot (ex. « الضريbة », « ال+KPI ») ; la ponctuation arabe (، ؛ ؟) collée à un mot latin est tolérée (« CSV، »).

## Ajouts de la vague 2 (décisions)
- répondant = المُجيب (pluriel المجيبون) ; Répondants ({0}) = المجيبون ({0})
- check-list = قائمة التحقق ; cartographie = خريطة ; transcription = تفريغ نصي ; calibrage = معايرة
- preuve = دليل ; avis d'expert = رأي خبير ; verbatim = نقل حرفي ; triangulation = تثليث
- arbitrer (une contradiction) = البتّ ; arbitrage (de portefeuille) = المفاضلة
- créance (dette envers un créancier) = دين ; créancier = دائن ; encours (de dette) = الرصيد القائم
- reste à faire = المتبقي للإنجاز ; avancement physique = التقدّم المادي ; « À surveiller » = للمراقبة ; Dépassement = تجاوز
- jour férié = عطلة رسمية ; item (questionnaire) = عنصر ; banque d'items = بنك العناصر
- Revue à froid = المراجعة اللاحقة ; Relecteur = المراجِع ; Campagne = حملة ; Échantillon = عيّنة ; Tirage = سحب ; Graine (aléatoire) = البذرة
- NPS reste « NPS » ; détracteurs = المنتقدون ; promoteurs = المروّجون ; passifs = المحايدون
- Plan d'amélioration = خطة التحسين ; Gabarit (fourni) = قالب جاهز ; modèle = قالب
- Alerte précoce = الإنذار المبكر ; Cas d'essai = حالة اختبار ; Restriction = تقييد ; Services candidats = الخدمات المرشحة
- Console plateforme = لوحة إدارة المنصة ; Codes de secours = الرموز الاحتياطية ; Consigne = التعليمات
- Déclarer (temps, dépense) = تصريح / صرّح (pas إعلان)
- Critère (grille, seuils) = المعيار ; Thème = المحور
- Tâche (IA : « modèle par tâche ») = مهمة فرعية (décision : on garde le terme du glossaire)
- étape (pipeline, proposition) = مرحلة ; pipeline = مسار المبيعات ; chiffrage = التقدير
- mentions légales = العبارات القانونية ; coordonnées de paiement = بيانات السداد
- clé OpenRouter = مفتاح API من OpenRouter ; Test de connexion (fournisseur) = اختبار الاتصال
- Masdar féminin au passif : تمت إزالة, تمت إعادة (accord correct)

## Ajouts de la vague 3 (décisions)
- brique = الوحدة ; briques à quatre yeux = وحدات المراجعة المزدوجة ; sortie (d'une brique) = الناتج
- étape (d'une méthode) = الخطوة ; étape (pipeline, proposition) = مرحلة
- mesure (KPI) = القياس ; risque = خطر (pluriel/général : المخاطر) ; classe/famille de risque = فئة الخطر
- note/mémo au comité = مذكرة ; justificatif = مستند إثبات ; débours = مصروف مسترجع (pluriel مصاريف مسترجعة)
- confier à (un agent) = إسناد إلى ; Retenir/Écarter = إبقاء / استبعاد ; Abandonner = إسقاط ; Effacer = مسح
- participation (détention) = حصة الملكية ; consolidation intégrale/proportionnelle = التوحيد الكلي / النسبي
- fiabilité = الموثوقية ; fourchette = نطاق ; score composite = الدرجة المركبة ; objection = اعتراض
- missions en vol = المهام الجارية ; Respect des jalons = الالتزام بالمحطات ; Écart de cap = الانحراف عن المسار
- carnet de commandes = دفتر الطلبات ; facturabilité = قابلية الفوترة ; occupation = الإشغال
- observatoire = المرصد ; agrégats = المجاميع ; quartiles = الأرباعيات ; biais = الانحياز ; cotation = التقدير
- dimension notable / non notable = قابل / غير قابل للتقييم ; score retenu = الدرجة المعتمدة
- loi de probabilité = التوزيع الاحتمالي ; Quadrant = الربع ; Tous publics = كل الفئات
- Mots-clés techniques attendus par le programme (STOP, OUI, NON, « en cours », en-têtes CSV, niveaux « bac+2 »...) : garder tels quels s'ils sont donnés comme valeurs à saisir.
- Mots en MAJUSCULES d'insistance (NON, SOUMISES, FIGÉ) : traduire normalement (ce ne sont pas des sigles).
