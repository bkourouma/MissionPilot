import { describe, expect, it } from "vitest";
import type { Catalogue } from "@missionpilot/shared";
import { creerRechercheCatalogue, type LangueACatalogue } from "@missionpilot/shared";
import type { CataloguesApi } from "./chargeur-catalogue.js";
import { traduireMessage } from "./langue.js";

/** Catalogues de test injectés : aucune dépendance aux fichiers de production. */
const ES: Catalogue = {
  exact: { "Connexion requise.": "Se requiere iniciar sesión.", Mission: "Misión" },
  motifs: { "Au plus {0} faits par dossier.": "Máximo {0} hechos por expediente." },
};
const AR: Catalogue = {
  exact: { "Connexion requise.": "تسجيل الدخول مطلوب." },
  motifs: { "{0} introuvable.": "{0} غير موجود." },
};
const recherches = { es: creerRechercheCatalogue(ES), ar: creerRechercheCatalogue(AR) };
const catalogues: CataloguesApi = (langue: LangueACatalogue) => recherches[langue];
const sansCatalogue: CataloguesApi = () => null;

describe("traduireMessage (4 langues)", () => {
  it("fr : message tel quel, catalogues ignorés", () => {
    expect(traduireMessage("Connexion requise.", "fr", catalogues)).toBe("Connexion requise.");
  });

  it("en : table exacte puis motifs, sans toucher aux catalogues", () => {
    const jamais: CataloguesApi = () => {
      throw new Error("catalogue consulté");
    };
    expect(traduireMessage("Connexion requise.", "en", jamais)).toBe("Sign-in required.");
    expect(traduireMessage("Mission introuvable.", "en", jamais)).toBe("Engagement not found.");
  });

  it("es et ar : texte exact du catalogue", () => {
    expect(traduireMessage("Connexion requise.", "es", catalogues)).toBe(
      "Se requiere iniciar sesión.",
    );
    expect(traduireMessage("Connexion requise.", "ar", catalogues)).toBe("تسجيل الدخول مطلوب.");
  });

  it("es et ar : motif du catalogue, fragment traduit s'il figure dans exact", () => {
    expect(traduireMessage("Au plus 5 faits par dossier.", "es", catalogues)).toBe(
      "Máximo 5 hechos por expediente.",
    );
  });

  it("es et ar : message absent du catalogue → anglais (exact, puis motif)", () => {
    expect(traduireMessage("Aucune date ne change.", "es", catalogues)).toBe("No date changes.");
    // ar a un motif « {0} introuvable. » : il prime sur le motif anglais ; es retombe sur l'anglais.
    expect(traduireMessage("Mission introuvable.", "es", catalogues)).toBe("Engagement not found.");
    expect(traduireMessage("Mission introuvable.", "ar", catalogues)).toBe("Mission غير موجود.");
  });

  it("es et ar : ni catalogue ni anglais → français tel quel", () => {
    expect(traduireMessage("Message jamais traduit.", "es", catalogues)).toBe(
      "Message jamais traduit.",
    );
    expect(traduireMessage("Message jamais traduit.", "ar", sansCatalogue)).toBe(
      "Message jamais traduit.",
    );
  });

  it("es et ar sans catalogue (absent ou invalide) : repli anglais", () => {
    expect(traduireMessage("Connexion requise.", "es", sansCatalogue)).toBe("Sign-in required.");
    expect(traduireMessage("Connexion requise.", "ar", sansCatalogue)).toBe("Sign-in required.");
  });

  it("catalogues de production par défaut : jamais d'exception, repli garanti", () => {
    expect(typeof traduireMessage("Connexion requise.", "es")).toBe("string");
    expect(traduireMessage("Message jamais traduit.", "ar")).toBe("Message jamais traduit.");
  });
});
