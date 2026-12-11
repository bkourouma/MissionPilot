import { describe, expect, it } from "vitest";
import {
  compilerMotif,
  creerRechercheCatalogue,
  creerTraduire,
  estCatalogue,
  MEMO_MAX,
  placeholdersDe,
  type Catalogue,
} from "./index";

const CATALOGUE: Catalogue = {
  exact: { Enregistrer: "Guardar", Mission: "Misión", "Bonjour, monde": "Hola, mundo" },
  motifs: {
    "{0} jours restants": "{0} días restantes",
    "Mission {0} introuvable ({1})": "({1}) misión {0} no encontrada",
    "Bonjour {0}.": "Hola {0}.",
    "Facture {0}": "Factura {0}",
    "Facture {0} échue": "Factura {0} vencida",
    "{0} (a+b)": "{0} [a+b]",
  },
};

describe("catalogue es/ar", () => {
  const t = creerTraduire("es", CATALOGUE);

  it("texte exact d'abord", () => {
    expect(t("Enregistrer", "Save")).toBe("Guardar");
    expect(t("Bonjour, monde", "Hello")).toBe("Hola, mundo");
  });

  it("motifs à placeholders, réordonnés et traduits quand la valeur est connue", () => {
    expect(t("3 jours restants", "3 days left")).toBe("3 días restantes");
    expect(t("Mission Alpha introuvable (404)", "x")).toBe("(404) misión Alpha no encontrada");
    expect(t("Bonjour Mission.", "Hello")).toBe("Hola Misión.");
  });

  it("le motif le plus précis (suffixe littéral) gagne sur le plus large", () => {
    expect(t("Facture 12 échue", "x")).toBe("Factura 12 vencida");
    expect(t("Facture 12", "x")).toBe("Factura 12");
  });

  it("motif sans préfixe littéral et caractères spéciaux échappés", () => {
    expect(t("ab (a+b)", "x")).toBe("ab [a+b]");
    expect(t("ab (aab)", "x")).toBe("x");
  });

  it("repli sur l'anglais (jamais le français) quand rien ne correspond", () => {
    expect(t("Texte inconnu", "Unknown text")).toBe("Unknown text");
    expect(t("Facture", "Invoice")).toBe("Invoice");
  });

  it("fr et en ignorent le catalogue", () => {
    expect(creerTraduire("fr", CATALOGUE)("Enregistrer", "Save")).toBe("Enregistrer");
    expect(creerTraduire("en", CATALOGUE)("Enregistrer", "Save")).toBe("Save");
  });

  it("mémoïse sans changer le résultat, et ne confond pas les propriétés d'Object", () => {
    const chercher = creerRechercheCatalogue(CATALOGUE);
    expect(chercher("2 jours restants")).toBe(chercher("2 jours restants"));
    expect(chercher("constructor")).toBeUndefined();
    expect(chercher("__proto__")).toBeUndefined();
  });

  it("le memo est plafonné et reste exact après vidage", () => {
    const chercher = creerRechercheCatalogue({ exact: {}, motifs: { "N {0}": "n {0}" } });
    for (let i = 0; i < MEMO_MAX + 10; i++) expect(chercher(`N ${i}`)).toBe(`n ${i}`);
    expect(chercher("N 1")).toBe("n 1");
    expect(chercher("autre")).toBeUndefined();
  });

  it("un même objet Catalogue n'est compilé qu'une fois (WeakMap)", () => {
    expect(creerRechercheCatalogue(CATALOGUE)).toBe(creerRechercheCatalogue(CATALOGUE));
    expect(creerRechercheCatalogue({ ...CATALOGUE })).not.toBe(creerRechercheCatalogue(CATALOGUE));
    const t1 = creerTraduire("es", CATALOGUE);
    const t2 = creerTraduire("es", CATALOGUE);
    expect(t1("2 jours restants", "x")).toBe(t2("2 jours restants", "x"));
  });

  it("reste rapide sur beaucoup de motifs", () => {
    const motifs: Record<string, string> = {};
    for (let i = 0; i < 3000; i++) motifs[`Libellé ${i} : {0} sur {1}`] = `Etiqueta ${i}: {0}/{1}`;
    const chercher = creerRechercheCatalogue({ exact: {}, motifs });
    const debut = performance.now();
    for (let i = 0; i < 3000; i++) chercher(`Libellé ${i} : ${i} sur 9`);
    for (let i = 0; i < 3000; i++) chercher(`Inconnu ${i}`);
    expect(chercher("Libellé 42 : 1 sur 2")).toBe("Etiqueta 42: 1/2");
    expect(performance.now() - debut).toBeLessThan(500);
  });
});

describe("motifs à suffixe de pluriel (placeholder vide)", () => {
  const motifs = {
    "{0} jour{1}": "{0} día{1}",
    "{0} ({1} mission{2})": "{0} ({1} misión{2})",
    "Signé{0}": "Firmado{0}",
    "Mission {0} introuvable": "Misión {0} no encontrada",
    "Total : {0}": "Total: {0}",
  };
  const es = creerTraduire("es", { exact: { s: "s" }, motifs });
  const ar = creerTraduire("ar", {
    exact: { s: "" },
    motifs: {
      "{0} jour{1}": "{0}{1} يوم",
      "{0} ({1} mission{2})": "{0} (المهام: {1}{2})",
    },
  });

  it("un suffixe vide (singulier) est reconnu, comme le pluriel", () => {
    expect(es("1 jour", "x")).toBe("1 día");
    expect(es("3 jours", "x")).toBe("3 días");
    expect(es("Alpha (1 mission)", "x")).toBe("Alpha (1 misión)");
    expect(es("Alpha (3 missions)", "x")).toBe("Alpha (3 misións)");
    expect(es("Signé", "x")).toBe("Firmado");
  });

  it("en arabe, le suffixe de pluriel capté (« s » ou vide) est neutralisé", () => {
    expect(ar("1 jour", "x")).toBe("1 يوم");
    expect(ar("3 jours", "x")).toBe("3 يوم");
    expect(ar("Alpha (1 mission)", "x")).toBe("Alpha (المهام: 1)");
    expect(ar("Alpha (3 missions)", "x")).toBe("Alpha (المهام: 3)");
  });

  it("un placeholder séparé par une espace exige toujours une valeur", () => {
    expect(es("Mission  introuvable", "x")).toBe("x");
    expect(es("Mission A introuvable", "x")).toBe("Misión A no encontrada");
    expect(compilerMotif("Mission {0} introuvable").regex.test("Mission  introuvable")).toBe(false);
  });

  it("compilerMotif : *? seulement collé à un littéral ou en fin de gabarit", () => {
    expect(compilerMotif("{0} jour{1}").regex.exec("1 jour")?.slice(1)).toEqual(["1", ""]);
    expect(compilerMotif("{0} jour{1}").regex.exec("1 jours")?.slice(1)).toEqual(["1", "s"]);
    expect(compilerMotif("{0}{1}").regex.exec("ab")?.slice(1)).toEqual(["a", "b"]);
    expect(compilerMotif("{0} jour{1}").regex.test(" jour")).toBe(false);
  });

  it("priorité conservée : exact avant motif, motif le plus précis avant le plus large", () => {
    const t = creerTraduire("es", {
      exact: { "1 jour": "un día" },
      motifs: { "{0} jour{1}": "{0} día{1}", "{0} jour{1} ouvré{2}": "{0} día{1} hábil{2}" },
    });
    expect(t("1 jour", "x")).toBe("un día");
    expect(t("2 jours", "x")).toBe("2 días");
    expect(t("1 jour ouvré", "x")).toBe("1 día hábil");
    expect(t("2 jours ouvrés", "x")).toBe("2 días hábils");
  });
});

describe("outils de catalogue", () => {
  it("compilerMotif ancre et capture", () => {
    const { regex, prefixe } = compilerMotif("Total : {0} {1}");
    expect(prefixe).toBe("Total : ");
    expect(regex.exec("Total : 5 EUR")?.slice(1)).toEqual(["5", "EUR"]);
    expect(regex.exec("Sous Total : 5 EUR")).toBeNull();
  });

  it("placeholdersDe liste les index distincts", () => {
    expect(placeholdersDe("{1} et {0} puis {1}")).toEqual(["0", "1"]);
  });

  it("estCatalogue valide la forme", () => {
    expect(estCatalogue({ exact: { a: "b" } })).toBe(true);
    expect(estCatalogue({ exact: { a: "b" }, motifs: { "{0}": "{0}" } })).toBe(true);
    expect(estCatalogue({ exact: { a: 1 } })).toBe(false);
    expect(estCatalogue({ motifs: {} })).toBe(false);
    expect(estCatalogue(null)).toBe(false);
  });
});
