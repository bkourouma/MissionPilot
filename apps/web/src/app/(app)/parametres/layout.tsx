import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Onglets } from "../../../components/ui/Onglets";
import { sousPagesTraduites } from "../../../lib/navigation";
import { obtenirLangue, obtenirT } from "../../../lib/i18n/serveur";
import { obtenirSession } from "../../../lib/session";

/**
 * Paramètres : chaque sous-page exige sa permission (cabinet, clôture des temps, import…) ;
 * la rubrique est ouverte dès qu'une sous-page l'est.
 */
export default async function LayoutParametres({ children }: { children: ReactNode }) {
  const t = await obtenirT();
  const langue = await obtenirLangue();
  const { utilisateur } = await obtenirSession();
  if (sousPagesTraduites("parametres", utilisateur.roles, langue).length === 0)
    redirect("/acces-refuse");
  return (
    <div className="mp-rubrique">
      <Onglets
        libelle={t("Sections des paramètres", "Settings sections")}
        pages={sousPagesTraduites("parametres", utilisateur.roles, langue)}
      />
      {children}
    </div>
  );
}
