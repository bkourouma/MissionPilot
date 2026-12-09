"use client";

import { useEffect, useRef, useState } from "react";
import type { ActionProposeeCopilote, ResultatActionCopilote } from "@missionpilot/shared";
import {
  afficherLigneExpiration,
  estExpiree,
  INTERVALLE_EXPIRATION_MS,
  LIBELLES_ETAT_ACTION,
  LIBELLES_ETAT_ACTION_EN,
  libelleExpiration,
  peutDecider,
  peutReformuler,
  TEXTE_REPRISE,
  TEXTE_REPRISE_EN,
  type EtatAction,
} from "../../lib/copilote";
import { useLangue, useT } from "../i18n/FournisseurLangue";
import { Alerte } from "../ui/Alerte";
import { BadgeStatut, type TonaliteStatut } from "../ui/BadgeStatut";
import { Bouton } from "../ui/Bouton";
import { ListeElements } from "./ReponseVue";
import { creerTraduire } from "@missionpilot/shared";

const TONALITES: Record<EtatAction, TonaliteStatut> = {
  proposee: "attention",
  en_cours: "neutre",
  confirmee: "succes",
  annulee: "neutre",
  expiree: "attention",
  refusee: "danger",
  erreur: "danger",
};

export interface CarteActionProps {
  action: ActionProposeeCopilote;
  etat: EtatAction;
  resultat: ResultatActionCopilote | null;
  erreur: string | null;
  onConfirmer: () => void;
  onAnnuler: () => void;
  /** Remet la demande de l'utilisateur dans le champ de saisie (reprise après refus ou expiration). */
  onReformuler?: () => void;
}

/**
 * Action modifiante PROPOSÉE par le copilote : la carte EST la confirmation. Elle montre le résumé
 * exact de ce qui sera fait (texte construit par le serveur), l'expiration et les deux boutons ;
 * rien n'est modifié tant que « Confirmer » n'est pas pressé. Le focus passe au résultat une fois
 * la proposition traitée (les boutons disparaissent).
 */
export function CarteAction({
  action,
  etat,
  resultat,
  erreur,
  onConfirmer,
  onAnnuler,
  onReformuler,
}: CarteActionProps) {
  const t = useT();
  const langue = useLangue();
  const [maintenant, setMaintenant] = useState(() => new Date());
  const ouverte = peutDecider(etat);
  const resultatRef = useRef<HTMLDivElement>(null);
  const dejaOuverte = useRef(true);

  // Compte à rebours : rafraîchi tant que la proposition peut encore être décidée.
  useEffect(() => {
    if (!ouverte) return;
    const minuterie = setInterval(() => setMaintenant(new Date()), INTERVALLE_EXPIRATION_MS);
    return () => clearInterval(minuterie);
  }, [ouverte]);

  // Focus sur le résultat quand la carte passe de « ouverte » à un état final.
  useEffect(() => {
    if (dejaOuverte.current && !ouverte && etat !== "en_cours") resultatRef.current?.focus();
    dejaOuverte.current = ouverte || etat === "en_cours";
  }, [ouverte, etat]);

  const expiree = ouverte && estExpiree(action.expire_le, maintenant);
  const etatAffiche: EtatAction = expiree ? "expiree" : etat;
  const repriseAffichee = !resultat && !!onReformuler && peutReformuler(etatAffiche);

  return (
    <section
      className="mp-copilote__action"
      aria-label={t(`Action proposée : ${action.libelle}`, `Proposed action: ${action.libelle}`)}
    >
      <div>
        <h3 className="mp-copilote__action-titre">{action.libelle}</h3>
        <BadgeStatut tonalite={TONALITES[etatAffiche]}>
          {creerTraduire(langue)(
            LIBELLES_ETAT_ACTION[etatAffiche],
            LIBELLES_ETAT_ACTION_EN[etatAffiche],
          )}
        </BadgeStatut>
      </div>
      <p className="mp-copilote__action-resume">{action.resume}</p>
      {afficherLigneExpiration(ouverte, expiree, repriseAffichee) ? (
        <p className="mp-copilote__action-etat">
          {libelleExpiration(action.expire_le, maintenant, langue)}
        </p>
      ) : null}
      {erreur ? (
        <Alerte
          tonalite="danger"
          titre={t("L'action n'a pas été effectuée", "The action was not carried out")}
        >
          <p>{erreur}</p>
        </Alerte>
      ) : null}
      {ouverte || etat === "en_cours" ? (
        <div className="mp-copilote__action-boutons">
          <Bouton
            onClick={onConfirmer}
            disabled={expiree || etat === "en_cours"}
            chargement={etat === "en_cours"}
            texteChargement={t("Confirmation…", "Confirming…")}
            icone="succes"
          >
            {t("Confirmer", "Confirm")}
          </Bouton>
          <Bouton variante="secondaire" onClick={onAnnuler} disabled={etat === "en_cours"}>
            {t("Annuler", "Cancel")}
          </Bouton>
        </div>
      ) : null}
      {/* Le statut ne s'affiche qu'une fois (le badge) ; le texte ne vient que du serveur. */}
      {resultat ? (
        <Alerte
          ref={resultatRef}
          tonalite={etat === "confirmee" ? "succes" : etat === "annulee" ? "info" : "attention"}
          annonce="status"
        >
          <p>{resultat.texte}</p>
          <ListeElements elements={resultat.elements} />
        </Alerte>
      ) : null}
      {repriseAffichee ? (
        <div ref={resultatRef} tabIndex={-1} className="mp-copilote__reprise" role="status">
          {erreur ? null : <p>{t(TEXTE_REPRISE, TEXTE_REPRISE_EN)}</p>}
          <Bouton variante="secondaire" onClick={onReformuler}>
            {t("Reformuler", "Rephrase")}
          </Bouton>
        </div>
      ) : null}
    </section>
  );
}
