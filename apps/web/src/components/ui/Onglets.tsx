"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { sousPageActive, type SousPage } from "../../lib/navigation";

export interface OngletsProps {
  /**
   * Sous-pages déjà filtrées par les permissions (côté serveur), libellés DÉJÀ traduits
   * (`sousPagesTraduites`, `t(…)`) : le composant les affiche tels quels. Les traduire ici une
   * seconde fois faisait échouer la recherche du catalogue (anglais affiché en es et en ar).
   */
  pages: readonly Pick<SousPage, "id" | "libelle" | "href">[];
  libelle: string;
}

/** Navigation entre les sous-pages d'une rubrique (liens, pas un widget d'onglets ARIA). */
export function Onglets({ pages, libelle }: OngletsProps) {
  const chemin = usePathname();
  const nav = useRef<HTMLElement>(null);
  // Téléphone : la barre d'onglets défile ; l'onglet actif est ramené dans la zone visible.
  useEffect(() => {
    const barre = nav.current;
    const lien = barre?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!barre || !lien) return;
    // Calcul sur les rectangles écran : valable en LTR comme en RTL (où `scrollLeft` est négatif),
    // et ne fait défiler que la barre (`scrollIntoView` ferait aussi défiler la page).
    const l = lien.getBoundingClientRect();
    const b = barre.getBoundingClientRect();
    if (l.left < b.left) barre.scrollLeft += l.left - b.left - 16;
    else if (l.right > b.right) barre.scrollLeft += l.right - b.right + 16;
  }, [chemin]);
  if (pages.length < 2) return null;
  const active = sousPageActive(pages, chemin);
  return (
    <nav ref={nav} className="mp-onglets" aria-label={libelle}>
      <ul className="mp-onglets__liste">
        {pages.map((p) => (
          <li key={p.id}>
            <Link
              href={p.href}
              className="mp-onglets__lien"
              aria-current={p.id === active ? "page" : undefined}
            >
              {p.libelle}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
