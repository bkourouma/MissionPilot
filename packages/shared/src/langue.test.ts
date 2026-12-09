import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  catalogueGlobal,
  creerRechercheCatalogue,
  creerTraduire,
  flecheFin,
  traduireValeurs,
  type Catalogue,
  directionDe,
  LANGUES,
  LIBELLES_LANGUES,
  LOCALES_INTL,
  estLangue,
  libelleRole,
  resoudreLangue,
  ROLE_LIBELLES_EN,
  TOUS_LES_ROLES,
} from "./index";

describe("langue de l'interface", () => {
  it("le choix explicite prime sur Accept-Language", () => {
    expect(resoudreLangue("en", "fr-FR,fr;q=0.9")).toBe("en");
    expect(resoudreLangue("fr", "en-US,en;q=0.9")).toBe("fr");
  });

  it("sans choix, la première langue reconnue d'Accept-Language", () => {
    expect(resoudreLangue(undefined, "de-DE,en-GB;q=0.8,fr;q=0.5")).toBe("en");
    expect(resoudreLangue(null, "EN-us")).toBe("en");
  });

  it("à défaut, le français ; une valeur inconnue est ignorée", () => {
    expect(resoudreLangue(undefined, undefined)).toBe("fr");
    expect(resoudreLangue("de", "de-DE")).toBe("fr");
    expect(estLangue("de")).toBe(false);
  });

  it("reconnaît les quatre langues, régions d'Accept-Language comprises", () => {
    expect(resoudreLangue("es", "de-DE")).toBe("es");
    expect(resoudreLangue("ar", "fr")).toBe("ar");
    expect(resoudreLangue(undefined, "ar-SA,ar;q=0.9,en;q=0.5")).toBe("ar");
    expect(resoudreLangue(undefined, "es-MX,es;q=0.9")).toBe("es");
    expect(resoudreLangue(undefined, "de,AR;q=0.4")).toBe("ar");
  });

  it("direction, locale et autonyme de chaque langue", () => {
    expect(LANGUES).toEqual(["fr", "en", "es", "ar"]);
    expect(directionDe("ar")).toBe("rtl");
    for (const l of ["fr", "en", "es"] as const) expect(directionDe(l)).toBe("ltr");
    expect(LOCALES_INTL).toEqual({ fr: "fr-FR", en: "en-GB", es: "es-ES", ar: "ar-u-nu-latn" });
    expect(LIBELLES_LANGUES.ar).toBe("العربية");
    expect(LIBELLES_LANGUES.es).toBe("Español");
    expect(new Intl.NumberFormat(LOCALES_INTL.ar).format(1234.5)).toMatch(/^[0-9.,]+$/);
  });

  it("t(fr, en) rend la version de la langue", () => {
    expect(creerTraduire("fr")("Enregistrer", "Save")).toBe("Enregistrer");
    expect(creerTraduire("en")("Enregistrer", "Save")).toBe("Save");
    // es et ar sans catalogue : l'anglais, jamais le français
    expect(creerTraduire("es")("Enregistrer", "Save")).toBe("Save");
    expect(creerTraduire("ar", null)("Enregistrer", "Save")).toBe("Save");
  });

  it("chaque rôle a un libellé anglais", () => {
    for (const role of TOUS_LES_ROLES) expect(ROLE_LIBELLES_EN[role]).toBeTruthy();
    expect(libelleRole("associe", "en")).toBe("Partner");
    expect(libelleRole("associe")).toBe("Associé");
  });
});

describe("repli sur le catalogue global (globalThis.__MP_CATALOGUE__)", () => {
  type Global = { __MP_CATALOGUE__?: Partial<Record<string, unknown>> };
  const g = globalThis as Global;
  const ES: Catalogue = {
    exact: { Enregistrer: "Guardar", Associé: "Socio", Brouillon: "Borrador", Validé: "Validado" },
    motifs: { "{0} jours": "{0} días" },
  };
  const AR: Catalogue = { exact: { Enregistrer: "حفظ" } };

  beforeEach(() => {
    delete g.__MP_CATALOGUE__;
  });
  afterEach(() => {
    delete g.__MP_CATALOGUE__;
  });

  it("sans catalogue explicite, es et ar lisent le catalogue global de leur langue", () => {
    g.__MP_CATALOGUE__ = { es: ES, ar: AR };
    expect(creerTraduire("es")("Enregistrer", "Save")).toBe("Guardar");
    expect(creerTraduire("es")("3 jours", "3 days")).toBe("3 días");
    expect(creerTraduire("ar")("Enregistrer", "Save")).toBe("حفظ");
    // texte inconnu : l'anglais, jamais le français
    expect(creerTraduire("es")("Inconnu", "Unknown")).toBe("Unknown");
    expect(creerTraduire("ar")("Brouillon", "Draft")).toBe("Draft");
  });

  it("fr et en ignorent le catalogue global ; null force l'anglais", () => {
    g.__MP_CATALOGUE__ = { es: ES };
    expect(creerTraduire("fr")("Enregistrer", "Save")).toBe("Enregistrer");
    expect(creerTraduire("en")("Enregistrer", "Save")).toBe("Save");
    expect(creerTraduire("es", null)("Enregistrer", "Save")).toBe("Save");
  });

  it("un catalogue explicite prime sur le global", () => {
    g.__MP_CATALOGUE__ = { es: ES };
    const autre: Catalogue = { exact: { Enregistrer: "Salvar" } };
    expect(creerTraduire("es", autre)("Enregistrer", "Save")).toBe("Salvar");
  });

  it("le global est lu à l'appel : un t créé avant la publication traduit ensuite", () => {
    const t = creerTraduire("es");
    expect(t("Enregistrer", "Save")).toBe("Save");
    g.__MP_CATALOGUE__ = { es: ES };
    expect(t("Enregistrer", "Save")).toBe("Guardar");
  });

  it("un global de forme invalide est ignoré (anglais), sans exception", () => {
    g.__MP_CATALOGUE__ = { es: { exact: { Enregistrer: 42 } }, ar: "nimporte" };
    expect(catalogueGlobal("es")).toBeNull();
    expect(catalogueGlobal("ar")).toBeNull();
    expect(creerTraduire("es")("Enregistrer", "Save")).toBe("Save");
  });

  it("la recherche reste compilée une fois par catalogue (mémoïsation)", () => {
    g.__MP_CATALOGUE__ = { es: ES };
    expect(creerTraduire("es")("Enregistrer", "Save")).toBe("Guardar");
    expect(creerRechercheCatalogue(ES)).toBe(creerRechercheCatalogue(ES));
    expect(catalogueGlobal("es")).toBe(ES);
  });
});

describe("traduireValeurs (tables fr / en de même forme)", () => {
  const ES: Catalogue = {
    exact: { Associé: "Socio", Brouillon: "Borrador", Validé: "Validado", Ouvert: "Abierto" },
  };
  const FR = { brouillon: "Brouillon", valide: "Validé", code: "B1" } as const;
  const EN = { brouillon: "Draft", valide: "Approved", code: "B1" } as const;

  afterEach(() => {
    delete (globalThis as { __MP_CATALOGUE__?: unknown }).__MP_CATALOGUE__;
  });

  it("fr rend la table française, en la table anglaise", () => {
    expect(traduireValeurs("fr", FR, EN)).toBe(FR);
    expect(traduireValeurs("en", FR, EN)).toBe(EN);
  });

  it("es traduit chaque texte français au même emplacement, l'anglais en repli", () => {
    const rendu = traduireValeurs("es", { ...FR, autre: "Fermé" }, { ...EN, autre: "Closed" }, ES);
    expect(rendu).toEqual({
      brouillon: "Borrador",
      valide: "Validado",
      code: "B1",
      autre: "Closed",
    });
  });

  it("objets imbriqués et listes d'options", () => {
    const fr = [{ valeur: "o", libelle: "Ouvert", n: 1 }];
    const en = [{ valeur: "o", libelle: "Open", n: 1 }];
    expect(traduireValeurs("es", fr, en, ES)).toEqual([{ valeur: "o", libelle: "Abierto", n: 1 }]);
  });

  it("chaîne seule, global, et sans catalogue (anglais)", () => {
    expect(traduireValeurs("es", "Associé", "Partner", ES)).toBe("Socio");
    expect(traduireValeurs("ar", FR, EN)).toBe(EN);
    (globalThis as { __MP_CATALOGUE__?: unknown }).__MP_CATALOGUE__ = { es: ES };
    expect(traduireValeurs("es", FR, EN).brouillon).toBe("Borrador");
  });

  it("mémoïse par (catalogue, table anglaise, table française)", () => {
    expect(traduireValeurs("es", FR, EN, ES)).toBe(traduireValeurs("es", FR, EN, ES));
  });

  it("flecheFin suit le sens de lecture", () => {
    expect(flecheFin("fr")).toBe("→");
    expect(flecheFin("es")).toBe("→");
    // marques RLM : la flèche garde le sens arabe entre deux termes latins
    expect(flecheFin("ar")).toBe("‏←‏");
  });
});
