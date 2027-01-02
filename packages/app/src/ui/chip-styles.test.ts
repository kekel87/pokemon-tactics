import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** `createChip` builds these names from a prefix: no search of the code finds them, so they look unused. */
const COMPOSED_CLASSES: readonly (readonly [string, readonly string[]])[] = [
  ["info-panel.css", ["ip-chip", "ip-chip-icon", "ip-chip-glyph"]],
  ["move-tooltip.css", ["mt-chip-icon"]],
];

describe("chip styles", () => {
  it.each(COMPOSED_CLASSES)("%s keeps the classes createChip composes", (file, classes) => {
    const css = readFileSync(
      new URL(`../../../ui-dom/src/styles/${file}`, import.meta.url),
      "utf8",
    );

    const missing = classes.filter((name) => !css.includes(`.${name} {`));

    expect(missing).toEqual([]);
  });
});
