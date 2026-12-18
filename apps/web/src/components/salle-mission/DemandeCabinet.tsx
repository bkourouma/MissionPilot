"use client";

import { useRouter } from "next/navigation";
import { useRafraichir } from "../formulaires/useRafraichir";
import { useState } from "react";
import type { Langue } from "@missionpilot/shared";
import { api, ErreurApi, messageErreur } from "../../lib/api";
import { useLangue, useT } from "../i18n/FournisseurLangue";
import { formaterDate, formaterDateHeure } from "../../lib/format";
import {
  actionsDemande,
  avancement,
  cheminDemande,
  detailAvancement,
  echeanceDepassee,
  ECHEANCE_MAX,
  erreurEcheance,
  erreurEcheanceApi,
  hrefSalle,
  libellePalierRelance,
  messageSalle,
  statutDemande,
  type ContexteSalle,
  type DemandeDetail,
} from "../../lib/salle-mission";
import { Alerte } from "../ui/Alerte";
import { BadgeStatut } from "../ui/BadgeStatut";
import { Bouton } from "../ui/Bouton";
import { CaseACocher } from "../ui/CaseACocher";
import { Champ } from "../ui/Champ";
import { BoutonConfirmation } from "../formulaires/BoutonConfirmation";
import { PieceCabinet } from "./PieceCabinet";
import "./salle.css";

export interface DemandeCabinetProps {
  missionId: string;
  demande: DemandeDetail;
  contexte: ContexteSalle;
  aujourdhui: string;
}

const message = (e: unknown, langue: Langue) =>
  (e instanceof ErreurApi ? messageSalle(e.code, langue) : null) ?? messageErreur(e, langue);

/**
 * Vue d'une demande documentaire pour l'équipe : suivi des pièces, envoi au client,
 * prolongation, relance, clôture ; ajout d'une pièce ; enregistrement comme modèle.
 */
export function DemandeCabinet({ missionId, demande, contexte, aujourdhui }: DemandeCabinetProps) {
  const router = useRouter();
  const t = useT();
  const langue = useLangue();
  const { rafraichir } = useRafraichir();
  const actions = actionsDemande(demande, contexte);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [echeance, setEcheance] = useState(demande.echeance ?? "");
  const [erreurChampEcheance, setErreurChampEcheance] = useState<string | null>(null);
  const [nouvellePiece, setNouvellePiece] = useState("");
  const [modeleOuvert, setModeleOuvert] = useState(false);
  const [nomModele, setNomModele] = useState(demande.titre);
  const [erreurNomModele, setErreurNomModele] = useState<string | null>(null);
  const statut = statutDemande(demande.statut, langue);
  const chemin = cheminDemande(missionId, demande.id);

  async function agir(action: () => Promise<unknown>, succes?: string) {
    setOccupe(true);
    setErreur(null);
    setInfo(null);
    try {
      await action();
      if (succes) setInfo(succes);
      rafraichir();
      return true;
    } catch (e) {
      setErreur(message(e, langue));
      return false;
    } finally {
      setOccupe(false);
    }
  }

  /**
   * Enregistre l'échéance : contrôle local des bornes, puis l'API ; en cas d'échec le champ
   * revient à la valeur enregistrée et l'erreur du schéma s'affiche sous le champ.
   */
  async function enregistrerEcheance() {
    const local = erreurEcheance(echeance, aujourdhui, langue);
    setErreurChampEcheance(local);
    if (local) return;
    setOccupe(true);
    setErreur(null);
    setInfo(null);
    try {
      await api.patch(chemin, { echeance });
      setInfo(t("Échéance enregistrée.", "Due date saved."));
      rafraichir();
    } catch (e) {
      const champ = erreurEcheanceApi(e, langue);
      if (champ) setErreurChampEcheance(champ);
      else setErreur(message(e, langue));
      setEcheance(demande.echeance ?? "");
    } finally {
      setOccupe(false);
    }
  }

  function changerEcheance(valeur: string) {
    setEcheance(valeur);
    setErreurChampEcheance(null);
  }

  async function supprimer() {
    const ok = await agir(() => api.supprimer(chemin));
    if (ok) router.push(hrefSalle(missionId));
    return ok;
  }

  async function clore() {
    return agir(() => api.post(`${chemin}/cloturer`, {}), t("Demande close.", "Request closed."));
  }

  async function enregistrerModele() {
    const nom = nomModele.trim();
    if (nom === "") {
      setErreurNomModele(t("Saisissez un nom de modèle.", "Enter a template name."));
      return;
    }
    const ok = await agir(
      () =>
        api.post("/api/salle/modeles", {
          nom,
          pieces: demande.pieces.map((p) => ({
            libelle: p.libelle,
            description: p.description,
            obligatoire: p.obligatoire,
          })),
        }),
      t(
        "Modèle enregistré : il sera proposé pour vos prochaines demandes.",
        "Template saved: it will be offered for your next requests.",
      ),
    );
    if (ok) setModeleOuvert(false);
  }

  const depassee = echeanceDepassee(demande, aujourdhui);

  return (
    <div className="mp-pile mp-pile--large">
      <section className="mp-pile">
        <div className="mp-salle__entete-carte">
          <h2 className="mp-section__titre">{demande.titre}</h2>
          <BadgeStatut tonalite={statut.tonalite}>{statut.libelle}</BadgeStatut>
        </div>
        <ul className="mp-salle__meta">
          <li>
            {demande.echeance
              ? `${t("Échéance", "Due date")}${t(" :", ":")} ${formaterDate(demande.echeance, "UTC", langue)}`
              : t("Pas d'échéance", "No due date")}
            {depassee ? t(" (dépassée)", " (overdue)") : ""}
          </li>
          <li>{avancement(demande.synthese, langue)}</li>
          {detailAvancement(demande.synthese, langue) ? (
            <li>{detailAvancement(demande.synthese, langue)}</li>
          ) : null}
          {demande.envoyee_le ? (
            <li>
              {t("Envoyée le", "Sent on")}{" "}
              {formaterDateHeure(demande.envoyee_le, undefined, langue)}
            </li>
          ) : null}
          <li>
            {t("Destinataires", "Recipients")} :{" "}
            {demande.destinataires.length > 0
              ? demande.destinataires.map((d) => d.nom).join(", ")
              : t("aucun utilisateur actif du portail", "no active portal user")}
          </li>
        </ul>
        {demande.message ? <p className="mp-salle__motif">{demande.message}</p> : null}
        {erreur ? (
          <Alerte tonalite="danger" annonce="alert">
            <p>{erreur}</p>
          </Alerte>
        ) : null}
        {info ? (
          <Alerte tonalite="succes" annonce="status">
            <p>{info}</p>
          </Alerte>
        ) : null}
        {actions.envoyer && demande.destinataires.length === 0 ? (
          <Alerte tonalite="attention" annonce="aucune">
            <p>
              {t(
                "Aucun dirigeant ni contributeur du client n'est actif sur le portail : invitez-en un depuis la fiche du client avant d'envoyer.",
                "No executive or contributor of the client is active on the portal: invite one from the client record before sending.",
              )}
            </p>
          </Alerte>
        ) : null}
        <div className="mp-salle__actions">
          {actions.modifier ? (
            <Champ
              libelle={t("Échéance", "Due date")}
              type="date"
              value={echeance}
              min={aujourdhui}
              max={ECHEANCE_MAX}
              erreur={erreurChampEcheance ?? undefined}
              onChange={(e) => changerEcheance(e.target.value)}
            />
          ) : null}
          {actions.prolonger ? (
            <Champ
              libelle={t("Nouvelle échéance", "New due date")}
              type="date"
              value={echeance}
              min={aujourdhui}
              max={ECHEANCE_MAX}
              erreur={erreurChampEcheance ?? undefined}
              onChange={(e) => changerEcheance(e.target.value)}
            />
          ) : null}
          {(actions.modifier || actions.prolonger) && echeance !== (demande.echeance ?? "") ? (
            <Bouton
              variante="secondaire"
              disabled={occupe || echeance === ""}
              onClick={() => void enregistrerEcheance()}
            >
              {t("Enregistrer l'échéance", "Save the due date")}
            </Bouton>
          ) : null}
        </div>
        <div className="mp-salle__actions">
          {actions.envoyer ? (
            <Bouton
              icone="envoyer"
              chargement={occupe}
              disabled={demande.pieces.length === 0}
              onClick={() =>
                void agir(
                  () => api.post(`${chemin}/envoyer`, {}),
                  t(
                    "Demande envoyée : le client est prévenu par notification et par e-mail.",
                    "Request sent: the client is notified by notification and by email.",
                  ),
                )
              }
            >
              {t("Envoyer au client", "Send to client")}
            </Bouton>
          ) : null}
          {actions.relancer ? (
            <Bouton
              variante="secondaire"
              icone="cloche"
              disabled={occupe}
              onClick={() =>
                void agir(
                  () => api.post(`${chemin}/relancer`, {}),
                  t("Relance envoyée au client.", "Reminder sent to the client."),
                )
              }
            >
              {t("Relancer maintenant", "Send reminder now")}
            </Bouton>
          ) : null}
          {actions.prolonger ? (
            <CaseACocher
              libelle={t(
                "Relances automatiques (J−3, J+1, J+7)",
                "Automatic reminders (D−3, D+1, D+7)",
              )}
              checked={demande.relances_auto}
              disabled={occupe}
              onChange={(e) =>
                void agir(() => api.patch(chemin, { relances_auto: e.target.checked }))
              }
            />
          ) : null}
          {actions.clore ? (
            <BoutonConfirmation
              libelle={t("Clore la demande", "Close the request")}
              variante="discret"
              question={t(
                "Clore la demande ? Le client ne pourra plus rien y déposer.",
                "Close the request? The client will no longer be able to upload anything to it.",
              )}
              libelleConfirmation={t("Oui, clore", "Yes, close")}
              texteChargement={t("Clôture…", "Closing…")}
              action={clore}
            />
          ) : null}
          {actions.supprimer ? (
            <BoutonConfirmation
              libelle={t("Supprimer le brouillon", "Delete the draft")}
              variante="danger"
              icone="corbeille"
              question={t(
                "Supprimer ce brouillon et ses pièces ? Cette action est définitive.",
                "Delete this draft and its documents? This cannot be undone.",
              )}
              libelleConfirmation={t("Oui, supprimer", "Yes, delete")}
              texteChargement={t("Suppression…", "Deleting…")}
              action={supprimer}
            />
          ) : null}
          {contexte.gerer && demande.pieces.length > 0 ? (
            <Bouton
              variante="discret"
              icone="copie"
              disabled={occupe}
              aria-expanded={modeleOuvert}
              onClick={() => setModeleOuvert((o) => !o)}
            >
              {t("Enregistrer comme modèle", "Save as template")}
            </Bouton>
          ) : null}
        </div>
        {modeleOuvert ? (
          <form
            className="mp-salle__actions"
            onSubmit={(e) => {
              e.preventDefault();
              void enregistrerModele();
            }}
          >
            <Champ
              libelle={t("Nom du modèle", "Template name")}
              value={nomModele}
              maxLength={200}
              erreur={erreurNomModele ?? undefined}
              autoFocus
              onChange={(e) => {
                setNomModele(e.target.value);
                setErreurNomModele(null);
              }}
            />
            <Bouton
              type="submit"
              chargement={occupe}
              texteChargement={t("Enregistrement…", "Saving…")}
            >
              {t("Enregistrer", "Save")}
            </Bouton>
            <Bouton variante="discret" disabled={occupe} onClick={() => setModeleOuvert(false)}>
              {t("Annuler", "Cancel")}
            </Bouton>
          </form>
        ) : null}
      </section>

      <section className="mp-pile" aria-labelledby="pieces-titre">
        <h2 className="mp-section__titre" id="pieces-titre">
          {t("Pièces demandées", "Requested documents")}
        </h2>
        {demande.pieces.length === 0 ? (
          <p className="mp-texte-doux">{t("Aucune pièce pour l'instant.", "No documents yet.")}</p>
        ) : (
          <ul className="mp-salle__pieces">
            {demande.pieces.map((p) => (
              <PieceCabinet
                key={p.id}
                missionId={missionId}
                demande={demande}
                piece={p}
                contexte={contexte}
              />
            ))}
          </ul>
        )}
        {actions.ajouterPiece ? (
          <form
            className="mp-salle__actions"
            onSubmit={(e) => {
              e.preventDefault();
              if (nouvellePiece.trim() === "") return;
              void agir(() => api.post(`${chemin}/pieces`, { libelle: nouvellePiece.trim() })).then(
                (ok) => ok && setNouvellePiece(""),
              );
            }}
          >
            <Champ
              libelle={t("Ajouter une pièce", "Add a document")}
              value={nouvellePiece}
              maxLength={200}
              onChange={(e) => setNouvellePiece(e.target.value)}
            />
            <Bouton type="submit" variante="secondaire" icone="plus" disabled={occupe}>
              {t("Ajouter", "Add")}
            </Bouton>
          </form>
        ) : null}
      </section>

      {demande.relances.length > 0 ? (
        <section className="mp-pile" aria-labelledby="relances-titre">
          <h2 className="mp-section__titre" id="relances-titre">
            {t("Relances", "Reminders")}
          </h2>
          <ul className="mp-salle__depots">
            {demande.relances.map((r, i) => (
              <li key={i}>
                {formaterDateHeure(r.cree_le, undefined, langue)} —{" "}
                {libellePalierRelance(r.palier, langue)} {t("à", "to")} {r.destinataire_nom ?? "—"}
                {r.relance_par_nom ? ` (${t("par", "by")} ${r.relance_par_nom})` : ""}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
