import { loadData } from "@pokemon-tactic/data";
import { tagLines, type UiDomConfig } from "@pokemon-tactic/ui-dom";
import { describe, expect, it } from "vitest";
import { LOCALES } from "./locales";

const moves = new Map(loadData().moves.map((move) => [move.id, move]));

/** The tags of a move, one string per language. */
function tagsOf(moveId: string): string[] {
  const move = moves.get(moveId);
  if (move === undefined) {
    throw new Error(`no such move: ${moveId}`);
  }
  return Object.entries(LOCALES).map(([language, locale]) => {
    const config = {
      translate: (key: keyof typeof locale) => locale[key],
      getLanguage: () => language,
    } as unknown as UiDomConfig;
    return tagLines(move, config).join("\n");
  });
}

describe("wording of the move tags", () => {
  it("leaves the Sp. Atk raise of Fulgurayon to its effect line", () => {
    for (const tags of tagsOf("electro-shot")) {
      expect(tags).toContain("⏱ 2 ");
      expect(tags).not.toContain("+1");
    }
  });
});
