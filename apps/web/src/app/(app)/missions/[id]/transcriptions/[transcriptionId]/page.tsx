import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BandeauSimule } from "../../../../../../components/canaux/BandeauSimule";
import { ActionsTranscription } from "../../../../../../components/transcriptions/ActionsTranscription";
import { ActualiserPage } from "../../../../../../components/transcriptions/ActualiserPage";
import { Alerte } from "../../../../../../components/ui/Alerte";
import { BadgeStatut } from "../../../../../../components/ui/BadgeStatut";
import { Carte } from "../../../../../../components/ui/Carte";
import { EtatErreur } from "../../../../../../components/ui/EtatListe";
import { Icone } from "../../../../../../components/ui/Icone";
import { chargerServeur } from "../../../../../../lib/api-serveur";
import { dateHeureCourte } from "../../../../../../lib/canaux";
import { obtenirLangue, obtenirT } from "../../../../../../lib/i18n/serveur";
import { estIdentifiant } from "../../../../../../lib/identifiant";
import { exigerPermission } from "../../../../../../lib/session";
import {
  actionsTranscription,
  avertissementTranscription,
  cheminApiTranscription,
  formaterConfiance,
  formaterDuree,
  formaterPosition,
  hrefAudioTranscription,
  hrefTranscription,
  hrefTranscriptions,
  libelleErreurTranscription,
  libelleLangue,
  libelleNiveauConfiance,
  libelleOrigineVersion,
  libelleStatutTranscription,
  niveauConfiancePm,
  segmentsDe,
  tonaliteConfiance,
  tonaliteStatutTranscription,
  transcriptionEnAttente,
  versionCourante,
  versionsRecentesDabord,
  type TranscriptionDetailApi,
} from "../../../../../../lib/transcriptions";

export async function generateMetadata(): Promise<Metadata> {
  const t = await obtenirT();
  return { title: t("Transcription", "Transcription") };
}

/**
 * Détail d'une transcription : lecteur audio, texte avec indicateur de confiance par segment,
 * zone de correction, validation et rejet. Un brouillon n'est utilisé nulle part tant qu'il n'est
 * pas validé.
 */
export default async function PageDetailTranscription({
  params,
}: {
  params: Promise<{ id: string; transcriptionId: string }>;
}) {
  const { id, transcriptionId } = await params;
  const t = await obtenirT();
  const langue = await obtenirLangue();
  if (!estIdentifiant(id) || !estIdentifiant(transcriptionId)) notFound();
  const session = await exigerPermission("transcription.lire");
  const r = await chargerServeur<TranscriptionDetailApi>(cheminApiTranscription(transcriptionId));
  if (!r.ok && r.statut === 404) notFound();
  if (!r.ok) {
    return (
      <EtatErreur
        titre={t(
          "La transcription n'a pas pu être chargée.",
          "The transcription could not be loaded.",
        )}
        message={r.message}
        hrefReessayer={hrefTranscription(id, transcriptionId)}
      />
    );
  }
  const transcription = r.donnees;
  const droits = actionsTranscription({
    transcription,
    versions: transcription.versions,
    roles: session.utilisateur.roles,
    utilisateurId: session.utilisateur.id,
    langue,
  });
  const courante = versionCourante(transcription.versions);
  const segments = segmentsDe(transcription.versions);
  const niveau = niveauConfiancePm(transcription.confiance_pm);

  return (
    <div className="mp-pile">
      <Link href={hrefTranscriptions(id)} className="mp-lien-retour">
        <Icone nom="chevronGauche" taille={18} />
        <span>{t("Transcriptions de la mission", "Engagement transcriptions")}</span>
      </Link>
      <h2 className="mp-section__titre">
        {t(
          `Transcription du ${dateHeureCourte(transcription.cree_le, "fr")} `,
          `Transcription of ${dateHeureCourte(transcription.cree_le, "en")} `,
        )}
        <BadgeStatut tonalite={tonaliteStatutTranscription(transcription.statut)}>
          {libelleStatutTranscription(transcription.statut, langue)}
        </BadgeStatut>
      </h2>
      <BandeauSimule>
        <p>
          {t(
            "Le service de transcription est simulé : il ne décode que des enregistrements de test.",
            "The transcription service is simulated: it only decodes test recordings.",
          )}
        </p>
      </BandeauSimule>
      {transcription.statut === "validee" ? null : (
        <Alerte tonalite="attention" annonce="aucune" titre={t("Brouillon", "Draft")}>
          <p>{avertissementTranscription(langue)}</p>
        </Alerte>
      )}
      <Carte titre={t("Enregistrement", "Recording")} niveauTitre={3}>
        <dl className="mp-liste-def">
          <div>
            <dt>{t("Langue", "Language")}</dt>
            <dd>
              {libelleLangue(
                transcription.langue_detectee ?? transcription.langue_demandee,
                langue,
              )}
            </dd>
          </div>
          <div>
            <dt>{t("Durée", "Duration")}</dt>
            <dd>{formaterDuree(transcription.duree_audio_ms)}</dd>
          </div>
          <div>
            <dt>{t("Confiance globale", "Overall confidence")}</dt>
            <dd>
              <BadgeStatut tonalite={tonaliteConfiance(niveau)}>
                {`${libelleNiveauConfiance(niveau, langue)} (${formaterConfiance(transcription.confiance_pm, langue)})`}
              </BadgeStatut>
            </dd>
          </div>
          {transcription.valide_le ? (
            <div>
              <dt>{t("Validée le", "Approved on")}</dt>
              <dd>{dateHeureCourte(transcription.valide_le, langue)}</dd>
            </div>
          ) : null}
          {transcription.motif_rejet ? (
            <div>
              <dt>{t("Motif du rejet", "Reason for the rejection")}</dt>
              <dd>{transcription.motif_rejet}</dd>
            </div>
          ) : null}
        </dl>
        {droits.ecouter ? (
          <audio
            className="mp-canaux__lecteur"
            controls
            preload="none"
            src={hrefAudioTranscription(transcription.id)}
            aria-label={t("Écouter l'enregistrement", "Listen to the recording")}
          />
        ) : (
          <p className="mp-texte-doux">
            {transcription.audio_disponible
              ? t(
                  "Vous ne pouvez pas écouter cet enregistrement.",
                  "You cannot listen to this recording.",
                )
              : t(
                  "L'enregistrement a été effacé (conservation limitée) : seul le texte reste.",
                  "The recording has been deleted (limited retention): only the text remains.",
                )}
          </p>
        )}
      </Carte>

      {transcriptionEnAttente(transcription.statut) ? (
        <Alerte
          tonalite="info"
          annonce="status"
          titre={t("Transcription en cours", "Transcription in progress")}
        >
          <p>
            {t(
              "Le texte n'est pas encore prêt. Actualisez la page dans quelques instants.",
              "The text is not ready yet. Refresh the page in a few moments.",
            )}
          </p>
          <ActualiserPage />
        </Alerte>
      ) : transcription.statut === "echec" ? (
        <Alerte
          tonalite="danger"
          titre={t("La transcription a échoué", "The transcription failed")}
        >
          <p>{libelleErreurTranscription(transcription.erreur_code, langue)}</p>
        </Alerte>
      ) : courante ? (
        <>
          <Carte
            titre={t(
              `Texte (version ${courante.numero}, ${libelleOrigineVersion(courante.origine).toLowerCase()})`,
              `Text (version ${courante.numero}, ${libelleOrigineVersion(courante.origine, "en").toLowerCase()})`,
            )}
            niveauTitre={3}
          >
            <p className="mp-texte-preserve">{courante.texte}</p>
          </Carte>
          {segments.length > 0 ? (
            <Carte titre={t("Confiance par passage", "Confidence by passage")} niveauTitre={3}>
              <ul className="mp-canaux__segments">
                {segments.map((s) => {
                  const n = niveauConfiancePm(s.confiance);
                  return (
                    <li
                      key={`${s.debut_ms}-${s.fin_ms}`}
                      className={`mp-canaux__segment mp-canaux__segment--${n ?? "faible"}`}
                    >
                      <span className="mp-canaux__segment-position">
                        {`${formaterPosition(s.debut_ms)} - ${formaterPosition(s.fin_ms)}`}
                      </span>
                      <p className="mp-canaux__segment-texte">{s.texte}</p>
                      <BadgeStatut tonalite={tonaliteConfiance(n)}>
                        {`${libelleNiveauConfiance(n, langue)} (${formaterConfiance(s.confiance, langue)})`}
                      </BadgeStatut>
                    </li>
                  );
                })}
              </ul>
            </Carte>
          ) : null}
          <Carte titre={t("Relecture", "Review")} niveauTitre={3}>
            <ActionsTranscription
              transcriptionId={transcription.id}
              texte={courante.texte}
              versionNumero={courante.numero}
              droits={droits}
            />
            {!droits.corriger &&
            !droits.valider &&
            !droits.rejeter &&
            !droits.motifValidationImpossible ? (
              <p className="mp-texte-doux">
                {transcription.statut === "a_relire"
                  ? t(
                      "Vous n'avez pas le droit de corriger ni de valider cette transcription.",
                      "You are not allowed to correct or approve this transcription.",
                    )
                  : t(
                      "Cette transcription est terminée : elle ne se modifie plus.",
                      "This transcription is finished: it can no longer be modified.",
                    )}
              </p>
            ) : null}
          </Carte>
          {transcription.versions.length > 1 ? (
            <Carte titre={t("Versions", "Versions")} niveauTitre={3}>
              <ul className="mp-canaux__historique">
                {versionsRecentesDabord(transcription.versions).map((v) => (
                  <li key={v.numero}>
                    <strong>{`${t("Version", "Version")} ${v.numero}`}</strong>
                    <span>{libelleOrigineVersion(v.origine, langue)}</span>
                    <span className="mp-texte-doux">{dateHeureCourte(v.cree_le, langue)}</span>
                  </li>
                ))}
              </ul>
            </Carte>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
