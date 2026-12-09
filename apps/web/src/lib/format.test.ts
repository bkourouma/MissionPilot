import { describe, expect, it } from "vitest";
import {
  formaterDate,
  formaterDateHeure,
  formaterJours,
  formaterMontantMineur,
  formaterNombre,
  formaterPourcentage,
  libelleUnite,
  libelleDevise,
  lireDate,
  VALEUR_ABSENTE,
} from "./format";

/** Remplace les espaces insécables par des espaces simples pour des attentes lisibles. */
const lisible = (s: string) => s.replace(/[\u00a0\u202f]/g, " ");

describe("formaterMontantMineur (unités mineures de l'API)", () => {
  it("affiche le franc CFA sans décimales, avec séparateur de milliers", () => {
    expect(lisible(formaterMontantMineur(1_500_000, "XOF"))).toBe("1 500 000 FCFA");
    expect(lisible(formaterMontantMineur(1_500_000, "XAF"))).toBe("1 500 000 FCFA");
    expect(lisible(formaterMontantMineur(1_499.6, "XOF"))).toBe("1 500 FCFA");
  });

  it("utilise XOF par défaut", () => {
    expect(lisible(formaterMontantMineur(250_000))).toBe("250 000 FCFA");
  });

  it("convertit les centimes de l'euro et du dollar", () => {
    expect(lisible(formaterMontantMineur(123_450, "EUR"))).toBe("1 234,50 €");
    expect(lisible(formaterMontantMineur(175_000, "EUR"))).toBe("1 750,00 €");
    expect(lisible(formaterMontantMineur(150_000, "USD"))).toBe("1 500,00 $US");
    expect(lisible(formaterMontantMineur(5, "EUR"))).toBe("0,05 €");
  });

  it("utilise des espaces insécables (pas de coupure de ligne dans un montant)", () => {
    const texte = formaterMontantMineur(1_500_000, "XOF");
    expect(texte).not.toMatch(/ /);
    // Séparateur de milliers et espace avant l'unité : réellement insécables.
    const insecable = "[" + String.fromCharCode(0x00a0, 0x202f) + "]";
    const avantUnite = String.fromCharCode(0x00a0);
    expect(texte).toMatch(new RegExp(`^1${insecable}500${insecable}000${avantUnite}FCFA$`));
    expect(formaterMontantMineur(123_450, "EUR")).toMatch(
      new RegExp(`^1${insecable}234,50${avantUnite}€$`),
    );
  });

  it("gère les négatifs et zéro", () => {
    expect(lisible(formaterMontantMineur(0, "XOF"))).toBe("0 FCFA");
    expect(lisible(formaterMontantMineur(-25_000, "XOF"))).toBe("-25 000 FCFA");
  });

  it("renvoie un tiret pour une valeur absente ou invalide", () => {
    expect(formaterMontantMineur(null)).toBe(VALEUR_ABSENTE);
    expect(formaterMontantMineur(undefined)).toBe(VALEUR_ABSENTE);
    expect(formaterMontantMineur(Number.NaN)).toBe(VALEUR_ABSENTE);
    expect(formaterMontantMineur(Number.POSITIVE_INFINITY)).toBe(VALEUR_ABSENTE);
  });
});

describe("libelleDevise", () => {
  it("une seule convention : FCFA pour XOF et XAF, le code ISO sinon", () => {
    expect(libelleDevise("XOF")).toBe("FCFA");
    expect(libelleDevise("XAF")).toBe("FCFA");
    expect(libelleDevise("EUR")).toBe("EUR");
  });
});

describe("formaterJours", () => {
  it("affiche les jours avec virgule décimale", () => {
    expect(lisible(formaterJours(2.5))).toBe("2,5 j");
    expect(lisible(formaterJours(1))).toBe("1 j");
    expect(lisible(formaterJours(0.25))).toBe("0,25 j");
    expect(lisible(formaterJours(1250))).toBe("1 250 j");
  });

  it("arrondit à deux décimales au plus", () => {
    expect(lisible(formaterJours(1 / 3))).toBe("0,33 j");
  });

  it("renvoie un tiret pour une valeur absente", () => {
    expect(formaterJours(null)).toBe(VALEUR_ABSENTE);
  });
});

describe("formaterNombre et formaterPourcentage", () => {
  it("formate en fr-FR", () => {
    expect(lisible(formaterNombre(1234567.891))).toBe("1 234 567,89");
    expect(lisible(formaterPourcentage(0.125))).toBe("12,5 %");
    expect(lisible(formaterPourcentage(1.05))).toBe("105 %");
  });
});

describe("formaterDate", () => {
  it("affiche le jour, le mois abrégé et l'année", () => {
    expect(formaterDate("2027-01-12")).toBe("12 janv. 2027");
    expect(formaterDate(new Date(Date.UTC(2026, 9, 6)))).toBe("6 oct. 2026");
  });

  it("ne décale pas une date seule, quel que soit le fuseau du serveur", () => {
    expect(formaterDate("2027-12-31")).toBe("31 déc. 2027");
    expect(formaterDate("2027-01-01")).toBe("1 janv. 2027");
  });

  it("accepte un horodatage ISO et un fuseau", () => {
    // 23 h 30 UTC le 31 janvier = 1er février 0 h 30 à Douala (UTC+1).
    expect(formaterDate("2027-01-31T23:30:00Z", "Africa/Douala")).toBe("1 févr. 2027");
    expect(formaterDate("2027-01-31T23:30:00Z", "Africa/Abidjan")).toBe("31 janv. 2027");
  });

  it("renvoie un tiret pour une date absente ou invalide", () => {
    expect(formaterDate(null)).toBe(VALEUR_ABSENTE);
    expect(formaterDate("")).toBe(VALEUR_ABSENTE);
    expect(formaterDate("pas une date")).toBe(VALEUR_ABSENTE);
    expect(lireDate(new Date(Number.NaN))).toBeNull();
  });
});

describe("formaterDateHeure", () => {
  it("ajoute l'heure dans le fuseau", () => {
    expect(formaterDateHeure("2027-01-12T14:05:00Z")).toBe("12 janv. 2027 à 14:05");
    expect(formaterDateHeure("2027-01-12T14:05:00Z", "Africa/Douala")).toBe(
      "12 janv. 2027 à 15:05",
    );
  });
});

describe("libelleUnite", () => {
  it("écrit FCFA pour XOF et XAF dans une unité libre", () => {
    expect(libelleUnite("M XOF")).toBe("M FCFA");
    expect(libelleUnite("k XAF")).toBe("k FCFA");
    expect(libelleUnite("XOF/jour")).toBe("FCFA/jour");
  });
  it("laisse les autres unités intactes", () => {
    expect(libelleUnite("M EUR")).toBe("M EUR");
    expect(libelleUnite("%")).toBe("%");
    expect(libelleUnite("")).toBe("");
  });
});

describe("formats espagnol et arabe", () => {
  it("es : virgule décimale, pas de séparateur de milliers sur 4 chiffres (es-ES)", () => {
    expect(lisible(formaterNombre(1234.5, 2, "es"))).toBe("1234,5");
    expect(lisible(formaterNombre(12345.5, 2, "es"))).toBe("12.345,5");
    expect(lisible(formaterMontantMineur(123_450, "EUR", "es"))).toBe("1234,50 €");
    expect(lisible(formaterMontantMineur(12_345_000, "EUR", "es"))).toBe("123.450,00 €");
    expect(lisible(formaterMontantMineur(1_500_000, "XOF", "es"))).toBe("1.500.000 FCFA");
    expect(lisible(formaterPourcentage(0.125, 1, "es"))).toBe("12,5 %");
  });
  it("es : date et petits mots en anglais pour les durées et l'heure", () => {
    expect(formaterDate("2027-01-12", "UTC", "es")).toMatch(/^12 ene\.? 2027$/);
    expect(lisible(formaterJours(2.5, "es"))).toBe("2,5 d");
    expect(formaterDateHeure("2027-01-12T14:05:00Z", "Africa/Abidjan", "es")).toMatch(
      /^12 ene\.? 2027 at 14:05$/,
    );
  });
  it("ar : chiffres latins (0-9) et séparateurs anglais", () => {
    expect(lisible(formaterNombre(1234567.891, 2, "ar"))).toBe("1,234,567.89");
    expect(lisible(formaterMontantMineur(123_450, "EUR", "ar"))).toBe("1,234.50 €");
    expect(lisible(formaterMontantMineur(1_500_000, "XOF", "ar"))).toBe("1,500,000 FCFA");
    expect(formaterDate("2027-01-12", "UTC", "ar")).toMatch(/2027/);
    expect(formaterDate("2027-01-12", "UTC", "ar")).not.toMatch(/[٠-٩]/);
    expect(lisible(formaterJours(2.5, "ar"))).toBe("2.5 d");
    expect(formaterDateHeure("2027-01-12T14:05:00Z", "Africa/Abidjan", "ar")).toMatch(
      / at \d{2}:05/,
    );
  });
});
