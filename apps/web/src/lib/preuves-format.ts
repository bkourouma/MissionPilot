import { libelleDimensionDd, type Langue, creerTraduire } from "@missionpilot/shared";
import type { TonaliteStatut } from "../components/ui/BadgeStatut";
import { formaterNombre, VALEUR_ABSENTE } from "./format";
import { libelleFiabiliteApi, libelleTypeSourcePreuve } from "./preuves-libelles";
import type {
  CarteTriangulationVue,
  DimensionVue,
  FiabiliteApi,
  SoliditeVue,
} from "./preuves-types";

// --- Mise en forme --------------------------------------------------------------------------

/** Indice de 0 à 1 déjà arrondi par le moteur : « 0,875 », « 1 », « 0,4375 ». */
export function formaterIndice(indice: number | null | undefined, langue: Langue = "fr"): string {
  return formaterNombre(indice, 4, langue);
}

/** Poids ou somme reçus en centièmes → « 0,75 » (affichage seulement). */
export function formaterCentiemes(
  centiemes: number | null | undefined,
  langue: Langue = "fr",
): string {
  if (typeof centiemes !== "number" || !Number.isFinite(centiemes)) return VALEUR_ABSENTE;
  return formaterNombre(centiemes / 100, 2, langue);
}

/** Seuil reçu en dix-millièmes → « 0,75 » (affichage seulement). */
export function formaterSeuil(dixMillieme: number, langue: Langue = "fr"): string {
  return formaterNombre(dixMillieme / 10_000, 4, langue);
}

export function libelleFiabilite(f: FiabiliteApi, langue: Langue = "fr"): string {
  return libelleFiabiliteApi(f, langue);
}

/** Dimension d'une preuve : libellé déclaré pour la mission, sinon libellé « dd.* » connu, sinon le code. */
export function libelleDimension(
  code: string,
  dimensions: readonly Pick<DimensionVue, "code" | "libelle">[],
): string {
  return dimensions.find((d) => d.code === code)?.libelle ?? libelleDimensionDd(code) ?? code;
}

/**
 * Explication en phrases de l'indice de solidité, à partir des nombres du moteur. Une ligne par
 * élément (source retenue, plafond, contradiction, seuils) ; aucun chiffre n'est calculé ici.
 */
export function expliquerSolidite(s: SoliditeVue, langue: Langue = "fr"): string[] {
  const lignes: string[] = [];
  if (s.fiabilites_retenues.length === 0) {
    lignes.push(
      creerTraduire(langue)(
        "Aucune preuve en faveur de l'assertion : l'indice est nul.",
        "No evidence supports the assertion: the index is zero.",
      ),
    );
  } else {
    lignes.push(
      creerTraduire(langue)(
        "Pour chaque type de source indépendant, on retient la meilleure fiabilité : ",
        "For each independent source type, the best reliability is kept: ",
      ) +
        s.fiabilites_retenues
          .map(
            (f) =>
              `${libelleTypeSourcePreuve(f.type_source, langue).toLowerCase()} (${f.fiabilite}, ${formaterCentiemes(f.poids_centiemes, langue)})`,
          )
          .join(", ") +
        ".",
    );
    lignes.push(
      s.plafonnee
        ? creerTraduire(langue)(
            `Somme ${formaterCentiemes(s.somme_centiemes, langue)}, plafonnée à ${formaterCentiemes(s.plafond_centiemes, langue)}.`,
            `Sum ${formaterCentiemes(s.somme_centiemes, langue)}, capped at ${formaterCentiemes(s.plafond_centiemes, langue)}.`,
          )
        : creerTraduire(langue)(
            `Somme ${formaterCentiemes(s.somme_centiemes, langue)} (plafond ${formaterCentiemes(s.plafond_centiemes, langue)}).`,
            `Sum ${formaterCentiemes(s.somme_centiemes, langue)} (cap ${formaterCentiemes(s.plafond_centiemes, langue)}).`,
          ),
    );
  }
  if (s.contradiction_non_resolue) {
    lignes.push(
      creerTraduire(langue)(
        "Une contradiction n'est pas arbitrée : l'indice est divisé par deux tant que le consultant ne l'a pas tranchée.",
        "A contradiction has not been arbitrated: the index is halved until the consultant has settled it.",
      ),
    );
  } else if (s.preuves_contre > 0) {
    lignes.push(
      creerTraduire(langue)(
        "Les preuves contraires ont été arbitrées par le consultant.",
        "The opposing evidence has been arbitrated by the consultant.",
      ),
    );
  }
  lignes.push(
    creerTraduire(langue)(
      `Indice : ${formaterCentiemes(s.numerateur, langue)} sur ${formaterCentiemes(s.denominateur, langue)}, soit ${formaterIndice(s.indice, langue)}.`,
      `Index: ${formaterCentiemes(s.numerateur, langue)} out of ${formaterCentiemes(s.denominateur, langue)}, i.e. ${formaterIndice(s.indice, langue)}.`,
    ),
  );
  lignes.push(
    creerTraduire(langue)(
      `Lecture : solide à partir de ${formaterSeuil(s.seuil_solide, langue)}, étayée à partir de ${formaterSeuil(s.seuil_etayee, langue)}, fragile en dessous.`,
      `Reading: solid from ${formaterSeuil(s.seuil_solide, langue)}, supported from ${formaterSeuil(s.seuil_etayee, langue)}, fragile below.`,
    ),
  );
  return lignes;
}

/** Cellules de la carte en lignes (dimension) × colonnes (types de source), ordre de l'API. */
export function matriceTriangulation(carte: CarteTriangulationVue) {
  const types = [...new Set(carte.cellules.map((c) => c.type_source))];
  const zones = new Set(carte.zones_non_couvertes.map((z) => `${z.dimension}/${z.type_source}`));
  return {
    types,
    lignes: carte.dimensions.map((d) => ({
      ...d,
      cellules: types.map((t) => {
        const c = carte.cellules.find((x) => x.dimension === d.code && x.type_source === t);
        return {
          type_source: t,
          preuves: c?.preuves ?? 0,
          meilleure_fiabilite: c?.meilleure_fiabilite ?? null,
          non_couverte: zones.has(`${d.code}/${t}`),
        };
      }),
    })),
  };
}

/** État de couverture d'une dimension, en texte (la couleur ne porte jamais seule le sens). */
export function etatDimension(
  d: { couverte: boolean; triangulee: boolean },
  langue: Langue = "fr",
): {
  libelle: string;
  tonalite: TonaliteStatut;
} {
  if (!d.couverte)
    return { libelle: creerTraduire(langue)("Non couverte", "Not covered"), tonalite: "danger" };
  if (!d.triangulee)
    return {
      libelle: creerTraduire(langue)("Une seule source", "Single source"),
      tonalite: "attention",
    };
  return { libelle: creerTraduire(langue)("Triangulée", "Triangulated"), tonalite: "succes" };
}

export function libelleAuteur(
  auteur: { nom: string | null } | null | undefined,
  langue: Langue = "fr",
): string {
  return auteur?.nom ?? creerTraduire(langue)("Utilisateur supprimé", "Deleted user");
}
