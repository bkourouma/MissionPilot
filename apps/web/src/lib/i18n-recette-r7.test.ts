import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RED_CONTROLES_CLOTURE, type Catalogue, type Langue } from "@missionpilot/shared";
import { creerChargeurCatalogue } from "./i18n/chargeur-catalogue";
import { texteProgression } from "./portail-questionnaires";
import { libelleVoyant } from "./redressement";
import {
  formaterVariationRatio,
  libelleControle,
  libelleUrgenceCloture,
} from "./redressement-cloture";
import { libelleNombreSemaines, libelleSemainesTension } from "./redressement-financement";
import {
  formaterVariationPoints,
  libelleActionsEnRetard,
  libelleNombreCreanciers,
  libelleSourceSeuils,
} from "./redressement-formes";
import { libelleCompteur } from "./redressement-saisie-correspondance";
import { BLOCS_VIDES, blocVide, type BlocTableau } from "./redressement-tableau";

/*
 * Cinquième recette i18n (R7) : phrase de progression du questionnaire du portail sans langue,
 * pluriels collés hors catalogue dans le redressement (« critical areas », « action(s) »,
 * « point(s) », « version N »), contrôles de complétude du bilan de clôture et blocs vides du
 * tableau de bord sans repli es / ar, en-tête du portail à 375 px, traduction arabe du Copilote.
 * Le catalogue généré est publié comme au rendu (`globalThis.__MP_CATALOGUE__`) : es et ar rendent
 * la traduction, jamais l'anglais ; le français ne change pas d'un caractère.
 */

const RACINE_WEB = path.resolve(__dirname, "..");
const DOSSIER_CATALOGUES = path.join(RACINE_WEB, "i18n/catalogues");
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

/** L'arabe ne garde aucun mot latin collé (« أسبوعs », « critical »), hors chiffres et ponctuation. */
const sansLatin = (s: string) => expect(s, s).not.toMatch(/[A-Za-z]/);

const espaces = (s: string) => s.replace(/[\u00a0\u202f]/g, " ");
const lire = (relatif: string) => readFileSync(path.join(RACINE_WEB, relatif), "utf8");

describe("portail : progression d'un questionnaire dans la langue de l'interface", () => {
  it("chaque appel de <ProgressionQuestionnaire> passe la langue", () => {
    for (const fichier of [
      "components/portail/questionnaires/SaisieQuestionnaireVue.tsx",
      "components/portail/questionnaires/ElementQuestionnaire.tsx",
    ]) {
      const appels = [...lire(fichier).matchAll(/<ProgressionQuestionnaire\b[^>]*\/>/g)];
      expect(appels.length, fichier).toBeGreaterThan(0);
      for (const a of appels) expect(a[0], fichier).toMatch(/\blangue=\{langue\}/);
    }
  });

  it("la phrase est traduite en es et ar, inchangée en français", () => {
    const p = {
      pourcentage: 40,
      complet: false,
      obligatoires_visibles: 5,
      obligatoires_repondues: 2,
    };
    expect(texteProgression(p)).toBe("2 questions obligatoires sur 5 renseignées");
    traduit((l) => texteProgression(p, l));
    traduit((l) => texteProgression({ ...p, obligatoires_repondues: 1 }, l));
  });
});

describe("redressement : bilan de clôture", () => {
  it("état d'urgence : une phrase par nombre, sans « critical » en es / ar", () => {
    const rouge = libelleVoyant("rouge");
    expect(libelleUrgenceCloture({ voyant: "rouge", domaines_rouges: 2 })).toBe(
      `${rouge}, 2 domaines critiques`,
    );
    expect(libelleUrgenceCloture({ voyant: "rouge", domaines_rouges: 1 })).toBe(
      `${rouge}, 1 domaine critique`,
    );
    expect(libelleUrgenceCloture({ voyant: "vert", domaines_rouges: 0 }, "en")).toBe(
      `${libelleVoyant("vert", "en")}, 0 critical area`,
    );
    for (const n of [0, 1, 3]) {
      traduit((l) => libelleUrgenceCloture({ voyant: "orange", domaines_rouges: n }, l));
      for (const l of ["es", "ar"] as const) {
        const v = libelleUrgenceCloture({ voyant: "orange", domaines_rouges: n }, l);
        expect(v, l).not.toMatch(/critical|area/);
      }
      sansLatin(libelleUrgenceCloture({ voyant: "orange", domaines_rouges: n }, "ar"));
    }
  });

  it("garde : le libellé français de chaque contrôle est celui du partagé, clé du catalogue", () => {
    for (const c of RED_CONTROLES_CLOTURE) {
      expect(libelleControle(c.code), c.code).toBe(c.libelle);
      expect(Object.hasOwn(catalogues.es.exact, c.libelle), `es ${c.code}`).toBe(true);
      expect(Object.hasOwn(catalogues.ar.exact, c.libelle), `ar ${c.code}`).toBe(true);
      traduit((l) => libelleControle(c.code, l));
    }
    expect(libelleControle("plan_present", "en")).toBe("A plan with at least one action");
    expect(libelleControle("inconnu", "es")).toBe("inconnu");
  });

  it("variation d'un ratio : unité traduite avec la valeur, français inchangé", () => {
    expect(formaterVariationRatio("bfr_jours", 12)).toBe("+12 jours");
    expect(formaterVariationRatio("bfr_jours", -1)).toBe("-1 jour");
    expect(formaterVariationRatio("marge_nette", 250)).toBe("+2,5 points");
    expect(formaterVariationRatio("marge_brute", 0)).toBe("0 points");
    expect(formaterVariationRatio("bfr_jours", 12, "en")).toBe("+12 days");
    expect(formaterVariationRatio("bfr_jours", -1, "en")).toBe("-1 day");
    expect(formaterVariationRatio("bfr_jours", 12, "es")).toBe("+12 días");
    expect(formaterVariationRatio("bfr_jours", -1, "es")).toBe("-1 día");
    expect(formaterVariationRatio("marge_nette", 250, "es")).toBe("+2,5 puntos");
    for (const [cle, v] of [
      ["bfr_jours", 12],
      ["bfr_jours", 1],
      ["marge_nette", 250],
    ] as const) {
      traduit((l) => formaterVariationRatio(cle, v, l));
      sansLatin(formaterVariationRatio(cle, v, "ar"));
    }
  });
});

describe("redressement : formes, synthèse et alerte précoce", () => {
  it("variation en points de pourcentage : « point(s) » traduit, français inchangé", () => {
    expect(espaces(formaterVariationPoints(250))).toBe("+2,5 points");
    expect(espaces(formaterVariationPoints(-100))).toBe("-1 point");
    expect(espaces(formaterVariationPoints(50))).toBe("+0,5 point");
    expect(formaterVariationPoints(-100, "en")).toBe("-1 point");
    expect(formaterVariationPoints(50, "en")).toBe("+0.5 points");
    expect(formaterVariationPoints(250, "es")).toBe("+2,5 puntos");
    expect(formaterVariationPoints(-100, "es")).toBe("-1 punto");
    for (const pb of [250, -100, 50]) {
      traduit((l) => formaterVariationPoints(pb, l));
      sansLatin(formaterVariationPoints(pb, "ar"));
    }
  });

  it("source des seuils : « version N » traduite", () => {
    const fr = libelleSourceSeuils("cabinet", null, 2);
    expect(fr.endsWith(", version 2")).toBe(true);
    expect(libelleSourceSeuils("cabinet", null, 2, "en").endsWith(", version 2")).toBe(true);
    expect(libelleSourceSeuils("cabinet", null, 2, "es")).toMatch(/, versión 2$/);
    expect(libelleSourceSeuils("cabinet", null, 2, "ar")).toContain("النسخة 2");
    sansLatin(libelleSourceSeuils("cabinet", null, 2, "ar"));
  });

  it("cartes de synthèse : créanciers et actions en retard en une phrase traduite", () => {
    expect(libelleNombreCreanciers(3)).toBe("3 créanciers");
    expect(libelleNombreCreanciers(1)).toBe("1 créancier");
    expect(libelleNombreCreanciers(0)).toBe("0 créancier");
    expect(libelleNombreCreanciers(3, "en")).toBe("3 creditors");
    expect(libelleActionsEnRetard(2)).toBe("2 actions en retard");
    expect(libelleActionsEnRetard(1)).toBe("1 action en retard");
    expect(libelleActionsEnRetard(2, "en")).toBe("2 actions overdue");
    for (const n of [1, 4]) {
      traduit((l) => libelleNombreCreanciers(n, l));
      traduit((l) => libelleActionsEnRetard(n, l));
      sansLatin(libelleNombreCreanciers(n, "ar"));
      sansLatin(libelleActionsEnRetard(n, "ar"));
    }
    const source = lire("components/redressement/CarteSynthese.tsx");
    expect(source).toContain("libelleNombreCreanciers(dossier.creanciers.nombre, langue)");
    expect(source).toContain("libelleActionsEnRetard(dossier.plan.en_retard, langue)");
    expect(source).not.toMatch(/> 1 \? "s" : ""/);
  });

  it("semaines et compteur de questions : plus de « s » collé au mot traduit", () => {
    expect(libelleNombreSemaines(2)).toBe("2 semaines");
    expect(libelleNombreSemaines(1)).toBe("1 semaine");
    expect(libelleSemainesTension([3, 4])).toBe("semaines 3, 4");
    expect(libelleSemainesTension([3])).toBe("semaine 3");
    expect(libelleSemainesTension([3, 4], "en")).toBe("weeks 3, 4");
    expect(libelleCompteur(12, 15)).toBe("12 questions sur 15 renseignées");
    expect(libelleCompteur(1, 15)).toBe("1 question sur 15 renseignée");
    expect(libelleCompteur(1, 15, "en")).toBe("1 question out of 15 answered");
    for (const f of [
      (l: Langue) => libelleNombreSemaines(2, l),
      (l: Langue) => libelleNombreSemaines(1, l),
      (l: Langue) => libelleSemainesTension([3, 4], l),
      (l: Langue) => libelleCompteur(12, 15, l),
      (l: Langue) => libelleCompteur(1, 15, l),
    ]) {
      traduit(f);
      sansLatin(f("ar"));
    }
  });

  it("blocs vides du tableau de bord : traduits, section conservée", () => {
    for (const bloc of Object.keys(BLOCS_VIDES) as BlocTableau[]) {
      expect(blocVide(bloc)).toEqual(BLOCS_VIDES[bloc]);
      for (const l of ["en", "es", "ar"] as const) {
        expect(blocVide(bloc, l).section, `${bloc} ${l}`).toBe(BLOCS_VIDES[bloc].section);
      }
      for (const champ of ["texte", "lien"] as const) {
        traduit((l) => blocVide(bloc, l)[champ]);
      }
      // Titres courts parfois identiques en espagnol (« Plan ») : seulement jamais l'anglais en arabe.
      expect(blocVide(bloc, "ar").titre).not.toBe(blocVide(bloc, "en").titre);
    }
    expect(blocVide("cloture", "es").texte).toBe(
      "La evaluación de cierre aparece una vez cerrado el expediente.",
    );
  });
});

describe("portail : en-tête à 375 px (CSS logique, valable en RTL)", () => {
  const css = lire("app/portail/portail.css");
  const bloc = (() => {
    const debut = css.indexOf("@media (max-width: 767px) {\n  .mp-portail__entete");
    expect(debut).toBeGreaterThan(-1);
    return css.slice(debut, css.indexOf("\n}\n", debut));
  })();

  it("le logo n'est jamais réduit : les actions du compte passent à la ligne", () => {
    expect(bloc).toMatch(/\.mp-portail__entete \{[^}]*flex-wrap: wrap;/);
    expect(bloc).toMatch(/\.mp-portail__marque \{[^}]*min-width: min-content;/);
    expect(bloc).toMatch(/\.mp-portail__marque \.mp-marque \{[^}]*flex: none;/);
    expect(bloc).toMatch(/\.mp-portail__compte \{[^}]*margin-inline-start: auto;/);
    // Le nom de l'entreprise ne compte pas dans la largeur minimale du logo.
    expect(bloc).toMatch(/\.mp-portail__espace \{[^}]*contain: inline-size;/);
  });

  it("aucune propriété physique dans les règles ajoutées", () => {
    expect(bloc).not.toMatch(
      /\b(left|right|margin-left|margin-right|padding-left|padding-right)\s*:/,
    );
  });
});

describe("Copilote : « en langage naturel », pas « en français », en arabe", () => {
  it("les deux phrases d'accueil du Copilote", () => {
    const cles = Object.keys(catalogues.ar.exact).filter((k) =>
      k.startsWith("Posez vos questions en français"),
    );
    expect(cles.length).toBeGreaterThanOrEqual(2);
    for (const k of cles) {
      expect(catalogues.ar.exact[k], k).toContain("بلغة طبيعية");
      expect(catalogues.ar.exact[k], k).not.toContain("بالفرنسية");
      expect(catalogues.es.exact[k], k).toContain("lenguaje natural");
    }
  });

  it("corrigé dans les sources de traduction, pas seulement dans le catalogue généré", () => {
    const source = lire("i18n/traductions/ar/web-003.json");
    expect(source).not.toContain("بالفرنسية");
    expect(source).toContain("اطرح أسئلتك بلغة طبيعية");
  });
});
