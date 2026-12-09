"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { directionDe, LANGUES, LIBELLES_LANGUES } from "@missionpilot/shared";
import { changerLangue, useLangue, useT } from "./FournisseurLangue";

/**
 * Menu de langue (fr, en, es, ar) : un bouton qui montre la langue active (code + autonyme) et ouvre
 * une liste `role="menu"` d'entrées `menuitemradio` (`aria-checked`). Clavier : Entrée / Espace /
 * flèche bas ouvrent ; flèches, Début et Fin se déplacent ; Échap ferme et rend le focus au bouton ;
 * Tab ferme ; le clic extérieur ferme. Chaque entrée porte son `lang` et son `dir` (l'arabe s'écrit
 * de droite à gauche même dans une page française). Cibles de 40 px au moins (`mp-langue__choix`).
 * Le style propre au menu (`mp-langue__menu`, `mp-langue__bouton`) vient du CSS du lot d'interface ;
 * sans lui, la liste reste lisible.
 */
export function SelecteurLangue({ className }: { className?: string }) {
  const langue = useLangue();
  const t = useT();
  const [ouvert, setOuvert] = useState(false);
  const racine = useRef<HTMLDivElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  const entrees = useRef<(HTMLButtonElement | null)[]>([]);
  const idMenu = useId();

  useEffect(() => {
    if (!ouvert) return;
    const actif = Math.max(0, LANGUES.indexOf(langue));
    entrees.current[actif]?.focus();
    const dehors = (e: PointerEvent) => {
      if (racine.current && !racine.current.contains(e.target as Node)) setOuvert(false);
    };
    document.addEventListener("pointerdown", dehors);
    return () => document.removeEventListener("pointerdown", dehors);
  }, [ouvert, langue]);

  const fermer = (rendreFocus: boolean) => {
    setOuvert(false);
    if (rendreFocus) bouton.current?.focus();
  };

  const surClavierBouton = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOuvert(true);
    }
  };

  const surClavierMenu = (e: KeyboardEvent) => {
    const courant = entrees.current.findIndex((el) => el === document.activeElement);
    const n = LANGUES.length;
    let cible: number | null = null;
    if (e.key === "ArrowDown") cible = (courant + 1) % n;
    else if (e.key === "ArrowUp") cible = (courant - 1 + n) % n;
    else if (e.key === "Home") cible = 0;
    else if (e.key === "End") cible = n - 1;
    else if (e.key === "Escape") {
      e.preventDefault();
      fermer(true);
      return;
    } else if (e.key === "Tab") {
      setOuvert(false);
      return;
    }
    if (cible !== null) {
      e.preventDefault();
      entrees.current[cible]?.focus();
    }
  };

  return (
    <div
      ref={racine}
      className={["mp-langue", className].filter(Boolean).join(" ")}
      onKeyDown={ouvert ? surClavierMenu : undefined}
    >
      <button
        ref={bouton}
        type="button"
        className="mp-langue__bouton mp-langue__choix"
        aria-haspopup="menu"
        aria-expanded={ouvert}
        aria-controls={ouvert ? idMenu : undefined}
        title={t("Langue de l'interface", "Interface language")}
        onClick={() => setOuvert((o) => !o)}
        onKeyDown={surClavierBouton}
      >
        <span>{langue.toUpperCase()}</span>{" "}
        <span lang={langue} dir={directionDe(langue)}>
          {LIBELLES_LANGUES[langue]}
        </span>
      </button>
      {ouvert ? (
        <ul
          id={idMenu}
          role="menu"
          className="mp-langue__menu"
          aria-label={t("Langue de l'interface", "Interface language")}
          style={{ listStyle: "none", margin: 0, padding: 0 }}
        >
          {LANGUES.map((l, i) => (
            <li key={l} role="none">
              <button
                ref={(el) => {
                  entrees.current[i] = el;
                }}
                type="button"
                role="menuitemradio"
                aria-checked={l === langue}
                lang={l}
                dir={directionDe(l)}
                className="mp-langue__choix mp-langue__entree"
                style={{ minHeight: "2.5rem", width: "100%" }}
                tabIndex={-1}
                onClick={() => {
                  if (l !== langue) changerLangue(l);
                  else fermer(true);
                }}
              >
                {LIBELLES_LANGUES[l]}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
