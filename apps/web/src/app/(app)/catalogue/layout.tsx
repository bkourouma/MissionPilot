import type { ReactNode } from "react";
import { Onglets } from "../../../components/ui/Onglets";
import { sousPagesTraduites } from "../../../lib/navigation";
import { obtenirLangue, obtenirT } from "../../../lib/i18n/serveur";
import { exigerPermission } from "../../../lib/session";

export default async function LayoutCatalogue({ children }: { children: ReactNode }) {
  const { utilisateur } = await exigerPermission("catalogue.lire");
  const t = await obtenirT();
  const langue = await obtenirLangue();
  return (
    <div className="mp-rubrique">
      <Onglets
        libelle={t("Sections du catalogue", "Catalog sections")}
        pages={sousPagesTraduites("catalogue", utilisateur.roles, langue)}
      />
      {children}
    </div>
  );
}
