import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Onglets } from "../../../components/ui/Onglets";
import { sousPagesTraduites } from "../../../lib/navigation";
import { obtenirLangue, obtenirT } from "../../../lib/i18n/serveur";
import { obtenirSession } from "../../../lib/session";

/**
 * Facturation : factures (facture.lire), encaissements (encaissement.gerer) et créances.
 * Chaque page vérifie sa propre permission ; la rubrique est ouverte dès qu'une sous-page l'est.
 */
export default async function LayoutFacturation({ children }: { children: ReactNode }) {
  const { utilisateur } = await obtenirSession();
  const t = await obtenirT();
  const langue = await obtenirLangue();
  const pages = sousPagesTraduites("facturation", utilisateur.roles, langue);
  if (pages.length === 0) redirect("/acces-refuse");
  return (
    <div className="mp-rubrique">
      <Onglets libelle={t("Sections de la facturation", "Billing sections")} pages={pages} />
      {children}
    </div>
  );
}
