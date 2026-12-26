import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const source = readFileSync(new URL("../ui/SandboxPanel.ts", import.meta.url), "utf8");

it("never pins a sandbox name to one language", () => {
  expect(source).not.toMatch(/\.(fr|en|es)\b/);
});

it("takes every sandbox label from the locales", () => {
  const written = [...source.matchAll(/(?:label:|textContent =) "([^"]+)"/g)]
    .map((match) => match[1] ?? "")
    // The maps of the studio go by their file names, X and Y are the axes.
    .filter((label) => /\p{L}/u.test(label) && !/^(Sandbox|Decorations|[XY]$)/.test(label));
  expect(written).toEqual([]);
});
