import { describe, expect, it, vi } from "vitest";
import { creerRechercheCatalogue } from "@missionpilot/shared";
import { loadConfig } from "../config.js";
import type { Database } from "../db/pool.js";

// Catalogues de test à la place des fichiers de production (le gestionnaire d'erreurs de buildApp
// passe par traduireMessage, qui lit `cataloguesApi`).
vi.mock("./chargeur-catalogue.js", () => {
  const recherches = {
    es: creerRechercheCatalogue({
      exact: { "Requête refusée : origine non autorisée.": "Solicitud rechazada (test)." },
    }),
    ar: creerRechercheCatalogue({
      exact: { "Requête refusée : origine non autorisée.": "طلب مرفوض (اختبار)." },
    }),
  };
  return { cataloguesApi: (langue: "es" | "ar") => recherches[langue] };
});

const { buildApp } = await import("../app.js");

/**
 * Gestionnaire d'erreurs réel de `buildApp`, sans base : la garde d'origine (onRequest) lève une
 * AppError 403 avant toute lecture de session ; un POST avec une origine étrangère l'atteint.
 */
async function appel(headers: Record<string, string>) {
  const db = {} as unknown as Database;
  const app = await buildApp(loadConfig({ NODE_ENV: "test" }), db);
  try {
    const r = await app.inject({
      method: "POST",
      url: "/api/nimporte-quoi",
      headers: { origin: "https://autre-site.example", ...headers },
      payload: {},
    });
    return { statut: r.statusCode, message: r.json().erreur.message as string };
  } finally {
    await app.close();
  }
}

describe("gestionnaire d'erreurs : langue de la requête", () => {
  it("fr par défaut", async () => {
    const r = await appel({});
    expect(r.statut).toBe(403);
    expect(r.message).toBe("Requête refusée : origine non autorisée.");
  });

  it("cookie mp_langue=es / ar : catalogue de la langue", async () => {
    expect((await appel({ cookie: "mp_langue=es" })).message).toBe("Solicitud rechazada (test).");
    expect((await appel({ cookie: "mp_langue=ar" })).message).toBe("طلب مرفوض (اختبار).");
  });

  it("en-tête x-mp-langue, prioritaire sur le cookie", async () => {
    const r = await appel({ "x-mp-langue": "ar", cookie: "mp_langue=es" });
    expect(r.message).toBe("طلب مرفوض (اختبار).");
  });

  it("en : anglais de la table ; Accept-Language reconnu", async () => {
    expect((await appel({ "x-mp-langue": "en" })).message).toBe(
      "Request refused: origin not allowed.",
    );
    expect((await appel({ "accept-language": "es-ES,es;q=0.9" })).message).toBe(
      "Solicitud rechazada (test).",
    );
  });
});
