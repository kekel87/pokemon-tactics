import { describe, expect, it } from "vitest";
import { LOCALES } from "./locales";

/** Le nom du projet et celui de la société s'écrivent sans accent ; les crédits citent la marque. */
const PROPER_NAMES = /Pokemon Tactics|The Pokemon Company/g;

describe("the word « Pokémon »", () => {
  it.each(Object.entries(LOCALES))("keeps its accent in every text (%s)", (_language, texts) => {
    const misspelled = Object.entries(texts).filter(
      ([key, text]) =>
        key !== "credits.disclaimer" && text.replace(PROPER_NAMES, "").includes("Pokemon"),
    );

    expect(misspelled).toEqual([]);
  });
});
