"use client";

import { useRafraichir } from "../formulaires/useRafraichir";
import { useState } from "react";
import { DEVISES, creerTraduire } from "@missionpilot/shared";
import { Alerte } from "../ui/Alerte";
import { Champ } from "../ui/Champ";
import { Select } from "../ui/Select";
import { useLangue, useT } from "../i18n/FournisseurLangue";
import { TeleversementDocument } from "../ingestion/TeleversementDocument";
import { validerImportEtat, type ChampImportEtat, type SaisieImportEtat } from "../../lib/dossier";
import type { Devise } from "../../lib/format";
import {
  cheminApiDossierIngestion,
  TEXTE_SCAN_OCR,
  TEXTE_SCAN_OCR_EN,
  texteAcceptationAuto,
  texteTolerance,
} from "../../lib/ingestion";

/**
 * Import d'un état financier lu dans un PDF ou un classeur (DOS-03). Le document est lu en
 * arrière-plan ; l'état naît ensuite avec les contrôles du moteur (acceptation automatique
 * seulement si tout passe, sinon revue). Un PDF scanné est lu par OCR local et part en revue.
 */
export function ImportEtatDocument({ clientId }: { clientId: string }) {
  const t = useT();
  const langue = useLangue();
  const { rafraichir } = useRafraichir();
  const [s, setS] = useState<SaisieImportEtat>({
    exercice: String(new Date().getFullYear() - 1),
    date_cloture: "",
    devise: "XOF",
    tolerance: "0",
  });
  const [erreurs, setErreurs] = useState<Partial<Record<ChampImportEtat, string>>>({});
  const maj = <K extends keyof SaisieImportEtat>(k: K, v: SaisieImportEtat[K]) =>
    setS((x) => ({ ...x, [k]: v }));

  // Les champs d'en-tête sont contrôlés comme pour l'import Excel ; le fichier l'est par le composant.
  function entetesValides(): boolean {
    const v = validerImportEtat(s, { name: "x.xlsx", size: 1 }, langue);
    if (v.ok) {
      setErreurs({});
      return true;
    }
    setErreurs({ ...v.erreurs, fichier: undefined });
    return false;
  }

  const tolerance = s.tolerance.trim() === "" ? 0 : Number(s.tolerance.trim());

  return (
    <div>
      <Alerte
        tonalite="info"
        titre={t("L'IA propose, les contrôles décident", "AI proposes, the checks decide")}
        annonce="aucune"
      >
        <p>{texteAcceptationAuto(langue)}</p>
        <p>{creerTraduire(langue)(TEXTE_SCAN_OCR, TEXTE_SCAN_OCR_EN)}</p>
      </Alerte>
      <TeleversementDocument
        usage="etat_financier"
        chemin={`${cheminApiDossierIngestion(clientId)}/etats-financiers/document`}
        requete={{
          exercice: s.exercice.trim(),
          date_cloture: s.date_cloture,
          devise: s.devise,
          tolerance: Number.isFinite(tolerance) ? tolerance : 0,
        }}
        libelleBouton={t("Importer et lire le document", "Import and read the document")}
        avantEnvoi={entetesValides}
        onCree={() => rafraichir()}
      >
        <div className="mp-grille-champs">
          <Champ
            libelle={t("Exercice", "Fiscal year")}
            required
            inputMode="numeric"
            maxLength={4}
            value={s.exercice}
            onChange={(e) => maj("exercice", e.target.value)}
            erreur={erreurs.exercice}
          />
          <Champ
            libelle={t("Date de clôture", "Closing date")}
            type="date"
            required
            value={s.date_cloture}
            onChange={(e) => maj("date_cloture", e.target.value)}
            erreur={erreurs.date_cloture}
          />
          <Select
            libelle={t("Devise", "Currency")}
            options={DEVISES.map((d) => ({ valeur: d, libelle: d }))}
            value={s.devise}
            onChange={(e) => maj("devise", e.target.value as Devise)}
          />
          <Champ
            libelle={t("Tolérance des contrôles", "Check tolerance")}
            inputMode="numeric"
            value={s.tolerance}
            onChange={(e) => maj("tolerance", e.target.value)}
            erreur={erreurs.tolerance}
            aide={texteTolerance(langue)}
          />
        </div>
      </TeleversementDocument>
    </div>
  );
}
