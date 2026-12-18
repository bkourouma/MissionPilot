import { chargerServeur } from "../../lib/api-serveur";
import { formaterJours, formaterPourcentage } from "../../lib/format";
import { obtenirLangue, obtenirT } from "../../lib/i18n/serveur";
import { statutEcart } from "../../lib/indicateurs";
import type { SuiviMission } from "../../lib/suivi";
import { BadgeStatut } from "../ui/BadgeStatut";
import { Calcule } from "../ui/Calcule";
import { Carte } from "../ui/Carte";
import { Trajectoire } from "../ui/Trajectoire";
import "./missions-en-vol.css";

/**
 * « Cap de la mission » en tête de la fiche : chemin parcouru, budget et atterrissage estimé,
 * tels que les sert le suivi de la mission (moteur de planning). Sans accès au suivi ou si le
 * calcul échoue, la carte n'apparaît pas : la fiche reste complète sans elle.
 */
export async function CapMission({ missionId }: { missionId: string }) {
  const t = await obtenirT();
  const langue = await obtenirLangue();
  const r = await chargerServeur<SuiviMission>(`/api/missions/${missionId}/suivi`);
  if (!r.ok) return null;
  const arbre = r.donnees.arbre;
  if (arbre.budget <= 0 && arbre.realise <= 0) return null;
  const statut = statutEcart(arbre.ecart_relatif, arbre.ecart, langue);
  return (
    <Carte
      titre={t("Cap de la mission", "Engagement course")}
      niveauTitre={2}
      actions={
        <span className="mp-cap__marques">
          <Calcule />
          <BadgeStatut tonalite={statut.tonalite}>{statut.libelle}</BadgeStatut>
        </span>
      }
    >
      <div className="mp-cap">
        <div className="mp-cap__trajectoire">
          <Trajectoire
            budget={arbre.budget}
            realises={arbre.realise}
            atterrissage={arbre.atterrissage}
            largeur={720}
            hauteur={36}
          />
        </div>
        <dl className="mp-cap__chiffres">
          <div>
            <dt>{t("Réalisé", "Worked")}</dt>
            <dd>
              {formaterJours(arbre.realise, langue)}
              <span className="mp-cap__sur">
                {" "}
                / {formaterJours(arbre.budget, langue)} {t("budgétés", "budgeted")}
              </span>
            </dd>
          </div>
          <div>
            <dt>{t("Reste à faire", "Remaining")}</dt>
            <dd>{formaterJours(arbre.reste_a_faire, langue)}</dd>
          </div>
          <div>
            <dt>{t("Atterrissage estimé", "Estimated landing")}</dt>
            <dd>{formaterJours(arbre.atterrissage, langue)}</dd>
          </div>
          <div>
            <dt>{t("Écart de cap", "Course variance")}</dt>
            <dd>
              {arbre.ecart > 0 ? "+" : ""}
              {formaterJours(arbre.ecart, langue)}
              {arbre.ecart_relatif !== null ? (
                <span className="mp-cap__sur">
                  {" "}
                  ({formaterPourcentage(arbre.ecart_relatif, 1, langue)})
                </span>
              ) : null}
            </dd>
          </div>
        </dl>
      </div>
    </Carte>
  );
}
