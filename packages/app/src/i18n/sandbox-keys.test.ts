import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("takes every sandbox label from the locales", () => {
  const source = readFileSync(new URL("../ui/SandboxPanel.ts", import.meta.url), "utf8");
  const written = [...source.matchAll(/(?:label:|textContent =) "([^"]+)"/g)]
    .map((match) => match[1] ?? "")
    // The maps of the studio go by their file names, X and Y are the axes.
    .filter((label) => /\p{L}/u.test(label) && !/^(Sandbox|Decorations|— Maps|[XY]$)/.test(label));
  expect(written).toEqual([]);
});
