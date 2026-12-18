import { describe, expect, it } from "vitest";
import {
  aideMontant,
  decouperListe,
  joindreListe,
  lireMontant,
  lireNombre,
  normaliserNombreSaisi,
  montantUsuel,
  montantVersSaisie,
  texteOuNull,
} from "./saisie";

describe("lireNombre", () => {
  it("lit la virgule décimale et les espaces de milliers", () => {
    expect(lireNombre("2,5")).toBe(2.5);
    expect(lireNombre("1 500")).toBe(1500);
    expect(lireNombre("1 500,25")).toBe(1500.25);
    expect(lireNombre(" 8 ")).toBe(8);
  });

  it("renvoie null pour un champ vide et NaN pour un texte illisible", () => {
    expect(lireNombre("")).toBeNull();
    expect(lireNombre("   ")).toBeNull();
    expect(lireNombre("abc")).toBeNaN();
    expect(lireNombre("1,2,3")).toBeNaN();
    expect(lireNombre("1e5")).toBeNaN();
  });
});

describe("lireNombre en anglais (virgule = milliers seulement)", () => {
  it("lit les groupes de milliers et le point décimal", () => {
    expect(lireNombre("150,000", "en")).toBe(150000);
    expect(lireNombre("1,500.50", "en")).toBe(1500.5);
    expect(lireNombre("-1,250,000.75", "en")).toBe(-1250000.75);
    expect(lireNombre("2.5", "en")).toBe(2.5);
    expect(lireNombre("1 500", "en")).toBe(1500);
  });
  it("refuse une virgule qui n'est pas un séparateur de milliers, jamais lue autrement", () => {
    expect(lireNombre("2,5", "en")).toBeNaN();
    expect(lireNombre("1,50", "en")).toBeNaN();
    expect(lireNombre("1,5000", "en")).toBeNaN();
  });
  it("garde la lecture française par défaut (hors navigateur)", () => {
    expect(lireNombre("150,000")).toBe(150);
    expect(normaliserNombreSaisi("1 500,5", "fr")).toBe("1500.5");
    expect(normaliserNombreSaisi("15,5 %", "en")).toBe("15,5%");
  });
});

describe("lireMontant (vers unités mineures de l'API)", () => {
  it("garde le franc CFA entier", () => {
    expect(lireMontant("150 000", "XOF")).toBe(150_000);
    expect(lireMontant("150000", "XAF")).toBe(150_000);
    expect(lireMontant("1500,5", "XOF")).toBeNaN();
  });

  it("convertit l'euro et le dollar en centimes", () => {
    expect(lireMontant("1 234,50", "EUR")).toBe(123_450);
    expect(lireMontant("0,1", "USD")).toBe(10);
    expect(lireMontant("1,234", "EUR")).toBeNaN();
  });

  it("refuse un montant négatif ou illisible, accepte le vide", () => {
    expect(lireMontant("-5", "XOF")).toBeNaN();
    expect(lireMontant("dix", "XOF")).toBeNaN();
    expect(lireMontant("", "EUR")).toBeNull();
  });

  it("fait l'aller-retour avec montantVersSaisie", () => {
    expect(montantVersSaisie(123_450, "EUR")).toBe("1234,5");
    expect(lireMontant(montantVersSaisie(123_450, "EUR"), "EUR")).toBe(123_450);
    expect(montantVersSaisie(150_000, "XOF")).toBe("150000");
    expect(montantVersSaisie(null, "XOF")).toBe("");
    expect(montantUsuel(5, "USD")).toBe(0.05);
  });
});

describe("listes et textes", () => {
  it("découpe sur virgule, point-virgule ou retour à la ligne, sans doublon ni vide", () => {
    expect(decouperListe("audit, finance ;RH\nfinance, ,")).toEqual(["audit", "finance", "RH"]);
    expect(decouperListe("")).toEqual([]);
    expect(joindreListe(["a", "b"])).toBe("a, b");
    expect(joindreListe(null)).toBe("");
  });

  it("transforme un texte vide en null", () => {
    expect(texteOuNull("  ")).toBeNull();
    expect(texteOuNull(" SA ")).toBe("SA");
  });
});

describe("lireNombre en espagnol (virgule décimale, milliers à l'espace ou au point)", () => {
  it("lit la virgule décimale et les espaces de milliers comme en français", () => {
    expect(lireNombre("2,5", "es")).toBe(2.5);
    expect(lireNombre("1 500,5", "es")).toBe(1500.5);
    expect(lireNombre("1 500", "es")).toBe(1500);
    expect(normaliserNombreSaisi("1 500,5", "es")).toBe("1500.5");
    expect(lireNombre("2.5", "es")).toBe(2.5);
  });
  it("lit le point comme séparateur de milliers quand il n'y a aucune ambiguïté", () => {
    expect(lireNombre("12.345,5", "es")).toBe(12345.5);
    expect(lireNombre("1.500,5", "es")).toBe(1500.5);
    expect(lireNombre("1.250.000", "es")).toBe(1250000);
    expect(lireNombre("-1.250.000,75", "es")).toBe(-1250000.75);
  });
  it("refuse « 1.500 » (milliers en es-ES, décimal ailleurs) plutôt que de deviner", () => {
    expect(lireNombre("1.500", "es")).toBeNaN();
    expect(lireNombre("1.5.5", "es")).toBeNaN();
    expect(lireNombre("1,2,3", "es")).toBeNaN();
  });
  it("lit les montants", () => {
    expect(lireMontant("1.234,50", "EUR", "es")).toBe(123_450);
    expect(lireMontant("150 000", "XOF", "es")).toBe(150_000);
    expect(lireMontant("1500,5", "XOF", "es")).toBeNaN();
    expect(lireMontant("1.500", "XOF", "es")).toBeNaN();
    expect(lireMontant("", "EUR", "es")).toBeNull();
  });
});

describe("lireNombre en arabe", () => {
  it("lit les chiffres latins, arabo-indiens et persans", () => {
    expect(lireNombre("1500", "ar")).toBe(1500);
    expect(lireNombre("١٥٠٠", "ar")).toBe(1500);
    expect(lireNombre("۱۵۰۰", "ar")).toBe(1500);
    expect(lireNombre("٠", "ar")).toBe(0);
  });
  it("lit la décimale « . », « ٫ » et la virgule isolée", () => {
    expect(lireNombre("2.5", "ar")).toBe(2.5);
    expect(lireNombre("٢٫٥", "ar")).toBe(2.5);
    expect(lireNombre("2,5", "ar")).toBe(2.5);
    expect(lireNombre("2،5", "ar")).toBe(2.5);
    expect(lireNombre("0,500", "ar")).toBe(0.5);
    expect(lireNombre("-2,5", "ar")).toBe(-2.5);
  });
  it("lit les milliers « , », « ، », « ٬ » en groupes de 3 chiffres exacts", () => {
    expect(lireNombre("1,500", "ar")).toBe(1500);
    expect(lireNombre("1،500", "ar")).toBe(1500);
    expect(lireNombre("١٬٥٠٠", "ar")).toBe(1500);
    expect(lireNombre("١٬٢٥٠٬٠٠٠", "ar")).toBe(1250000);
    expect(lireNombre("1,500.5", "ar")).toBe(1500.5);
    expect(lireNombre("١٬٥٠٠٫٥", "ar")).toBe(1500.5);
    expect(lireNombre("1 500", "ar")).toBe(1500);
  });
  it("refuse tout ce qui est douteux, jamais lu autrement en silence", () => {
    expect(lireNombre("1,5,5", "ar")).toBeNaN();
    expect(lireNombre("1,500,5", "ar")).toBeNaN();
    expect(lireNombre("1,500،000", "ar")).toBeNaN();
    expect(lireNombre("1٬5", "ar")).toBeNaN();
    expect(lireNombre("1.5.5", "ar")).toBeNaN();
    expect(lireNombre("1.5٫5", "ar")).toBeNaN();
    expect(lireNombre("1,5.5", "ar")).toBeNaN();
    expect(lireNombre("12,34,567", "ar")).toBeNaN();
    expect(lireNombre("abc", "ar")).toBeNaN();
    expect(lireNombre("1e5", "ar")).toBeNaN();
    expect(lireNombre("1.", "ar")).toBeNaN();
  });
  it("renvoie null pour un champ vide", () => {
    expect(lireNombre("", "ar")).toBeNull();
    expect(lireNombre("  ", "ar")).toBeNull();
  });
  it("lit les montants", () => {
    expect(lireMontant("١٬٢٣٤٫٥٠", "EUR", "ar")).toBe(123_450);
    expect(lireMontant("1,234.50", "EUR", "ar")).toBe(123_450);
    expect(lireMontant("١٥٠٬٠٠٠", "XOF", "ar")).toBe(150_000);
    expect(lireMontant("1500.5", "XOF", "ar")).toBeNaN();
    expect(lireMontant("-5", "XOF", "ar")).toBeNaN();
    expect(lireMontant("", "EUR", "ar")).toBeNull();
  });
});

describe("chiffres arabo-indiens collés dans une autre langue", () => {
  it("sont convertis avant toute lecture", () => {
    expect(lireNombre("١٢٣", "fr")).toBe(123);
    expect(lireNombre("٢,٥", "fr")).toBe(2.5);
    expect(lireNombre("۱۵۰", "en")).toBe(150);
    expect(normaliserNombreSaisi("١٢", "es")).toBe("12");
  });
});

describe("aideMontant", () => {
  it("français, puis anglais pour en, es et ar", () => {
    expect(aideMontant("XOF")).toContain("Montant entier");
    expect(aideMontant("EUR", "en")).toContain("Up to two decimals");
    expect(aideMontant("EUR", "es")).toContain("1500,50");
    expect(aideMontant("XOF", "ar")).toContain("Whole amount");
  });
});
