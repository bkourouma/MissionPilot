import {
  aPermission,
  type Langue,
  type Permission,
  type Role,
  type Traduire,
  creerTraduire,
} from "@missionpilot/shared";

/** Navigation de la rubrique « Agents IA » et droits d'affichage. */

/* ----- Navigation de la rubrique ----- */

export interface SousPageAgents {
  id: string;
  libelle: string;
  href: string;
  permission: Permission;
}

export const SOUS_PAGES_AGENTS: readonly SousPageAgents[] = [
  { id: "equipe", libelle: "Équipe d'agents", href: "/agents", permission: "agent.lire" },
  { id: "autonomie", libelle: "Autonomie", href: "/agents/autonomie", permission: "agent.lire" },
  { id: "executions", libelle: "Exécutions", href: "/agents/executions", permission: "agent.lire" },
  {
    id: "evaluations",
    libelle: "Évaluations",
    href: "/agents/evaluations",
    permission: "agent.lire",
  },
  {
    id: "contribution",
    libelle: "Contribution de l'IA",
    href: "/agents/contribution",
    permission: "agent.lire",
  },
];

/**
 * Libellés des sous-pages par identifiant, un appel `t(fr, en)` chacun : l'extracteur du catalogue
 * es / ar les relève tous (une table fr / en écarterait une paire identique). Le français reprend
 * celui de `SOUS_PAGES_AGENTS` (test de cohérence).
 */
export const libellesSousPagesAgents = (t: Traduire): Record<string, string> => ({
  equipe: t("Équipe d'agents", "Agent team"),
  autonomie: t("Autonomie", "Autonomy"),
  executions: t("Exécutions", "Executions"),
  evaluations: t("Évaluations", "Evaluations"),
  contribution: t("Contribution de l'IA", "AI contribution"),
});

export function sousPagesAgents(roles: readonly Role[], langue: Langue = "fr"): SousPageAgents[] {
  const libelles = libellesSousPagesAgents(creerTraduire(langue));
  return SOUS_PAGES_AGENTS.filter((p) => aPermission(roles, p.permission)).map((p) => ({
    ...p,
    libelle: libelles[p.id] ?? p.libelle,
  }));
}

/** Droits d'affichage (l'API reste la source de vérité). */
export function droitsAgents(roles: readonly Role[]) {
  return {
    gerer: aPermission(roles, "agent.gerer"),
    decider: aPermission(roles, "autonomie.decider"),
    couper: aPermission(roles, "agent.gerer") || aPermission(roles, "autonomie.decider"),
    lever: aPermission(roles, "autonomie.decider"),
    /** Incident MAJEUR (rétrogradation automatique) : agent.gerer ou autonomie.decider. */
    incidentMajeur: aPermission(roles, "agent.gerer") || aPermission(roles, "autonomie.decider"),
    /** Brique R0 (seule à pouvoir aller jusqu'à N4) : associé. */
    declarerR0: aPermission(roles, "autonomie.decider"),
  };
}
