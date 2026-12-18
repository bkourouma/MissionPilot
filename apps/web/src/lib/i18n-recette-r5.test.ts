import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Langue, QuestionQuestionnaire, Role } from "@missionpilot/shared";
import { optionsJours } from "./cabinet";
import { suggestionsPour } from "./copilote";
import { couleurBadge } from "./decoupage";
import { creerChargeurCatalogue } from "./i18n/chargeur-catalogue";
import { libelleCheminAnomalie } from "./notation-augmentee-erreurs";
import { libelleEtape as libelleEtapeOpportunite } from "./pipeline";
import { descriptionGraphique, TRAITS, TRAITS_EN } from "./plan-graphique";
import { resumeCouverture } from "./plan-cascade";
import { libelleDecalage, resumeRecalage } from "./plan-feuille-de-route";
import { formaterValeur, libelleScenario, type ResultatPlan, SCENARIOS } from "./plan-modele";
import { libelleStatutContenu, messageEcriture } from "./plan-strategique";
import {
  annonceVisibilite,
  echeance,
  etatQuestionnaire,
  finEcheance,
  libelleMode,
  messageRefus,
  texteProgression,
  texteSauvegarde,
  type QuestionnairePortail,
} from "./portail-questionnaires";
import { aideChamp, lireSaisie } from "./portail-questionnaires-saisie";
import { libelleEtape as libelleEtapePipeline } from "./previsions";
import { datesEnvoi, resumeEnvoi, texteRelances } from "./questionnaires-libelles";

/*
 * Troisième recette i18n (R5) : branches `langue !== "fr"` qui rendaient l'anglais en es et en ar
 * (questionnaire du portail, plans, évaluations), paires identiques écartées par l'extracteur
 * (« Qualification ») et tables sans catalogue (jours, suggestions du copilote). Le catalogue
 * généré est publié comme au rendu (`globalThis.__MP_CATALOGUE__`) : es et ar doivent rendre la
 * traduction, jamais l'anglais ; le français ne change pas d'un caractère.
 */

const DOSSIER_CATALOGUES = path.resolve(__dirname, "../i18n/catalogues");
const global_ = globalThis as { __MP_CATALOGUE__?: Record<string, unknown> };

beforeAll(() => {
  const chargeur = creerChargeurCatalogue(DOSSIER_CATALOGUES);
  global_.__MP_CATALOGUE__ = { es: chargeur.catalogue("es"), ar: chargeur.catalogue("ar") };
});
afterAll(() => {
  delete global_.__MP_CATALOGUE__;
});

const AUJ = "2027-01-15";

function questionnaire(
  statut: "envoye" | "clos",
  reponse: "non_commence" | "brouillon" | "soumise",
  dateLimite: string | null = null,
  mode = "individuel",
): Pick<QuestionnairePortail, "statut" | "mode" | "date_limite" | "reponse"> {
  return {
    statut,
    mode,
    date_limite: dateLimite,
    reponse: { statut: reponse, soumission: null },
  } as unknown as Pick<QuestionnairePortail, "statut" | "mode" | "date_limite" | "reponse">;
}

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

describe("questionnaire du portail : es et ar ne retombent plus sur l'anglais", () => {
  it("état affiché, mode de réponse, progression", () => {
    traduit((l) => etatQuestionnaire(questionnaire("envoye", "non_commence"), AUJ, l).libelle);
    traduit(
      (l) => etatQuestionnaire(questionnaire("envoye", "brouillon", "2027-01-10"), AUJ, l).libelle,
    );
    traduit((l) => etatQuestionnaire(questionnaire("clos", "brouillon"), AUJ, l).libelle);
    traduit((l) => libelleMode("collectif", null, l));
    traduit((l) => libelleMode("par_fonction", "DAF", l));
    const p = {
      pourcentage: 0,
      complet: false,
      obligatoires_visibles: 16,
      obligatoires_repondues: 0,
    };
    traduit((l) => texteProgression(p, l));
    traduit((l) => texteProgression({ ...p, obligatoires_repondues: 4 }, l));
    expect(etatQuestionnaire(questionnaire("envoye", "non_commence"), AUJ, "es").libelle).toBe(
      "Por empezar",
    );
    expect(libelleMode("collectif", null, "ar")).toBe("إجابة مشتركة على مستوى الشركة");
    expect(texteProgression(p, "es")).toBe("0 pregunta obligatoria de 16 respondida");
  });

  it("le français reste mot pour mot celui d'avant", () => {
    const p = {
      pourcentage: 0,
      complet: false,
      obligatoires_visibles: 16,
      obligatoires_repondues: 0,
    };
    expect(texteProgression(p)).toBe("0 question obligatoire sur 16 renseignée");
    expect(texteProgression({ ...p, obligatoires_repondues: 4 })).toBe(
      "4 questions obligatoires sur 16 renseignées",
    );
    expect(texteProgression({ ...p, obligatoires_visibles: 0 })).toBe(
      "Aucune question obligatoire à renseigner",
    );
    expect(
      etatQuestionnaire(questionnaire("envoye", "non_commence", "2027-01-10"), AUJ).libelle,
    ).toBe("À commencer, date limite dépassée");
    expect(libelleMode("par_fonction", "DAF")).toBe("Réponse en tant que DAF");
    expect(libelleMode("inconnu")).toBe("Réponse individuelle");
    expect(echeance("2027-01-15", AUJ)?.texte).toMatch(/^Date limite : aujourd'hui \(/);
    expect(annonceVisibilite(2, 1)).toBe(
      "2 nouvelles questions sont affichées et une question n'est plus affichée.",
    );
  });

  it("date limite, fins de saisie, refus de l'API, sauvegarde", () => {
    traduit((l) => echeance("2027-01-10", AUJ, l)?.texte);
    traduit((l) => echeance("2027-01-20", AUJ, l)?.texte);
    traduit((l) => finEcheance({ reponse: { statut: "brouillon" } } as never, 0, l).titre);
    traduit((l) => finEcheance({ reponse: { statut: "brouillon" } } as never, 0, l).message);
    traduit((l) => messageRefus("clos", "individuel", "brouillon", undefined, l));
    traduit((l) => messageRefus("verrouille", "collectif", "envoi", undefined, l));
    traduit((l) => texteSauvegarde("hors_ligne", null, undefined, l));
    traduit((l) => annonceVisibilite(1, 3, l));
    expect(finEcheance({ reponse: { statut: "brouillon" } } as never, 0, "es").message).toContain(
      "Las respuestas siguientes se habían guardado como borrador",
    );
  });

  it("aides et contrôles des champs", () => {
    const nombre = {
      id: "q1",
      type: "numerique",
      libelle: "Effectif",
      obligatoire: false,
      min: 1,
      max: 50,
      entier: true,
    } as unknown as QuestionQuestionnaire;
    const choix = {
      id: "q2",
      type: "choix_multiple",
      libelle: "Canaux",
      obligatoire: false,
      options: [
        { code: "a", libelle: "A" },
        { code: "b", libelle: "B" },
        { code: "c", libelle: "C" },
      ],
      minSelections: 2,
      maxSelections: 3,
    } as unknown as QuestionQuestionnaire;
    traduit((l) => aideChamp(nombre, l));
    traduit((l) => aideChamp(choix, l));
    traduit((l) => {
      const r = lireSaisie(nombre, "99", l);
      return r.ok ? null : r.message;
    });
    expect(aideChamp(nombre)).toBe("Entre 1 et 50, nombre entier.");
    expect(aideChamp(choix)).toBe("Cochez entre 2 et 3 choix.");
  });

  it("suivi des envois côté cabinet", () => {
    const envoi = { statut: "envoye", mode: "individuel", repondants: 3, reponses_soumises: 1 };
    traduit((l) => resumeEnvoi(envoi as never, l));
    traduit((l) => texteRelances(2, l));
    expect(resumeEnvoi(envoi as never)).toBe("1 réponse soumise sur 3");
    expect(resumeEnvoi({ ...envoi, statut: "brouillon" } as never)).toBe(
      "3 répondants désignés, non envoyé",
    );
    expect(resumeEnvoi({ ...envoi, mode: "collectif" } as never)).toBe(
      "Réponse partagée soumise · 3 répondants",
    );
    const dates = {
      statut: "envoye",
      cree_le: "2027-01-02T10:00:00Z",
      envoye_le: null,
      clos_le: null,
      date_limite: null,
      relances_auto: true,
    };
    expect(datesEnvoi(dates as never)).toMatch(/^créé le .+ · relances automatiques actives$/);
    expect(datesEnvoi(dates as never, "es")).toMatch(
      /^creado el .+ · recordatorios automáticos activos$/,
    );
  });
});

describe("libellés sans catalogue (recette n° 3, point 2)", () => {
  it("couleurs du découpage, jours de la semaine, suggestions du copilote", () => {
    traduit((l) => couleurBadge("vert", l)?.libelle);
    traduit((l) => optionsJours(l)[0]?.libelle);
    traduit((l) => suggestionsPour(["associe" as Role], l)[0]);
    expect(couleurBadge("rouge")?.libelle).toBe("Dépassement");
    expect(optionsJours("es").map((o) => o.libelle)).toEqual([
      "Lunes",
      "Martes",
      "Miércoles",
      "Jueves",
      "Viernes",
      "Sábado",
      "Domingo",
    ]);
    // « Cherche » reste une suggestion à compléter (espace final) dans chaque langue.
    for (const l of ["fr", "en", "es", "ar"] as const) {
      expect(suggestionsPour(["associe" as Role], l).at(-1), l).toMatch(/\s$/);
    }
  });

  it("« Qualification » (identique en anglais) est traduite en es et en ar", () => {
    for (const libelleEtape of [libelleEtapeOpportunite, libelleEtapePipeline]) {
      expect(libelleEtape("qualification")).toBe("Qualification");
      expect(libelleEtape("qualification", "en")).toBe("Qualification");
      expect(libelleEtape("qualification", "es")).toBe("Calificación");
      expect(libelleEtape("qualification", "ar")).toBe("التأهيل");
      expect(libelleEtape("negociation", "es")).not.toBe("Negotiation");
    }
  });
});

describe("plans : messages convertis en t(fr, en)", () => {
  it("feuille de route et cascade : traduits en es / ar, français inchangé", () => {
    traduit((l) => libelleDecalage(46, l));
    const recalage = { nombre_recalees: 2, nombre_conflits: 1, fin: null };
    traduit((l) => resumeRecalage({ recalage } as never, l));
    expect(resumeRecalage({ recalage } as never)).toBe("2 initiatives à recaler, 1 conflit.");
    const couverture = {
      noeuds_actifs: 8,
      noeuds_avec_porteur: 5,
      taux_porteurs: 63,
      objectifs: 2,
      objectifs_avec_kpi: 1,
      taux_kpi: 50,
    };
    traduit((l) => resumeCouverture({ couverture } as never, l));
    expect(resumeCouverture({ couverture } as never)).toBe(
      "5 nœuds sur 8 ont un porteur (63 %) ; 1 objectif sur 2 a un KPI (50 %).",
    );
    expect(resumeCouverture({ couverture } as never, "en")).toBe(
      "5 of 8 nodes have an owner (63 %); 1 of 2 objectives has a KPI (50 %).",
    );
  });

  it("message d'écriture d'un contenu du plan", () => {
    const e = { version: 3, statut_contenu: "brouillon_ia" } as never;
    traduit((l) => messageEcriture("version", e, true, l));
    expect(messageEcriture("version", e, false)).toBe(
      `Version 3 enregistrée au statut « ${libelleStatutContenu("brouillon_ia")} » : elle doit être validée par un responsable de la mission.`,
    );
  });

  it("description du graphique : phrases écrites en entier, d'accord avec les libellés", () => {
    const plan = { alertes: [] } as unknown as ResultatPlan;
    const r = { base: plan, optimiste: plan, pessimiste: plan };
    const fr = descriptionGraphique(r);
    const en = descriptionGraphique(r, "en");
    for (const s of SCENARIOS) {
      expect(fr).toContain(`${libelleScenario(s).toLowerCase()} en ${TRAITS[s]}`);
      expect(en).toContain(`${libelleScenario(s, "en").toLowerCase()} as ${TRAITS_EN[s]}`);
    }
    traduit((l) => descriptionGraphique(r, l));
  });
});

describe("branches « non français » restantes converties", () => {
  it("parties d'un item de la notation augmentée", () => {
    for (const chemin of ["pratique", "echelle.libelles", "ancrages", "dureeSecondes"]) {
      traduit((l) => libelleCheminAnomalie(chemin, l));
    }
    expect(libelleCheminAnomalie("echelle.niveaux")).toBe("Échelle");
    expect(libelleCheminAnomalie("inconnu", "es")).toBe("");
  });

  it("durées en jours du modèle financier (espace insécable conservée)", () => {
    expect(formaterValeur("jours", 120, "XOF")).toBe("120 jours");
    expect(formaterValeur("jours", 120, "XOF", "en")).toBe("120 days");
    expect(formaterValeur("jours", 120, "XOF", "es")).toBe("120 días");
    traduit((l) => formaterValeur("jours", 400, "XOF", l));
  });
});
