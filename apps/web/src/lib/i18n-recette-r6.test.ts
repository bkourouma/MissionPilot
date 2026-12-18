import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  MENTION_COURANTE,
  MENTIONS_CONSENTEMENT,
  type Catalogue,
  type Langue,
  type RedCovenantVue,
} from "@missionpilot/shared";
import { libellePlage } from "../components/ui/Pagination.plage";
import { libelleStatutProposition } from "../components/connaissances/propositions-outils";
import { ErreurApi } from "./api";
import { formaterPointsDeBaseLangue } from "./appels-offres-evaluations";
import { valeurCritere } from "./banque-ao-libelles";
import { mentionPourCanal } from "./canaux-numeros";
import { formaterValeurSaisie } from "./canaux-saisies";
import { statutContenu } from "./documents";
import { formaterConstat } from "./dossier";
import { pointsVersSaisie } from "./dossier-groupes";
import { messageTeleversement } from "./fichiers";
import { creerChargeurCatalogue } from "./i18n/chargeur-catalogue";
import { libelleResumeDiff } from "./ia-diff";
import {
  AIDE_FICHIER_IMPORT,
  aideFichierImport,
  controlerFichierImport,
} from "./import-temps-fichier";
import { libelleChemin } from "./plan-modele-comparaison";
import { uniteCible } from "./plan-montecarlo";
import { phraseEcartEbe } from "./plan-vivant-ecarts";
import type { ExplicationEcartEbe } from "./plan-vivant-types";
import { texteMention } from "./portail-canaux";
import { expliquerSolidite } from "./preuves-format";
import type { SoliditeVue } from "./preuves-types";
import { verifierForme } from "./questionnaires-definition-controle";
import { formaterVariationPoints } from "./redressement-cloture";
import { libelleRaisonCovenantLangue } from "./redressement-financement";
import { aideMontant } from "./saisie";
import { libelleGroupe, symboleUnite } from "./temps";
import { lignesDetails } from "./utilisateurs";

/*
 * Quatrième recette i18n (R6) : dernières branches `langue !== "fr"` (ou `const en = …`) qui
 * rendaient l'anglais en es et en ar (mentions de consentement, erreurs de téléversement, contrôle
 * de forme des questionnaires, phrase d'écart d'EBE, formats voisins de l'import des temps…), et
 * formats de nombre qui ignoraient la langue. Le catalogue généré est publié comme au rendu
 * (`globalThis.__MP_CATALOGUE__`) : es et ar rendent la traduction, jamais l'anglais ; le français
 * ne change pas d'un caractère.
 */

const DOSSIER_CATALOGUES = path.resolve(__dirname, "../i18n/catalogues");
const global_ = globalThis as { __MP_CATALOGUE__?: Record<string, unknown> };
let catalogues: Record<"es" | "ar", Catalogue>;

beforeAll(() => {
  const chargeur = creerChargeurCatalogue(DOSSIER_CATALOGUES);
  catalogues = {
    es: chargeur.catalogue("es") as Catalogue,
    ar: chargeur.catalogue("ar") as Catalogue,
  };
  global_.__MP_CATALOGUE__ = { ...catalogues };
});
afterAll(() => {
  delete global_.__MP_CATALOGUE__;
});

/** Une sortie es / ar est traduite : ni l'anglais, ni le français. */
function traduit(f: (l: Langue) => string | null | undefined) {
  const fr = f("fr");
  const en = f("en");
  for (const l of ["es", "ar"] as const) {
    const v = f(l);
    expect(v, l).toBeTruthy();
    expect(v, `${l} rend l'anglais`).not.toBe(en);
    expect(v, `${l} rend le français`).not.toBe(fr);
  }
}

/** Espaces insécables (fines ou non) des formats `Intl` ramenées à l'espace simple, pour la lecture. */
const espaces = (s: string) => s.replace(/[\u00a0\u202f]/g, " ");

const erreur = (code: string, statut = 400, message = "Détail du serveur.") =>
  new ErreurApi(code, message, statut);

const ECART: ExplicationEcartEbe = {
  chiffreAffairesPrevu: 55_000_000,
  chiffreAffairesReel: 54_000_000,
  ebePrevu: 5_000_000,
  ebeReel: 4_500_000,
  ecartEbe: -500_000,
  effetVolume: -90_000,
  effetMarge: -410_000,
  tauxMargePrevuPointsDeBase: 909,
  tauxMargeReelPointsDeBase: 833,
};

describe("mentions de consentement", () => {
  it("le français affiché reste le texte partagé, servi au serveur", () => {
    for (const canal of ["whatsapp", "sms"] as const) {
      const m = mentionPourCanal(canal);
      expect(m.version).toBe(MENTION_COURANTE[canal]);
      expect(m.texte).toBe(MENTIONS_CONSENTEMENT[MENTION_COURANTE[canal]].texte);
      expect(mentionPourCanal(canal, "en").texte).toMatch(/^I agree to receive/);
    }
  });

  it("garde : le texte partagé en vigueur est une clé du catalogue es et ar", () => {
    // Si la mention change dans @missionpilot/shared sans que `MENTIONS_TRADUITES` suive, cette
    // garde échoue : es et ar retomberaient sur l'anglais.
    for (const canal of ["whatsapp", "sms"] as const) {
      const texte = MENTIONS_CONSENTEMENT[MENTION_COURANTE[canal]].texte;
      expect(Object.hasOwn(catalogues.es.exact, texte), `es ${canal}`).toBe(true);
      expect(Object.hasOwn(catalogues.ar.exact, texte), `ar ${canal}`).toBe(true);
    }
  });

  it("es et ar affichent la mention traduite, y compris celle servie par le portail", () => {
    traduit((l) => mentionPourCanal("whatsapp", l).texte);
    traduit((l) => mentionPourCanal("sms", l).texte);
    traduit((l) => texteMention({ canal: "sms", mention: MENTIONS_CONSENTEMENT["sms-v1"] }, l));
    expect(mentionPourCanal("sms", "es").texte).toMatch(/^Acepto recibir de mi despacho/);
    // La version envoyée ne dépend jamais de la langue.
    expect(mentionPourCanal("sms", "ar").version).toBe("sms-v1");
  });
});

describe("erreurs de téléversement", () => {
  it("chaque code est traduit en es et en ar", () => {
    for (const code of [
      "TYPE_FICHIER_REFUSE",
      "MULTIPART_ATTENDU",
      "FICHIER_TROP_VOLUMINEUX",
      "QUOTA_STOCKAGE_ATTEINT",
      "TELEVERSEMENTS_EN_ATTENTE",
      "CONTENU_IDENTIQUE",
      "JUSTIFICATIF_PAR_TELEVERSEMENT",
      "RESEAU_INDISPONIBLE",
    ]) {
      traduit((l) => messageTeleversement(erreur(code), l));
    }
    traduit((l) => messageTeleversement(erreur("RELAIS", 413), l));
    expect(messageTeleversement(erreur("MULTIPART_ATTENDU"), "es")).toBe(
      "Envío del archivo mal formado. Vuelva a cargar la página y seleccione de nuevo el archivo.",
    );
    // Le détail du serveur est repris tel quel ; la liste des extensions suit la langue.
    const refus = messageTeleversement(erreur("TYPE_FICHIER_REFUSE"), "es");
    expect(refus).toMatch(/^El servidor ha rechazado este archivo/);
    expect(refus).toContain("Détail du serveur.");
  });

  it("le français ne change pas", () => {
    expect(messageTeleversement(erreur("FICHIER_TROP_VOLUMINEUX", 413))).toBe(
      "Fichier trop volumineux : 15 Mo au plus. Réduisez-le (photo moins lourde, PDF compressé) puis réessayez.",
    );
    expect(messageTeleversement(erreur("TYPE_FICHIER_REFUSE", 415, "Signature inconnue."))).toBe(
      "Le serveur a refusé ce fichier : son contenu ne correspond pas à un type accepté (PDF, PNG, JPG, JPEG, WebP, DOCX, XLSX, PPTX, CSV ou TXT), ou il contient des éléments actifs. Signature inconnue.",
    );
  });
});

describe("contrôle de forme d'un questionnaire", () => {
  const def = {
    id: "x",
    version: 1,
    titre: "",
    sections: [{ id: "s", titre: "S", questions: [] }],
  };

  it("es et ar ne retombent plus sur l'anglais", () => {
    const messages = (l: Langue) => verifierForme(def as never, l).map((a) => a.message);
    expect(messages("fr")).toEqual([
      "Ce texte est obligatoire.",
      "La section doit contenir au moins une question.",
    ]);
    const n = messages("fr").length;
    for (let i = 0; i < n; i++) traduit((l) => messages(l)[i]);
    expect(messages("es")).toEqual([
      "Este texto es obligatorio.",
      "La sección debe contener al menos una pregunta.",
    ]);
    // Le code d'anomalie ne dépend pas de la langue.
    expect(verifierForme(def as never, "ar").map((a) => a.code)).toEqual(
      verifierForme(def as never).map((a) => a.code),
    );
  });
});

describe("phrase d'écart d'EBE", () => {
  it("chaque phrase est traduite, montants compris", () => {
    traduit((l) => phraseEcartEbe(ECART, 2, "XOF", l));
    traduit((l) =>
      phraseEcartEbe({ ...ECART, ecartEbe: 0, effetVolume: 0, effetMarge: 0 }, 1, "XOF", l),
    );
    traduit((l) => phraseEcartEbe(null, 1, "XOF", l));
    const es = phraseEcartEbe(ECART, 2, "XOF", "es");
    expect(es).toMatch(/^En los 2 primeros trimestres, el EBITDA real \(/);
    expect(es).toContain("El efecto de volumen es desfavorable en");
    expect(es).toContain("El efecto de margen es desfavorable en");
  });

  it("le français ne change pas", () => {
    expect(
      espaces(phraseEcartEbe({ ...ECART, ecartEbe: 0, effetVolume: 0, effetMarge: 0 }, 1, "XOF")),
    ).toBe(
      "Sur le premier trimestre, l'EBE réalisé (4 500 000 FCFA) est égal à l'EBE prévu. L'effet volume est nul. L'effet de marge est nul.",
    );
    expect(espaces(phraseEcartEbe(ECART, 2, "XOF"))).toContain(
      "Sur les 2 premiers trimestres, l'EBE réalisé (4 500 000 FCFA) est inférieur de 500 000 FCFA à l'EBE prévu (5 000 000 FCFA).",
    );
  });
});

describe("libellés et unités", () => {
  it("es et ar traduisent ce qui restait figé en anglais", () => {
    traduit((l) =>
      valeurCritere({ code: "diplome", exige: "doctorat", constate: "" } as never, "exige", l),
    );
    traduit((l) => libelleResumeDiff([{ nature: "ajout", texte: "deux mots" }], l));
    traduit((l) => libelleResumeDiff([{ nature: "retrait", texte: "un" }], l));
    traduit((l) => libelleChemin("optimiste", l));
    traduit((l) => libelleChemin("pessimiste.tauxMargeBrute", l));
    traduit((l) => libelleGroupe("Activités internes", l));
    traduit((l) => uniteCible("delaiClientsJours", l));
    traduit((l) => uniteCible("croissanceChiffreAffaires", l));
    traduit((l) => formaterVariationPoints(1, l));
    traduit((l) => formaterVariationPoints(-5, l));
    traduit((l) => statutContenu("brouillon_ia", l).aide);
    traduit((l) => libelleStatutProposition("en_revue", l));
    traduit((l) => lignesDetails({ duree_type_jours: 5 }, l)[0]);
    traduit((l) => aideFichierImport(l));
    traduit((l) => {
      const r = controlerFichierImport({ name: "ancien.xls", size: 10 }, l);
      return r.ok ? null : r.message;
    });
    const covenant = {
      evaluation: { statut: "non_calculable", raison: "ratio_sans_objet", manquants: [] },
    } as unknown as RedCovenantVue;
    traduit((l) => libelleRaisonCovenantLangue(covenant, l));
    traduit((l) =>
      formaterConstat(
        {
          code: "EQUILIBRE_BILAN",
          statut: "non_verifiable",
          cible: null,
          attendu: null,
          constate: null,
          ecart: null,
          lignes: [],
          message: "L1_17",
        } as never,
        "XOF",
        l,
      ),
    );

    expect(valeurCritere({ code: "diplome", exige: "doctorat" } as never, "exige", "es")).toBe(
      "Doctorado",
    );
    expect(libelleChemin("optimiste", "es")).toBe("Escenario optimista");
    expect(libelleGroupe("Activités internes", "es")).toBe("Actividades internas");
    expect(uniteCible("delaiClientsJours", "es")).toBe("días");
    expect(formaterVariationPoints(1, "es")).toBe("+1 punto");
    expect(libelleStatutProposition("en_revue", "es")).toBe("en revisión");
    // « j » se dit « d » en espagnol comme en anglais : seul l'arabe diffère.
    expect(symboleUnite("demi_journee", "es")).toBe("d");
    expect(symboleUnite("demi_journee", "ar")).not.toBe("d");
    expect(symboleUnite("heure", "ar")).toBe("h");
  });

  it("le français ne change pas", () => {
    expect(valeurCritere({ code: "diplome", exige: "doctorat" } as never, "exige")).toBe(
      "Doctorat",
    );
    expect(libelleResumeDiff([{ nature: "ajout", texte: "un" }])).toBe("1 mot ajouté.");
    expect(
      libelleResumeDiff([
        { nature: "ajout", texte: "deux mots" },
        { nature: "retrait", texte: "un" },
      ]),
    ).toBe("2 mots ajoutés, 1 mot retiré.");
    expect(libelleChemin("optimiste")).toBe("Scénario optimiste");
    expect(formaterVariationPoints(1)).toBe("+1 point");
    expect(formaterVariationPoints(-5)).toBe("-5 points");
    expect(uniteCible("delaiClientsJours")).toBe("jours");
    expect(symboleUnite("demi_journee")).toBe("j");
    expect(libelleStatutProposition("acceptee", "fr")).toBe("acceptée");
    expect(libelleStatutProposition("inconnu", "es")).toBe("inconnu");
    expect(statutContenu("valide").aide).toBe("Validé : contenu définitif.");
    expect(aideMontant("XOF")).toBe("Montant entier, sans décimale (ex. 150 000).");
    expect(aideMontant("EUR")).toBe("Deux décimales au plus (ex. 1 500,50).");
    expect(AIDE_FICHIER_IMPORT).toBe(aideFichierImport());
    expect(AIDE_FICHIER_IMPORT).toMatch(/^Classeur Excel \.xlsx \(2 Mo au plus\)/);
  });
});

describe("nombres selon la langue", () => {
  it("valeur de saisie de KPI : séparateurs de la langue", () => {
    expect(formaterValeurSaisie("1234567.500000", "es")).toBe("1.234.567,5");
    expect(formaterValeurSaisie("1234567.500000", "ar")).toBe("1,234,567.5");
    expect(formaterValeurSaisie("1234567.500000", "en")).toBe("1,234,567.5");
    expect(formaterValeurSaisie("1234567.500000")).toBe("1 234 567,5");
  });

  it("plage de pagination, pourcentage d'AO, part saisie, indice de solidité", () => {
    expect(libellePlage({ debut: 1001, fin: 2000, total: 123456 }, "es")).toBe(
      "1001–2000 de 123.456",
    );
    expect(libellePlage({ debut: 1001, fin: 2000, total: 123456 }, "en")).toBe(
      "1,001–2,000 of 123,456",
    );
    expect(formaterPointsDeBaseLangue(1550, "es")).toContain("15,5");
    expect(formaterPointsDeBaseLangue(1550, "ar")).toContain("15.5");
    expect(espaces(formaterPointsDeBaseLangue(1550, "fr"))).toBe("15,5 %");
    expect(pointsVersSaisie(3333, "en")).toBe("33.33");
    expect(pointsVersSaisie(3333)).toBe("33,33");
    const solidite = {
      indice: 0.875,
      numerateur: 175,
      denominateur: 200,
      lecture: "solide",
      fiabilites_retenues: [],
      somme_centiemes: 0,
      plafonnee: false,
      contradiction_non_resolue: false,
      preuves_pour: 1,
      preuves_contre: 0,
      plafond_centiemes: 200,
      seuil_solide: 7500,
      seuil_etayee: 4000,
    } as unknown as SoliditeVue;
    // L'anglais n'écrit plus « 0,875 » : les nombres suivent la langue de la phrase.
    expect(expliquerSolidite(solidite, "en").join(" ")).toContain("i.e. 0.875");
    expect(expliquerSolidite(solidite).join(" ")).toContain("soit 0,875");
  });
});
