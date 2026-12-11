/**
 * Rapports de service (SOC-07) : rapport de la notation publiée (NOT-07), du plan stratégique
 * (PLA-11) et dossier bancaire (PLA-17), en PDF ou Word, et PDF d'une facture. Logique pure, testée dans `livrables.test.ts`.
 *
 * L'API reste seule juge des droits et du contenu (`apps/api/src/rapports/notation.ts`,
 * `plan.ts`) : une notation n'est rendue que publiée ; un plan ne reproduit que ses contenus
 * validés. Rien n'est conservé dans le navigateur.
 */
import { creerTraduire, type Langue, traduireValeurs } from "@missionpilot/shared";
import { ErreurApi } from "../../lib/api";
import type { FichierMeta } from "../../lib/fichiers";
import { messageRapport } from "../../lib/rapports";

export const TYPES_LIVRABLE = ["notation", "plan", "dossier_bancaire", "note_comite"] as const;
export type TypeLivrable = (typeof TYPES_LIVRABLE)[number];

export const FORMATS_LIVRABLE = ["pdf", "docx"] as const;

/** Variantes d'un livrable qui en a (note au comité : mêmes chiffres, deux niveaux de détail). */
export const VARIANTES_LIVRABLE = ["executive", "detaillee"] as const;
export type VarianteLivrable = (typeof VARIANTES_LIVRABLE)[number];
export const VARIANTES_LIVRABLE_LIBELLES: Record<
  VarianteLivrable,
  { libelle: string; aide: string }
> = {
  executive: {
    libelle: "Synthèse exécutive",
    aide: "Recommandation, verdicts, risques élevés, marché, E&S et plan : l'essentiel pour un comité.",
  },
  detaillee: {
    libelle: "Version détaillée",
    aide: "Toutes les sections : analyses, chaîne de valeur, sensibilité, sources numérotées.",
  },
};
const VARIANTES_LIVRABLE_LIBELLES_EN: Record<VarianteLivrable, { libelle: string; aide: string }> =
  {
    executive: {
      libelle: "Executive summary",
      aide: "Recommendation, verdicts, high risks, market, E&S and plan: the essentials for a committee.",
    },
    detaillee: {
      libelle: "Detailed version",
      aide: "All sections: analyses, value chain, sensitivity, numbered sources.",
    },
  };

/** Libellé et aide d'une variante dans la langue demandée. */
export const varianteLivrable = (v: VarianteLivrable, langue: Langue = "fr") =>
  traduireValeurs(langue, VARIANTES_LIVRABLE_LIBELLES, VARIANTES_LIVRABLE_LIBELLES_EN)[v];

export const estVarianteLivrable = (v: unknown): v is VarianteLivrable =>
  typeof v === "string" && (VARIANTES_LIVRABLE as readonly string[]).includes(v);

/** Types de livrable qui se rendent en variantes. */
export const avecVariante = (type: TypeLivrable): boolean => type === "note_comite";
export type FormatLivrable = (typeof FORMATS_LIVRABLE)[number];

/** Rapport tel que listé par GET /api/notations/:id/rapports ou /api/plans/:id/rapports. */
export interface RapportLivrable {
  id: string;
  mission_id: string;
  modele: string;
  format: string;
  statut: string;
  niveau: string;
  notation_id: string | null;
  plan_id: string | null;
  /** Note au comité seulement (due diligence). */
  dd_note_id?: string | null;
  variante?: VarianteLivrable | null;
  version_source: number | null;
  genere_par: string;
  genere_le: string;
  fichier: FichierMeta;
}

export interface PageLivrables {
  elements: RapportLivrable[];
  curseur_suivant: string | null;
}

/** Réponse 201 de la génération. */
export interface LivrableCree {
  rapport: Omit<RapportLivrable, "fichier">;
  fichier: FichierMeta;
}

export const LIVRABLES: Record<
  TypeLivrable,
  {
    titre: string;
    bouton: string;
    /** Collection de l'API qui porte le livrable (notations, plans). */
    segment: string;
    /** Fin du chemin de génération (POST /api/<segment>/:id/<action>). */
    action: string;
    /** Modèle enregistré (`rapports_mission.modele`) : filtre de la liste du panneau. */
    modele: string;
    explication: string;
    version: string;
  }
> = {
  notation: {
    titre: "Rapport de notation",
    bouton: "Générer le rapport de notation",
    segment: "notations",
    action: "rapports",
    modele: "notation",
    explication:
      "Le rapport reprend la dernière version publiée après la revue d'un expert métier : score global, scores par pilier, forces et faiblesses, ajustements motivés et évolution depuis la notation précédente. Une version en brouillon ou en revue n'est jamais rendue.",
    version: "Version de la notation",
  },
  plan: {
    titre: "Rapport du plan stratégique",
    bouton: "Générer le rapport du plan",
    segment: "plans",
    action: "rapports",
    modele: "plan_strategique",
    explication:
      "Le rapport reprend uniquement les contenus validés (diagnostic, SWOT, vision, axes, objectifs, initiatives) et le modèle financier (scénarios, états prévisionnels, indicateurs). Tant qu'un contenu ou le modèle reste à valider, le document porte le statut « Brouillon ».",
    version: "Version du modèle financier",
  },
  dossier_bancaire: {
    titre: "Dossier bancaire",
    bouton: "Générer le dossier bancaire",
    segment: "plans",
    action: "dossier-bancaire",
    modele: "dossier_bancaire",
    explication:
      "Le dossier reprend la version VALIDÉE du modèle financier : synthèse, ratios bancaires, plan de financement, échéanciers d'emprunts et états prévisionnels. Les ratios et seuils sont indicatifs. Il est destiné à une banque : il ne reprend pas le registre des preuves interne. Seul un responsable habilité à valider le plan le génère.",
    version: "Version du modèle financier",
  },
  note_comite: {
    titre: "Note au comité",
    bouton: "Générer le rapport de la note",
    segment: "dd/notes",
    action: "rapports",
    modele: "note_comite",
    explication:
      "Le rapport reprend la version VALIDÉE de la note par une autre personne que son auteur, et la base de chiffres figée à sa soumission (hypothèses, risques, marché, E&S, plan des 100 jours). Les deux variantes viennent de la même base : mêmes verdicts, mêmes chiffres.",
    version: "Version de la note",
  },
};

const LIVRABLES_EN: Record<
  TypeLivrable,
  { titre: string; bouton: string; explication: string; version: string }
> = {
  notation: {
    titre: "Rating report",
    bouton: "Generate the rating report",
    explication:
      "The report reproduces the latest version published after review by a domain expert: overall score, scores by pillar, strengths and weaknesses, justified adjustments and change since the previous rating. A draft or in-review version is never rendered.",
    version: "Rating version",
  },
  plan: {
    titre: "Strategic plan report",
    bouton: "Generate the plan report",
    explication:
      "The report only reproduces approved content (diagnosis, SWOT, vision, axes, objectives, initiatives) and the financial model (scenarios, forecast statements, indicators). As long as some content or the model remains pending approval, the document carries the \u201cDraft\u201d status.",
    version: "Financial model version",
  },
  dossier_bancaire: {
    titre: "Bank file",
    bouton: "Generate the bank file",
    explication:
      "The file reproduces the APPROVED version of the financial model: summary, banking ratios, financing plan, loan schedules and forecast statements. Ratios and thresholds are indicative. It is intended for a bank: it does not include the internal evidence register. Only a lead authorized to approve the plan can generate it.",
    version: "Financial model version",
  },
  note_comite: {
    titre: "Committee note",
    bouton: "Generate the note report",
    explication:
      "The report reproduces the version of the note APPROVED by someone other than its author, and the figures base frozen at submission (assumptions, risks, market, E&S, 100-day plan). Both variants come from the same base: same verdicts, same figures.",
    version: "Note version",
  },
};

/** Textes d'un type de livrable (titre, bouton, explication, version) dans la langue demandée. */
export const livrable = (type: TypeLivrable, langue: Langue = "fr") =>
  traduireValeurs(langue, LIVRABLES[type], { ...LIVRABLES[type], ...LIVRABLES_EN[type] });

const FORMATS_LIVRABLE_LIBELLES_EN: Record<FormatLivrable, { libelle: string; aide: string }> = {
  pdf: { libelle: "PDF", aide: "For reading and printing. Longer rendering: up to 30 seconds." },
  docx: { libelle: "Word (.docx)", aide: "Editable document before distribution." },
};

/** Libellé et aide d'un format dans la langue demandée. */
export const formatLivrable = (f: FormatLivrable, langue: Langue = "fr") =>
  traduireValeurs(langue, FORMATS_LIVRABLE_LIBELLES, FORMATS_LIVRABLE_LIBELLES_EN)[f];

export const FORMATS_LIVRABLE_LIBELLES: Record<FormatLivrable, { libelle: string; aide: string }> =
  {
    pdf: { libelle: "PDF", aide: "Pour lire et imprimer. Rendu plus long : jusqu'à 30 secondes." },
    docx: { libelle: "Word (.docx)", aide: "Document modifiable avant diffusion." },
  };

export const estFormatLivrable = (v: unknown): v is FormatLivrable =>
  typeof v === "string" && (FORMATS_LIVRABLE as readonly string[]).includes(v);

const segment = (id: string) => encodeURIComponent(id);

/** Nombre de rapports affichés dans le panneau (les plus récents). */
export const LIVRABLES_AFFICHES = 10;

/** POST de génération (version facultative : entier positif, sinon ignorée). */
export function cheminGenerationLivrable(
  type: TypeLivrable,
  id: string,
  format: FormatLivrable,
  version?: number | null,
  variante?: VarianteLivrable | null,
): string {
  const q = new URLSearchParams({ format });
  if (variante && avecVariante(type)) q.set("variante", variante);
  if (typeof version === "number" && Number.isInteger(version) && version >= 1) {
    q.set("version", String(version));
  }
  const { segment: collection, action } = LIVRABLES[type];
  return `/api/${collection}/${segment(id)}/${action}?${q.toString()}`;
}

/** GET de la liste des rapports de la notation ou du plan (tous modèles ; `filtrerLivrables`). */
export function cheminListeLivrables(type: TypeLivrable, id: string): string {
  return `/api/${LIVRABLES[type].segment}/${segment(id)}/rapports?limite=${LIVRABLES_AFFICHES}`;
}

/** Rapports du modèle du livrable (un plan porte son rapport ET son dossier bancaire). */
export function filtrerLivrables(type: TypeLivrable, liste: readonly RapportLivrable[]) {
  return liste.filter((r) => r.modele === LIVRABLES[type].modele);
}

/** Lien de téléchargement du PDF d'une facture (réponse en pièce jointe, sans cache). */
export function hrefFacturePdf(factureId: string): string {
  return `/api/factures/${segment(factureId)}/pdf`;
}

const STATUTS: Record<string, string> = { brouillon: "Brouillon", valide: "Validé" };
const STATUTS_EN: Record<string, string> = { brouillon: "Draft", valide: "Approved" };
export const libelleStatutLivrable = (s: string, langue: Langue = "fr") =>
  traduireValeurs(langue, STATUTS, STATUTS_EN)[s] ??
  creerTraduire(langue)("Statut non reconnu", "Unrecognized status");

export const libelleFormatLivrable = (f: string, langue: Langue = "fr") =>
  estFormatLivrable(f)
    ? formatLivrable(f, langue).libelle
    : creerTraduire(langue)("Fichier", "File");

/** Phrase de succès après génération. */
export function messageLivrableCree(
  type: TypeLivrable,
  cree: LivrableCree,
  langue: Langue = "fr",
): string {
  const t = creerTraduire(langue);
  const statut =
    cree.rapport.statut === "valide"
      ? t("au statut « Validé »", "with the \u201cApproved\u201d status")
      : t(
          "au statut « Brouillon » : des contenus restent à valider, relisez-le avant toute diffusion",
          "with the \u201cDraft\u201d status: some content remains to be approved, review it before any distribution",
        );
  const format = libelleFormatLivrable(cree.rapport.format, langue);
  return t(
    `${LIVRABLES[type].titre} au format ${format}, ${statut}.`,
    `${livrable(type, langue).titre} in ${format} format, ${statut}.`,
  );
}

/** Message français pour chaque refus de la génération d'un rapport de service. */
export function messageLivrable(type: TypeLivrable, e: unknown, langue: Langue = "fr"): string {
  const t = creerTraduire(langue);
  if (e instanceof ErreurApi) {
    if (e.code === "NOTATION_NON_PUBLIEE") {
      return t(
        "Aucune version publiée : la notation doit être soumise en revue puis publiée par un expert métier avant de produire son rapport.",
        "No published version: the rating must be submitted for review and then published by a domain expert before its report can be produced.",
      );
    }
    if (e.code === "NOTE_NON_VALIDEE") {
      return t(
        "Aucune version validée de la note : une autre personne que l'auteur doit la valider avant de produire son rapport.",
        "No approved version of the note: someone other than the author must approve it before its report can be produced.",
      );
    }
    if (e.code === "MODELE_NON_VALIDE") {
      return t(
        "Le dossier bancaire se génère seulement depuis une version VALIDÉE du modèle financier : faites valider la version voulue dans l'onglet « Modèle financier ».",
        "The bank file can only be generated from an APPROVED version of the financial model: have the desired version approved in the \u201cFinancial model\u201d tab.",
      );
    }
    if (e.statut === 403) {
      if (type === "dossier_bancaire") {
        return t(
          "Seul un responsable habilité à valider le plan peut générer son dossier bancaire.",
          "Only a lead authorized to approve the plan can generate its bank file.",
        );
      }
      if (type === "note_comite") {
        return t(
          "Votre rôle ne vous permet pas de produire le rapport de cette note au comité.",
          "Your role does not allow you to produce the report of this committee note.",
        );
      }
      return type === "notation"
        ? t(
            "Votre rôle ne vous permet pas de produire le rapport de cette notation.",
            "Your role does not allow you to produce the report of this rating.",
          )
        : t(
            "Votre rôle ne vous permet pas de produire le rapport de ce plan.",
            "Your role does not allow you to produce the report of this plan.",
          );
    }
    if (e.statut === 404) {
      if (type === "note_comite") {
        return t(
          "Cette note, ou la version demandée, est introuvable ou ne vous est plus accessible.",
          "This note, or the requested version, cannot be found or is no longer accessible to you.",
        );
      }
      return type === "notation"
        ? t(
            "Cette notation, ou la version demandée, est introuvable ou ne vous est plus accessible.",
            "This rating, or the requested version, cannot be found or is no longer accessible to you.",
          )
        : t(
            "Ce plan, ou la version du modèle demandée, est introuvable ou ne vous est plus accessible.",
            "This plan, or the requested model version, cannot be found or is no longer accessible to you.",
          );
    }
  }
  return messageRapport(e, langue);
}
