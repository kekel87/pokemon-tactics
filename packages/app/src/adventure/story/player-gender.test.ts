import { describe, expect, it } from "vitest";
import { HOENN_ES, HOENN_FR } from "./hoenn-text";
import { JOHTO_ES, JOHTO_FR } from "./johto-text";
import { KALOS_ES, KALOS_FR } from "./kalos-text";
import { SINNOH_ES, SINNOH_FR } from "./sinnoh-text";
import { UNOVA_ES, UNOVA_FR } from "./unova-text";

/** Le joueur n'a pas de genre (décision du 2026-11-11) : aucun accord au masculin quand on lui parle. */
const MASCULINE_FR =
  /\b[Tt]u (?:es|étais|te sens)(?: \p{L}+){0,2} (?:fort|prêt|doué|génial|allé|venu|devenu|grand)(?!\p{L})|\b(?:mon petit !|un grand dresseur|adorable dresseur|dresseur sans badge|encore un !|pas le seul à|nouveau challenger|attendent un dresseur|t'es bien amusé|Prêt \?|Surpris \?)/u;
const MASCULINE_ES =
  /(?<!\p{L})(?:[Bb]ienvenido|jovencito|te sientas listo|gran entrenador|entrenador (?:tan|sin)|otro más|eres (?:uno|mi nuevo|el (?:único|nuevo))|combatirlo)(?!\p{L})/u;

const agreed = (texts: Record<string, string>, masculine: RegExp): string[] =>
  Object.entries(texts)
    .filter(([, text]) => masculine.test(text))
    .map(([key]) => key);

describe("the player has no gender", () => {
  it.each([
    ["johto", JOHTO_FR, JOHTO_ES],
    ["hoenn", HOENN_FR, HOENN_ES],
    ["sinnoh", SINNOH_FR, SINNOH_ES],
    ["unova", UNOVA_FR, UNOVA_ES],
    ["kalos", KALOS_FR, KALOS_ES],
  ])("in what %s tells them", (_region, french, spanish) => {
    expect(agreed(french, MASCULINE_FR)).toEqual([]);
    expect(agreed(spanish, MASCULINE_ES)).toEqual([]);
  });
});
