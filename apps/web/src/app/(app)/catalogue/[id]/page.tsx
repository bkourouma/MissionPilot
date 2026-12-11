import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { aPermission } from "@missionpilot/shared";
import { BadgeStatut } from "../../../../components/ui/BadgeStatut";
import { classesBouton } from "../../../../components/ui/Bouton";
import { Carte } from "../../../../components/ui/Carte";
import { EnteteDePage } from "../../../../components/ui/EnteteDePage";
import { EtatErreur } from "../../../../components/ui/EtatListe";
import { Icone } from "../../../../components/ui/Icone";
import { chargerServeur } from "../../../../lib/api-serveur";
import { construireArbre, libelleMode, type TypeMissionDetaille } from "../../../../lib/catalogue";
import type { Grade } from "../../../../lib/collaborateurs";
import { formaterNombre } from "../../../../lib/format";
import { estIdentifiant } from "../../../../lib/identifiant";
import { exigerPermission } from "../../../../lib/session";
import { obtenirLangue, obtenirT } from "../../../../lib/i18n/serveur";
import { ActionsType } from "./ActionsType";
import { ArbreModele } from "./ArbreModele";

export async function generateMetadata(): Promise<Metadata> {
  const t = await obtenirT();
  return { title: t("Type de mission", "Engagement type") };
}

export default async function PageTypeMission({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const langue = await obtenirLangue();
  const t = await obtenirT();
  if (!estIdentifiant(id)) notFound();
  const { utilisateur } = await exigerPermission("catalogue.lire");
  const peutEcrire = aPermission(utilisateur.roles, "catalogue.ecrire");
  const [r, grades] = await Promise.all([
    chargerServeur<TypeMissionDetaille>(`/api/types-mission/${id}`),
    chargerServeur<{ elements: Grade[] }>("/api/grades"),
  ]);
  if (!r.ok && r.statut === 404) notFound();
  if (!r.ok) {
    return (
      <div className="mp-page">
        <EnteteDePage
          titre={t("Type de mission", "Engagement type")}
          retour={{ href: "/catalogue", libelle: t("Catalogue", "Catalog") }}
        />
        <EtatErreur
          titre={t(
            "Le type de mission n'a pas pu être chargé.",
            "The engagement type could not be loaded.",
          )}
          message={r.message}
          hrefReessayer={`/catalogue/${id}`}
        />
      </div>
    );
  }
  const type = r.donnees;
  const listeGrades = grades.ok ? grades.donnees.elements : [];
  const libelleGrade = (code: string) => listeGrades.find((g) => g.code === code)?.libelle ?? code;

  return (
    <div className="mp-page">
      <EnteteDePage
        titre={type.libelle}
        retour={{ href: "/catalogue", libelle: t("Catalogue", "Catalog") }}
        soustitre={[type.domaine, libelleMode(type.mode_facturation, langue)]
          .filter(Boolean)
          .join(" · ")}
        badges={
          <>
            {type.a_valider ? (
              <BadgeStatut tonalite="attention">
                {t("Valeurs de départ à valider", "Starting values pending approval")}
              </BadgeStatut>
            ) : null}
            {type.actif ? null : (
              <BadgeStatut tonalite="neutre">{t("Archivé", "Archived")}</BadgeStatut>
            )}
          </>
        }
        actions={
          peutEcrire ? (
            <Link href={`/catalogue/${type.id}/modifier`} className={classesBouton("secondaire")}>
              <Icone nom="crayon" />
              <span>{t("Modifier", "Edit")}</span>
            </Link>
          ) : null
        }
      />

      {peutEcrire ? <ActionsType type={type} /> : null}

      <Carte titre={t("Caractéristiques", "Characteristics")}>
        <dl className="mp-liste-def">
          <div>
            <dt>{t("Code", "Code")}</dt>
            <dd>
              <code>{type.code}</code>
            </dd>
          </div>
          <div>
            <dt>{t("Domaine", "Domain")}</dt>
            <dd>{type.domaine ?? "—"}</dd>
          </div>
          <div>
            <dt>{t("Mode de facturation", "Billing mode")}</dt>
            <dd>{libelleMode(type.mode_facturation, langue)}</dd>
          </div>
          <div>
            <dt>{t("Durée type", "Typical duration")}</dt>
            <dd>
              {type.duree_type_jours === null
                ? "—"
                : `${formaterNombre(type.duree_type_jours, 2, langue)} ${t("jours calendaires", "calendar days")}`}
            </dd>
          </div>
          <div>
            <dt>{t("Équipe type", "Typical team")}</dt>
            <dd>
              {type.equipe_type.length === 0
                ? "—"
                : type.equipe_type
                    .map((m) => `${m.nombre} × ${libelleGrade(m.grade_code)}`)
                    .join(", ")}
            </dd>
          </div>
        </dl>
      </Carte>

      <section aria-labelledby="titre-modele" className="mp-pile">
        <h2 id="titre-modele" className="mp-section__titre">
          {t("Découpage type", "Typical work breakdown")}
        </h2>
        <p className="mp-texte-doux">
          {t(
            "Phases, lots et tâches pré-remplis à la création d'une mission de ce type, avec les jours types par grade.",
            "Phases, work packages and tasks prefilled when an engagement of this type is created, with typical days per grade.",
          )}
        </p>
        {!grades.ok ? (
          <EtatErreur
            titre={t("Les grades n'ont pas pu être chargés.", "The grades could not be loaded.")}
            message={grades.message}
            hrefReessayer={`/catalogue/${id}`}
          />
        ) : null}
        <ArbreModele
          typeId={type.id}
          arbre={construireArbre(type.elements)}
          grades={listeGrades.map((g) => ({ code: g.code, libelle: g.libelle }))}
          peutEcrire={peutEcrire}
        />
      </section>
    </div>
  );
}
