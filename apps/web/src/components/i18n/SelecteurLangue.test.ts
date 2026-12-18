import * as React from "react";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FournisseurLangue } from "./FournisseurLangue";
import { SelecteurLangue } from "./SelecteurLangue";

// Vitest transpile les .tsx en JSX « classique » : le runtime attend `React`.
(globalThis as { React?: unknown }).React = React;

describe("SelecteurLangue (rendu serveur, menu fermé)", () => {
  it("montre la langue active (code et autonyme) dans un bouton de menu fermé", () => {
    const html = renderToString(
      createElement(
        FournisseurLangue,
        { langue: "ar", catalogue: null },
        createElement(SelecteurLangue),
      ),
    );
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("AR");
    expect(html).toContain("العربية");
    expect(html).toContain('class="mp-langue"');
    expect(html).not.toContain('role="menu"');
  });
});
