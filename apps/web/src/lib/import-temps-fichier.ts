/** Import des temps : contrôle local du fichier choisi (format, taille). */
import {
  creerTraduire,
  IMPORT_TEMPS_MAX_LIGNES,
  type Langue,
  type TypeFichier,
  traduireValeurs,
} from "@missionpilot/shared";
import { extensionDe, formaterTaille } from "./fichiers";
import { formaterNombre } from "./format";
import { IMPORT_MAX_OCTETS_FICHIER } from "./temps-admin";

export type FormatImport = "xlsx" | "csv";

// --- Contrôle local du fichier -------------------------------------------------------------------

/** Plafond d'un classeur, égal à celui de l'API (`IMPORT_EXCEL_TAILLE_MAX`) : 2 Mio. */
export const IMPORT_EXCEL_MAX_OCTETS = 2 * 1024 * 1024;
/** Plafond d'un CSV : il part en JSON, dans un corps de 1 Mio au plus côté API. */
export const IMPORT_CSV_MAX_OCTETS = IMPORT_MAX_OCTETS_FICHIER;

export const TYPE_XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** Types proposés au choix de fichier (sous-ensemble de la liste blanche partagée). */
export const TYPES_IMPORT: readonly TypeFichier[] = [TYPE_XLSX, "text/csv"];

/** Aide sous le choix du fichier ; le nombre de lignes est formaté dans la langue demandée. */
export function aideFichierImport(langue: Langue = "fr"): string {
  const lignes = formaterNombre(IMPORT_TEMPS_MAX_LIGNES, 0, langue);
  return creerTraduire(langue)(
    `Classeur Excel .xlsx (2 Mo au plus) ou fichier CSV encodé en UTF-8 (1 Mo au plus), ` +
      `${lignes} lignes au plus. Un ancien classeur .xls ` +
      `s'enregistre d'abord au format « Classeur Excel (.xlsx) ».`,
    `Excel workbook .xlsx (2 MB maximum) or UTF-8 encoded CSV file (1 MB maximum), ` +
      `${lignes} rows maximum. An old .xls workbook ` +
      `must first be saved as "Excel Workbook (.xlsx)".`,
  );
}

export const AIDE_FICHIER_IMPORT = aideFichierImport("fr");

export const LIMITES: Record<FormatImport, { octets: number; libelle: string }> = {
  xlsx: { octets: IMPORT_EXCEL_MAX_OCTETS, libelle: "2 Mo au plus pour un classeur Excel" },
  csv: { octets: IMPORT_CSV_MAX_OCTETS, libelle: "1 Mo au plus pour un fichier CSV" },
};

const LIMITES_EN: Record<FormatImport, { libelle: string }> = {
  xlsx: { libelle: "2 MB maximum for an Excel workbook" },
  csv: { libelle: "1 MB maximum for a CSV file" },
};

/** Libellé de la limite d'un format, dans la langue demandée. */
export const libelleLimite = (format: FormatImport, langue: Langue = "fr") =>
  traduireValeurs(langue, LIMITES, LIMITES_EN)[format].libelle;

/**
 * Formats voisins refusés, avec la marche à suivre (Map : pas de clé héritée d'Object). Chaque entrée
 * porte ses deux versions : `traduireValeurs` ne parcourt pas une Map, es et ar restaient en anglais.
 */
const AUTRES_FORMATS = new Map<string, { fr: string; en: string }>([
  [
    "xls",
    {
      fr: "Ancien format Excel (.xls) non pris en charge : ouvrez le fichier dans Excel et enregistrez-le au format « Classeur Excel (.xlsx) ».",
      en: 'Old Excel format (.xls) is not supported: open the file in Excel and save it as "Excel Workbook (.xlsx)".',
    },
  ],
  [
    "xlsm",
    {
      fr: "Classeur à macros (.xlsm) refusé : enregistrez-le au format « Classeur Excel (.xlsx) ».",
      en: 'Macro-enabled workbook (.xlsm) rejected: save it as "Excel Workbook (.xlsx)".',
    },
  ],
  [
    "xlsb",
    {
      fr: "Classeur binaire (.xlsb) non pris en charge : enregistrez-le au format « Classeur Excel (.xlsx) ».",
      en: 'Binary workbook (.xlsb) is not supported: save it as "Excel Workbook (.xlsx)".',
    },
  ],
  [
    "ods",
    {
      fr: "Classeur OpenDocument (.ods) non pris en charge : enregistrez-le au format .xlsx ou .csv.",
      en: "OpenDocument workbook (.ods) is not supported: save it as .xlsx or .csv.",
    },
  ],
]);

const FORMAT_NON_ACCEPTE =
  "Format non accepté : choisissez un classeur Excel (.xlsx) ou un fichier CSV (.csv).";
const FORMAT_NON_ACCEPTE_EN =
  "Format not accepted: choose an Excel workbook (.xlsx) or a CSV file (.csv).";

/** Format d'import d'après l'extension du nom, ou `null`. */
export function formatDe(nom: string): FormatImport | null {
  const ext = extensionDe(nom);
  return ext === "xlsx" || ext === "csv" ? ext : null;
}

export type ControleImport = { ok: true; format: FormatImport } | { ok: false; message: string };

/**
 * Contrôle local d'un fichier choisi : extension .xlsx ou .csv, non vide, sous le plafond de son
 * format. Le type MIME annoncé par le navigateur n'est pas cru ; l'API détecte le vrai format.
 */
export function controlerFichierImport(
  f: { name: string; size: number },
  langue: Langue = "fr",
): ControleImport {
  const t = creerTraduire(langue);
  const format = formatDe(f.name);
  if (!format) {
    const autre = AUTRES_FORMATS.get(extensionDe(f.name));
    const message = autre ? t(autre.fr, autre.en) : t(FORMAT_NON_ACCEPTE, FORMAT_NON_ACCEPTE_EN);
    return { ok: false, message };
  }
  if (f.size <= 0)
    return {
      ok: false,
      message: t(
        "Ce fichier est vide : choisissez-en un autre.",
        "This file is empty: choose another one.",
      ),
    };
  const limite = LIMITES[format];
  if (f.size > limite.octets) {
    return {
      ok: false,
      message: t(
        `Fichier trop volumineux (${formaterTaille(f.size, langue)}) : ${libelleLimite(format, langue)}. Découpez l'historique en plusieurs fichiers.`,
        `File too large (${formaterTaille(f.size, langue)}): ${libelleLimite(format, langue)}. Split the history into several files.`,
      ),
    };
  }
  return { ok: true, format };
}
