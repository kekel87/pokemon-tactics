import type { MoveDefinition } from "@pokemon-tactic/core";
import { loadData } from "@pokemon-tactic/data";
import { tagLines, type UiDomConfig } from "@pokemon-tactic/ui-dom";
import { describe, expect, it } from "vitest";
import { LOCALES } from "./locales";
import type { TranslationKey } from "./types";

type Language = keyof typeof LOCALES;

const LANGUAGES = Object.keys(LOCALES) as Language[];
const variableMoves = loadData().moves.filter((move) => move.dynamicPower !== undefined);

function linesOf(move: MoveDefinition, language: Language): string[] {
  const config = {
    translate: (key: TranslationKey, params: Record<string, string | number> = {}) =>
      Object.entries(params).reduce(
        (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
        LOCALES[language][key] ?? `missing: ${key}`,
      ),
    getLanguage: () => language,
  } as unknown as UiDomConfig;
  return tagLines(move, config);
}

/** The lines a move owes to its variable power alone. */
function powerLines(move: MoveDefinition, language: Language): string[] {
  const others = linesOf({ ...move, dynamicPower: undefined }, language);
  return linesOf(move, language).filter((line) => !others.includes(line));
}

function powerLineOf(moveId: string, language: Language): string | undefined {
  const move = variableMoves.find(({ id }) => id === moveId);
  return move && powerLines(move, language)[0];
}

describe("the condition of a variable power", () => {
  it.each(variableMoves.map((move) => [move.id, move] as const))(
    "is told for %s in every language",
    (_, move) => {
      for (const language of LANGUAGES) {
        const lines = powerLines(move, language);
        expect(lines, language).toHaveLength(1);
        expect(lines[0], language).not.toMatch(/missing:|undefined|[{}]/);
      }
    },
  );

  it("carries the figures and the names of the move itself", () => {
    expect(powerLineOf("hard-press", "fr")).toContain("100 au plus");
    expect(powerLineOf("crush-grip", "fr")).toContain("120 au plus");
    expect(powerLineOf("fury-cutter", "fr")).toContain("160 au plus");
    expect(powerLineOf("last-respects", "fr")).toContain("+50 par coéquipier K.O.");
    expect(powerLineOf("round", "fr")).toContain("Chant Canon");
    expect(powerLineOf("fusion-bolt", "fr")).toContain("Flamme Croix");
  });
});
