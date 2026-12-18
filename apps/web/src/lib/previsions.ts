import type { Devise, Langue } from "@missionpilot/shared";
import { presentationEtatCharge, type EtatCharge } from "./planification";
import { creerTraduire, estLangueACatalogue, LOCALES_INTL } from "@missionpilot/shared";

/*
 * Prévisions du cabinet (AUT-12) : types de la réponse de `GET /api/previsions` et libellés.
 * Aucun calcul ici : tous les chiffres viennent du moteur via l'API.
 */

export interface MoisPrevision {
  mois: string;
  debut: string;
  fin: string;
  ca_carnet: number;
  ca_pipeline: number;
  ca_total: number;
  capacite_jours: number;
  charge_carnet_jours: number;
  charge_a_pourvoir_jours: number;
  charge_pipeline_jours: number;
  charge_totale_jours: number;
  ecart_jours: number;
  taux_occupation: number | null;
  etat: EtatCharge;
}

export type EtapePipeline = "prospection" | "qualification" | "proposition" | "negociation";

export interface EtapePrevision {
  etape: EtapePipeline;
  nombre: number;
  montant: number;
  montant_pondere: number;
}

export interface ReponsePrevisions {
  devise: Devise;
  date_reference: string;
  mois: MoisPrevision[];
  totaux: {
    ca_carnet: number;
    ca_pipeline: number;
    ca_total: number;
    capacite_jours: number;
    charge_carnet_jours: number;
    charge_a_pourvoir_jours: number;
    charge_pipeline_jours: number;
    charge_totale_jours: number;
  };
  au_dela: { ca_carnet: number; ca_pipeline: number };
  en_retard: { nombre: number; montant: number };
  par_etape: EtapePrevision[];
  nombre_echeances: number;
  nombre_opportunites: number;
  opportunites_sans_date: number;
  opportunites_sans_charge: number;
  opportunites_en_retard: number;
  exclusions: { echeances_sans_taux_change: number; opportunites_autre_devise: number };
  hypotheses: {
    probabilite_defaut_par_etape: Record<EtapePipeline, number>;
    delai_signature_mois: number;
    duree_mois: number;
    delai_sans_date_mois: number;
  };
}

export const LIBELLE_ETAPE: Record<EtapePipeline, string> = {
  prospection: "Prospection",
  qualification: "Qualification",
  proposition: "Proposition",
  negociation: "Négociation",
};

export const LIBELLE_ETAPE_EN: Record<EtapePipeline, string> = {
  prospection: "Prospecting",
  qualification: "Qualification",
  proposition: "Proposal",
  negociation: "Negotiation",
};

/** Libellé d'une étape du pipeline dans la langue de l'interface. */
export const libelleEtape = (e: EtapePipeline, langue: Langue = "fr"): string => {
  const t = creerTraduire(langue);
  // « Qualification » s'écrit de même en anglais : l'extracteur ignore une paire identique dans une
  // table ; écrite ici, elle entre au catalogue es / ar.
  return e === "qualification"
    ? t("Qualification", "Qualification")
    : t(LIBELLE_ETAPE[e], LIBELLE_ETAPE_EN[e]);
};

const MOIS_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MOIS_FR = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

/**
 * Mois et année selon `Intl` (es, ar : « octubre de 2026 », « أكتوبر 2026 », chiffres latins). Le
 * français et l'anglais gardent leurs tables (formes historiques des écrans et des tests).
 */
function moisIntl(annee: string, mois: string, langue: Langue, forme: "long" | "short"): string {
  return new Intl.DateTimeFormat(LOCALES_INTL[langue], {
    month: forme,
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(Number(annee), Number(mois) - 1, 1)));
}

/** « 2026-10 » → « octobre 2026 » ; une valeur inattendue est rendue telle quelle. */
export function libelleMois(mois: string, langue: Langue = "fr"): string {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(mois);
  if (!m) return mois;
  if (estLangueACatalogue(langue)) return moisIntl(m[1] as string, m[2] as string, langue, "long");
  const noms = langue === "en" ? MOIS_EN : MOIS_FR;
  return `${noms[Number(m[2]) - 1]} ${m[1]}`;
}

/** « 2026-10 » → « oct. 2026 » (colonnes étroites). */
export function libelleMoisCourt(mois: string, langue: Langue = "fr"): string {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(mois);
  if (!m) return mois;
  if (estLangueACatalogue(langue)) return moisIntl(m[1] as string, m[2] as string, langue, "short");
  // es et ar sont servis par `Intl` ci-dessus : seul l'anglais garde sa table.
  if (langue === "en") return `${(MOIS_EN[Number(m[2]) - 1] as string).slice(0, 3)} ${m[1]}`;
  const nom = MOIS_FR[Number(m[2]) - 1] as string;
  return `${nom.length > 4 ? `${nom.slice(0, 3)}.` : nom} ${m[1]}`;
}

/** Libellé d'état de charge d'un mois (mêmes états que le plan de charge). */
export function etatMois(m: Pick<MoisPrevision, "etat">, langue: Langue = "fr") {
  return presentationEtatCharge(m.etat, langue);
}

/**
 * Notes à afficher sous les tableaux : ce qui est écarté, supposé ou hors horizon. Chaque note est un
 * `t(fr, en)` : es et ar passent par le catalogue (une branche « non français » les figeait en anglais).
 */
export function notesPrevision(
  r: ReponsePrevisions,
  formater: (v: number) => string,
  langue: Langue = "fr",
): string[] {
  const t = creerTraduire(langue);
  const notes: string[] = [];
  if (r.en_retard.nombre > 0) {
    const nombre = r.en_retard.nombre;
    const montant = formater(r.en_retard.montant);
    notes.push(
      t(
        `${nombre} échéance(s) en retard (${montant}) comptée(s) dans le premier mois.`,
        `${nombre} overdue due date(s) (${montant}) counted in the first month.`,
      ),
    );
  }
  if (r.au_dela.ca_carnet > 0 || r.au_dela.ca_pipeline > 0) {
    const carnet = formater(r.au_dela.ca_carnet);
    const pipeline = formater(r.au_dela.ca_pipeline);
    notes.push(
      t(
        `Hors horizon : ${carnet} de carnet signé et ${pipeline} de pipeline pondéré.`,
        `Beyond the horizon: ${carnet} of signed backlog and ${pipeline} of weighted pipeline.`,
      ),
    );
  }
  if (r.opportunites_sans_date > 0) {
    const nombre = r.opportunites_sans_date;
    const mois = r.hypotheses.delai_sans_date_mois;
    notes.push(
      t(
        `${nombre} opportunité(s) sans date de clôture prévue : démarrage supposé à ${mois} mois.`,
        `${nombre} opportunity(ies) with no expected close date: start assumed in ${mois} months.`,
      ),
    );
  }
  if (r.opportunites_en_retard > 0) {
    const nombre = r.opportunites_en_retard;
    notes.push(
      t(
        `${nombre} opportunité(s) à la clôture prévue dépassée : démarrage supposé le premier mois.`,
        `${nombre} opportunity(ies) past the expected close date: start assumed in the first month.`,
      ),
    );
  }
  if (r.opportunites_sans_charge > 0) {
    const nombre = r.opportunites_sans_charge;
    notes.push(
      t(
        `${nombre} opportunité(s) sans proposition chiffrée en jours : aucune charge estimée.`,
        `${nombre} opportunity(ies) with no proposal costed in days: no workload estimated.`,
      ),
    );
  }
  if (r.exclusions.echeances_sans_taux_change > 0) {
    const nombre = r.exclusions.echeances_sans_taux_change;
    notes.push(
      t(
        `${nombre} échéance(s) écartée(s) : taux de change de la mission non figé.`,
        `${nombre} due date(s) excluded: engagement exchange rate not locked.`,
      ),
    );
  }
  if (r.exclusions.opportunites_autre_devise > 0) {
    const nombre = r.exclusions.opportunites_autre_devise;
    notes.push(
      t(
        `${nombre} opportunité(s) écartée(s) : devise différente de celle du cabinet.`,
        `${nombre} opportunity(ies) excluded: currency differs from the firm's.`,
      ),
    );
  }
  return notes;
}
