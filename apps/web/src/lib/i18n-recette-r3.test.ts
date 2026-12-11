import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  CONTROLES_CLOTURE,
  CONTROLE_CLOTURE_DESCRIPTIONS,
  LIBELLES_FAMILLE_BRIEF,
  LIBELLES_GRAVITE_BRIEF,
  ROLES,
  TYPES_ELEMENT_BRIEF_API,
  creerTraduire,
  type ElementBriefApi,
} from "@missionpilot/shared";
import { texteJoursRestantsLangue } from "./appels-offres-libelles";
import {
  libelleElementBrief,
  libelleGravite,
  libellesTypeBrief,
  noteTroncature,
  presentationFamille,
} from "./brief";
import { descriptionControle } from "./cloture";
import {
  libelleEntree,
  libelleSousPage,
  NAVIGATION,
  ongletsMissionCanaux,
  sousPagesTraduites,
} from "./navigation";
import { ETAT_CHARGE, presentationEtatCharge } from "./planification";
import { libelleSectionSynthese, phraseCompteur } from "./portail-canaux";
import { libelleEntreePortail, libellesEntreesPortail, NAVIGATION_PORTAIL } from "./portail-menus";
import { notesPrevision, type ReponsePrevisions } from "./previsions";
import { aideMontant } from "./saisie";
import { libelleDateCourte } from "./semaine";

/*
 * Seconde passe de recette i18n (R3) : textes restés en anglais en es / ar parce que le français
 * n'atteignait pas le catalogue (paires identiques écartées, libellés traduits deux fois, branches
 * « non français » codées en anglais, gabarits non extractibles).
 */

const RACINE = path.resolve(__dirname, "../../../..");

describe("brief : libellés des types d'élément", () => {
  it("reprend mot pour mot les libellés français du moteur, pour chaque type de l'API", () => {
    const source = readFileSync(
      path.join(RACINE, "packages/engines/src/brief/qualification.ts"),
      "utf8",
    );
    const bloc = source.slice(source.indexOf("export const LIBELLES_TYPE_BRIEF"));
    const moteur = new Map(
      [...bloc.slice(0, bloc.indexOf("};")).matchAll(/(\w+):\s*"([^"]+)"/g)].map((m) => [
        m[1],
        m[2],
      ]),
    );
    const fr = libellesTypeBrief(creerTraduire("fr"));
    for (const type of TYPES_ELEMENT_BRIEF_API) {
      expect(fr[type], type).toBe(moteur.get(type));
    }
    expect(Object.keys(fr).sort()).toEqual([...TYPES_ELEMENT_BRIEF_API].sort());
  });

  const element = (type: ElementBriefApi["type"], libelle: string) =>
    ({ type, libelle }) as unknown as ElementBriefApi;

  it("traduit le type, les gabarits de l'élément et la suite, sans toucher aux noms", () => {
    expect(
      libelleElementBrief(
        element("feuille_non_soumise", "Feuille de temps non soumise : Awa, semaine du 05/10/2026"),
        "en",
      ),
    ).toBe("Timesheet not submitted: Awa, week of 05/10/2026");
    expect(
      libelleElementBrief(
        element("jalon_en_retard", "Jalon en retard : Cadrage (3 jours de retard)"),
        "en",
      ),
    ).toBe("Late milestone: Cadrage (3 days overdue)");
    expect(
      libelleElementBrief(
        element("jalon_en_retard", "Jalon en retard : Cadrage (1 jour de retard)"),
        "en",
      ),
    ).toBe("Late milestone: Cadrage (1 day overdue)");
    expect(
      libelleElementBrief(
        element("facture_echue", "Facture échue : n° F-2026-001, Société Alpha"),
        "en",
      ),
    ).toBe("Overdue invoice: no. F-2026-001, Société Alpha");
    expect(
      libelleElementBrief(
        element("atterrissage_depasse", "Atterrissage au-delà du budget : Audit (+12,5 %)"),
        "en",
      ),
    ).toBe("Landing above budget: Audit (+12.5 %)");
  });

  it("garde le libellé du moteur en français", () => {
    const e = element("kpi_rouge", "KPI au rouge : Marge brute");
    expect(libelleElementBrief(e, "fr")).toBe("KPI au rouge : Marge brute");
  });

  it("titre des cartes et gravité : français partagé, anglais à part", () => {
    expect(presentationFamille("deriver", "fr").titre).toBe(LIBELLES_FAMILLE_BRIEF.deriver);
    expect(presentationFamille("deriver", "en").titre).toBe("Drifting");
    expect(LIBELLES_GRAVITE_BRIEF.haute).toBe("Urgent");
    expect(libelleGravite("haute", "en")).toBe("Urgent");
  });

  it("accorde la note de troncature en une phrase entière", () => {
    const famille = { elements: [{}], total: 4, tronque: true } as unknown as Parameters<
      typeof noteTroncature
    >[0];
    expect(noteTroncature(famille, "fr")).toBe(
      "1 affiché sur 4 : les plus urgents et les plus anciens d'abord.",
    );
  });
});

describe("navigation : onglets traduits une seule fois", () => {
  it("traduit les sous-pages de la feuille de temps pour Onglets", () => {
    const pages = sousPagesTraduites("feuille-de-temps", ROLES, "en");
    expect(pages.map((p) => p.libelle)).toContain("My timesheet");
    expect(sousPagesTraduites("feuille-de-temps", ROLES, "fr").map((p) => p.libelle)).toContain(
      "Ma feuille",
    );
  });

  it("libellés identiques en français et en anglais : rendus tels quels", () => {
    const finance = NAVIGATION.find((e) => e.libelle === "Finance");
    expect(finance).toBeDefined();
    if (finance) {
      expect(libelleEntree(finance, "en")).toBe("Finance");
      expect(libelleEntree(finance, "fr")).toBe("Finance");
    }
    expect(libelleSousPage({ libelle: "Corrections", libelleEn: "Corrections" }, "en")).toBe(
      "Corrections",
    );
  });

  it("onglets signatures et transcriptions de la mission", () => {
    const onglets = ongletsMissionCanaux(ROLES, "/missions/m1", "en");
    expect(onglets.map((o) => o.libelle)).toEqual(["Signatures", "Transcripts"]);
  });
});

describe("portail : menu, synthèse et compteurs", () => {
  it("le français du menu reprend NAVIGATION_PORTAIL", () => {
    const fr = libellesEntreesPortail(creerTraduire("fr"));
    for (const e of NAVIGATION_PORTAIL) expect(fr[e.id], e.id).toBe(e.libelle);
    expect(libelleEntreePortail({ id: "kpi", libelle: "KPI" }, "en")).toBe("KPIs");
  });

  it("libellé de section : accord d'après le nombre, code inconnu gardé", () => {
    const s = { code: "jalons_a_valider", libelle: "Jalon à valider", nombre: 1 };
    expect(libelleSectionSynthese(s, "fr")).toBe("Jalon à valider");
    expect(libelleSectionSynthese(s, "en")).toBe("Milestone to approve");
    expect(libelleSectionSynthese({ ...s, nombre: 3 }, "en")).toBe("Milestones to approve");
    expect(libelleSectionSynthese({ ...s, nombre: 0 }, "en")).toBe("Milestones to approve");
    expect(libelleSectionSynthese({ code: "inconnu", libelle: "Autre", nombre: 2 }, "en")).toBe(
      "Autre",
    );
  });

  it("compteurs : une phrase par accord", () => {
    expect(phraseCompteur(1, "decision", "fr")).toBe("1 décision attendue");
    expect(phraseCompteur(3, "decision", "fr")).toBe("3 décisions attendues");
    expect(phraseCompteur(3, "decision", "en")).toBe("3 decisions needed");
    expect(phraseCompteur(1, "point_attention", "en")).toBe("1 point of attention");
  });
});

describe("textes passés par t(fr, en)", () => {
  it("jours restants d'un appel d'offres", () => {
    expect(texteJoursRestantsLangue(-3, "fr")).toBe("dépassée de 3 jours");
    expect(texteJoursRestantsLangue(-3, "en")).toBe("overdue by 3 days");
    expect(texteJoursRestantsLangue(1, "en")).toBe("tomorrow");
  });

  it("notes des prévisions, identiques en français", () => {
    const r = {
      en_retard: { nombre: 2, montant: 100 },
      au_dela: { ca_carnet: 0, ca_pipeline: 0 },
      opportunites_sans_date: 0,
      opportunites_en_retard: 0,
      opportunites_sans_charge: 0,
      exclusions: { echeances_sans_taux_change: 0, opportunites_autre_devise: 1 },
      hypotheses: { delai_sans_date_mois: 3 },
    } as unknown as ReponsePrevisions;
    const f = (v: number) => `${v} F`;
    expect(notesPrevision(r, f, "fr")).toEqual([
      "2 échéance(s) en retard (100 F) comptée(s) dans le premier mois.",
      "1 opportunité(s) écartée(s) : devise différente de celle du cabinet.",
    ]);
    expect(notesPrevision(r, f, "en")[0]).toBe(
      "2 overdue due date(s) (100 F) counted in the first month.",
    );
  });

  it("aide à la saisie d'un montant, exemple dans la convention de la langue", () => {
    expect(aideMontant("XOF", "fr")).toBe("Montant entier, sans décimale (ex. 150 000).");
    expect(aideMontant("XOF", "en")).toBe("Whole amount, no decimals (e.g. 150,000).");
    expect(aideMontant("EUR", "en")).toBe("Up to two decimals (e.g. 1,500.50).");
  });

  it("descriptions des contrôles de clôture", () => {
    for (const c of CONTROLES_CLOTURE) {
      expect(descriptionControle(c, "fr")).toBe(CONTROLE_CLOTURE_DESCRIPTIONS[c]);
      const en = descriptionControle(c, "en");
      expect(en.length, c).toBeGreaterThan(10);
      expect(en, c).not.toBe(CONTROLE_CLOTURE_DESCRIPTIONS[c]);
    }
  });

  it("état de charge : version courte française distincte de l'anglais", () => {
    expect(ETAT_CHARGE.normal.court).toBe("Normale");
    expect(presentationEtatCharge("normal", "en").court).toBe("Normal");
    expect(presentationEtatCharge("indisponible", "en").libelle).toBe("Unavailable (no capacity)");
  });
});

describe("dates : mois dans la langue de l'interface", () => {
  it("espagnol et arabe (chiffres latins)", () => {
    expect(libelleDateCourte("2026-10-05", "es")).toMatch(/oct/);
    const ar = libelleDateCourte("2026-10-05", "ar");
    expect(ar).toMatch(/5/);
    expect(ar).toMatch(/أكتوبر/);
  });
});
