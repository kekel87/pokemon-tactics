import { describe, expect, it } from "vitest";
import { STORY_ES, STORY_FR } from "./story-text";

/** Le joueur n'a pas de genre (décision du 2026-11-11) : aucun accord au masculin quand on lui parle. */
const MASCULINE_FR =
  /\b[Tt]u (?:es|étais|te sens)(?: \p{L}+){0,2} (?:fort|prêt|doué|génial|allé|venu|devenu|grand|passé|arrivé|resté)(?!\p{L})|[Tt]u (?:\p{L}+ ){1,2}être mis |\b(?:mon petit !|un grand dresseur|adorable dresseur|dresseur sans badge|encore un !|pas le seul à|nouveau challenger|attendent un dresseur|t'es bien amusé|Prêt \?|Surpris \?)/u;
const MASCULINE_ES =
  /(?<!\p{L})(?:[Bb]ienvenido|jovencito|te sientas listo|gran entrenador|entrenador (?:tan|sin)|otro más|eres (?:uno|mi nuevo|el (?:único|nuevo))|combatirlo)(?!\p{L})/u;

const agreed = (texts: Record<string, string>, masculine: RegExp): string[] =>
  Object.entries(texts)
    .filter(([, text]) => masculine.test(text))
    .map(([key]) => key);

describe("the player has no gender", () => {
  it("in what the nine regions tell them", () => {
    expect(agreed(STORY_FR, MASCULINE_FR)).toEqual([]);
    expect(agreed(STORY_ES, MASCULINE_ES)).toEqual([]);
  });
});
