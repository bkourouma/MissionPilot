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
