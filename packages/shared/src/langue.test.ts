import { describe, expect, it } from "vitest";
import {
  creerTraduire,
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
