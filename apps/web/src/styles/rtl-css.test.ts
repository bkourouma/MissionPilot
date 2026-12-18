import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Garde-fou RTL (ADR-015) : l'arabe s'écrit de droite à gauche, donc toute feuille de style et tout
 * style en ligne du web utilise des propriétés LOGIQUES (`margin-inline-start`, `inset-inline-end`,
 * `text-align: start`, `float: inline-start`, `border-start-end-radius`…), jamais leur équivalent
 * physique (`margin-left`, `left`, `text-align: right`…). Un écart se corrige en passant au logique ;
 * une exception voulue (axe des temps d'un graphique, par exemple) s'ajoute à EXCEPTIONS avec sa
 * raison, et l'entrée disparaît dès qu'elle ne sert plus (le test échoue sur une exception inutile).
 */

const RACINE_SRC = fileURLToPath(new URL("../", import.meta.url));

type Exception = {
  /** Fin du chemin du fichier (séparateur `/`), relatif à `apps/web/src`. */
  fichier: string;
  /** Texte de la déclaration concernée, `propriété: valeur` (comparé à la forme normalisée). */
  declaration: RegExp;
  /** Pourquoi la forme physique est voulue. */
  raison: string;
};

/**
 * Exceptions assumées (axes de temps de gauche à droite, motifs symétriques, positions de fond).
 */
const EXCEPTIONS_CSS: Exception[] = [
  {
    fichier: "styles/composants.css",
    declaration: /^background-position\s*:/,
    raison:
      'Flèche du <select> dessinée en dégradés, à 18 px du bord physique droit (ltr) ou gauche (règle `[dir="rtl"]`).',
  },
  {
    fichier: "styles/composants.css",
    declaration: /^transform\s*:\s*scaleX\(-1\)/,
    raison: 'Miroir des icônes directionnelles (chevrons, sortie, envoi) sous `[dir="rtl"]`.',
  },
  {
    fichier: "styles/socle-donnees.css",
    declaration: /^(background-position|background)\s*:\s*(-?100% 0|linear-gradient\(\s*90deg)/,
    raison:
      "Reflet du squelette de chargement : dégradé symétrique, animation inversée en RTL (`animation-direction: reverse`).",
  },
  {
    fichier: "styles/temps.css",
    declaration: /^mask-image\s*:\s*linear-gradient\(\s*to (right|left),/,
    raison:
      'Fondu de défilement de la grille de charge, au bord de fin : « to right » en ltr, « to left » sous `[dir="rtl"]` (un dégradé n\'a pas de direction logique).',
  },
  {
    fichier: "styles/missions.css",
    declaration: /^transform\s*:\s*translate\(-50%, -50%\)/,
    raison:
      "Jalon du diagramme de Gantt : centré sur son abscisse `left: x%` posée en ligne ; la piste du Gantt est en direction ltr (axe des temps).",
  },
];

/** Exceptions des styles en ligne (`style={{ left: "…%" }}`) : positions sur un axe de temps. */
const EXCEPTIONS_STYLE_EN_LIGNE: Exception[] = [
  {
    fichier: "app/(app)/missions/[id]/planning/page.tsx",
    declaration: /^left\s*:/,
    raison: "Diagramme de Gantt : abscisse en pourcentage sur un axe de temps de gauche à droite.",
  },
];

function fichiers(dossier: string, extensions: string[], sortie: string[] = []): string[] {
  for (const entree of readdirSync(dossier, { withFileTypes: true })) {
    if (entree.name === "node_modules" || entree.name === ".next") continue;
    const chemin = join(dossier, entree.name);
    if (entree.isDirectory()) fichiers(chemin, extensions, sortie);
    else if (extensions.some((e) => entree.name.endsWith(e)) && !entree.name.endsWith(".test.ts"))
      sortie.push(chemin);
  }
  return sortie;
}

function relatif(chemin: string): string {
  return relative(RACINE_SRC, chemin).split("\\").join("/");
}

/** Remplace les commentaires CSS par des espaces (les numéros de ligne restent justes). */
function sansCommentaires(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));
}

/** Découpe une valeur en jetons de premier niveau (les parenthèses restent entières). */
function jetons(valeur: string): string[] {
  const sortie: string[] = [];
  let profondeur = 0;
  let courant = "";
  for (const c of valeur.trim()) {
    if (c === "(") profondeur++;
    if (c === ")") profondeur--;
    if (/\s/.test(c) && profondeur === 0) {
      if (courant) sortie.push(courant);
      courant = "";
    } else courant += c;
  }
  if (courant) sortie.push(courant);
  return sortie;
}

function nul(jeton: string): boolean {
  return /^[-+]?0*\.?0*(px|rem|em|%)?$/.test(jeton);
}

/** Motifs physiques interdits, retournés sous forme de raison lisible (ou null si la déclaration est logique). */
function problemeRtl(propriete: string, valeurBrute: string): string | null {
  const valeur = valeurBrute.replace(/\s+/g, " ").trim();
  const bas = valeur.toLowerCase();
  if (propriete === "left" || propriete === "right")
    return `« ${propriete} » physique : utiliser inset-inline-${propriete === "left" ? "start" : "end"}`;
  if (/^(margin|padding|scroll-margin|scroll-padding)-(left|right)$/.test(propriete))
    return `« ${propriete} » physique : utiliser la forme -inline-start / -inline-end`;
  if (/^border-(left|right)(-|$)/.test(propriete))
    return `« ${propriete} » physique : utiliser border-inline-start / border-inline-end`;
  if (/^border-(top|bottom)-(left|right)-radius$/.test(propriete))
    return `« ${propriete} » physique : utiliser border-start-start-radius et ses trois pendants`;
  if (/^(text-align|text-align-last)$/.test(propriete) && /^(left|right)\b/.test(bas))
    return `« ${propriete}: ${bas} » : utiliser start / end`;
  if ((propriete === "float" || propriete === "clear") && /^(left|right)\b/.test(bas))
    return `« ${propriete}: ${bas} » : utiliser inline-start / inline-end`;
  if (propriete === "transform" || propriete === "translate") {
    // `var(--mp-sens)` (1 / -1 selon le sens d'écriture) rend la translation correcte en RTL.
    if (
      /translatex\(|translate3d\(|translate\(/.test(bas) &&
      !bas.includes("--mp-sens") &&
      !/translate\(\s*0(px|%)?\s*[,)]/.test(bas)
    )
      return "translation horizontale : inverser le signe en RTL (règle `:dir(rtl)`) ou utiliser une propriété logique";
    if (/scalex\(/.test(bas)) return "scaleX : à miroiter explicitement en RTL";
  }
  // Dégradé à la fois « to left » et « to right » : ombres de défilement symétriques, rien à inverser.
  const symetrique = /to left/.test(bas) && /to right/.test(bas);
  if (
    !symetrique &&
    /gradient\(\s*(to (left|right)|-?\d+(\.\d+)?deg)/.test(bas) &&
    !/gradient\(\s*(45|135|225|315)deg/.test(bas)
  )
    return "dégradé orienté à gauche / à droite : à inverser en RTL";
  if (
    /^(background-position|mask-position|object-position|transform-origin|perspective-origin)(-x)?$/.test(
      propriete,
    )
  )
    return `« ${propriete} » horizontal physique : à écrire en logique ou à inverser en RTL`;
  if (propriete === "background" && /(\s|^)(left|right)(\s|$)/.test(bas))
    return "arrière-plan positionné à gauche / à droite";
  if (propriete === "box-shadow") {
    for (const ombre of valeur.split(/,(?![^(]*\))/)) {
      const j = jetons(ombre).filter((x) => x !== "inset");
      if (j[0] && /^[-+]?\d/.test(j[0]) && !nul(j[0]))
        return "ombre à décalage horizontal : à inverser en RTL";
    }
  }
  if (
    [
      "margin",
      "padding",
      "border-width",
      "border-style",
      "border-color",
      "scroll-margin",
      "scroll-padding",
      "inset",
    ].includes(propriete)
  ) {
    const j = jetons(valeur);
    if (j.length === 4 && j[1] !== j[3])
      return `« ${propriete} » à quatre valeurs asymétriques en physique : décomposer en propriétés logiques`;
  }
  if (propriete === "border-radius") {
    const j = jetons(valeur.split("/")[0] ?? "");
    if (
      j.length >= 2 &&
      (j.length === 4 ? j[0] !== j[1] || j[2] !== j[3] : j.length === 3 ? j[0] !== j[1] : false)
    )
      return "« border-radius » asymétrique : utiliser border-start-start-radius et ses pendants";
  }
  return null;
}

type Declaration = { ligne: number; propriete: string; valeur: string };

/** Extrait les déclarations `propriété: valeur` d'une feuille de style (sans commentaires). */
function declarations(css: string): Declaration[] {
  const nettoye = sansCommentaires(css);
  const sortie: Declaration[] = [];
  const re = /(?<![\w.#-])([a-z-]+)\s*:\s*([^;{}]*)(?=[;}])/g;
  for (const m of nettoye.matchAll(re)) {
    const propriete = m[1] as string;
    const valeur = (m[2] as string).replace(/\s*!important\s*$/, "");
    const ligne = nettoye.slice(0, m.index).split("\n").length;
    sortie.push({ ligne, propriete, valeur });
  }
  return sortie;
}

/** Écarts physiques des feuilles de style et exceptions effectivement utilisées. */
function analyserCss(css: string[]): { ecarts: string[]; utilisees: Set<Exception> } {
  const ecarts: string[] = [];
  const utilisees = new Set<Exception>();
  for (const f of css) {
    const rel = relatif(f);
    for (const d of declarations(readFileSync(f, "utf8"))) {
      const probleme = problemeRtl(d.propriete, d.valeur);
      if (!probleme) continue;
      const forme = `${d.propriete}: ${d.valeur.trim()}`;
      const exception = EXCEPTIONS_CSS.find(
        (e) => rel.endsWith(e.fichier) && e.declaration.test(forme),
      );
      if (exception) {
        utilisees.add(exception);
        continue;
      }
      ecarts.push(`${rel}:${d.ligne}  ${forme}  -> ${probleme}`);
    }
  }
  return { ecarts, utilisees };
}

describe("garde-fou RTL : feuilles de style", () => {
  const css = fichiers(RACINE_SRC, [".css"]);

  it("trouve les feuilles de style du web", () => {
    expect(css.length).toBeGreaterThan(40);
  });

  it("n'emploie aucune propriété physique non listée en exception", () => {
    const { ecarts } = analyserCss(css);
    expect(ecarts, `Propriétés physiques (RTL) :\n${ecarts.join("\n")}`).toEqual([]);
  });

  it("ne garde aucune exception CSS devenue inutile", () => {
    const { utilisees } = analyserCss(css);
    const inutiles = EXCEPTIONS_CSS.filter((e) => !utilisees.has(e)).map((e) => e.fichier);
    expect(inutiles).toEqual([]);
  });
});

describe("garde-fou RTL : styles en ligne et objets de style", () => {
  const sources = fichiers(RACINE_SRC, [".tsx", ".ts"]);
  const CLES =
    /(?<![\w.])(left|right|marginLeft|marginRight|paddingLeft|paddingRight|borderLeft\w*|borderRight\w*|borderTopLeftRadius|borderTopRightRadius|borderBottomLeftRadius|borderBottomRightRadius|scrollMarginLeft|scrollMarginRight)\s*:/;
  const ALIGNEMENT = /(?<![\w.])(textAlign|float|clear)\s*:\s*["'](left|right)["']/;

  function analyser(): { ecarts: string[]; utilisees: Set<Exception> } {
    const ecarts: string[] = [];
    const utilisees = new Set<Exception>();
    for (const f of sources) {
      const rel = relatif(f);
      const lignes = readFileSync(f, "utf8").split("\n");
      lignes.forEach((ligne, i) => {
        // Lignes de commentaire JSDoc / bloc (` * …`, `/* …`) : jamais du code.
        if (/^\s*(\*|\/\*)/.test(ligne)) return;
        const code = ligne.replace(/\/\/.*$/, "").replace(/\/\*.*?\*\//g, "");
        const m = CLES.exec(code) ?? ALIGNEMENT.exec(code);
        if (!m) return;
        // Une clé `left:` hors d'un objet de style (donnée métier, option d'API) se signale ici aussi :
        // la corriger (renommer) ou l'ajouter en exception avec sa raison.
        const forme = code.slice(m.index).trim();
        const exception = EXCEPTIONS_STYLE_EN_LIGNE.find(
          (e) => rel.endsWith(e.fichier) && e.declaration.test(forme),
        );
        if (exception) {
          utilisees.add(exception);
          return;
        }
        ecarts.push(`${rel}:${i + 1}  ${forme.slice(0, 80)}`);
      });
    }
    return { ecarts, utilisees };
  }

  it("n'emploie aucune clé de style physique non listée en exception", () => {
    const { ecarts } = analyser();
    expect(ecarts, `Styles en ligne physiques (RTL) :\n${ecarts.join("\n")}`).toEqual([]);
  });

  it("ne garde aucune exception de style en ligne devenue inutile", () => {
    const { utilisees } = analyser();
    const inutiles = EXCEPTIONS_STYLE_EN_LIGNE.filter((e) => !utilisees.has(e)).map(
      (e) => e.fichier,
    );
    expect(inutiles).toEqual([]);
  });
});

describe("garde-fou RTL : le détecteur", () => {
  it("repère les formes physiques", () => {
    expect(problemeRtl("margin-left", "1rem")).not.toBeNull();
    expect(problemeRtl("left", "0")).not.toBeNull();
    expect(problemeRtl("text-align", "right")).not.toBeNull();
    expect(problemeRtl("float", "left")).not.toBeNull();
    expect(problemeRtl("padding", "0 1px 0 2px")).not.toBeNull();
    expect(problemeRtl("transform", "translateX(1rem)")).not.toBeNull();
    expect(problemeRtl("background", "linear-gradient(to right, red, blue)")).not.toBeNull();
    expect(problemeRtl("box-shadow", "4px 0 8px rgba(0,0,0,.2)")).not.toBeNull();
    expect(problemeRtl("border-radius", "0 3px 3px 0")).not.toBeNull();
  });

  it("laisse passer les formes logiques et symétriques", () => {
    expect(problemeRtl("margin-inline-start", "1rem")).toBeNull();
    expect(problemeRtl("inset-inline-end", "0")).toBeNull();
    expect(problemeRtl("text-align", "start")).toBeNull();
    expect(problemeRtl("padding", "0 1px")).toBeNull();
    expect(problemeRtl("margin", "0 auto")).toBeNull();
    expect(problemeRtl("inset", "auto 0 0 0")).toBeNull();
    expect(problemeRtl("transform", "translateY(-50%)")).toBeNull();
    expect(problemeRtl("box-shadow", "0 4px 8px rgba(0,0,0,.2)")).toBeNull();
    expect(problemeRtl("border-radius", "var(--mp-rayon)")).toBeNull();
  });
});
