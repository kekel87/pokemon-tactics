import { expect, it } from "vitest";
import { Language, translateIn } from "./index";

it("counts one missed turn without a plural (a battle of three warns at the first)", () => {
  expect(
    translateIn(Language.French, "battle.network.missedTurns", { player: 3, missed: 1, limit: 2 }),
  ).toBe("Tours manqués par le Joueur 3 : 1 sur 2");
});
