import { describe, expect, it } from "vitest";
import { HOENN_EN, HOENN_ES, HOENN_FR } from "./hoenn-text";
import { JOHTO_ES } from "./johto-text";
import { SINNOH_EN, SINNOH_ES, SINNOH_FR } from "./sinnoh-text";
import { UNOVA_EN, UNOVA_ES, UNOVA_FR } from "./unova-text";

describe("a rival who wins", () => {
  it("does not send the player to heal a team the game has just healed", () => {
    const lost = [
      ...[HOENN_FR, HOENN_EN, HOENN_ES].map((texts) => texts["hoenn.rival.lost"]),
      ...[SINNOH_FR, SINNOH_EN, SINNOH_ES].map((texts) => texts["sinnoh.rival.lost"]),
      ...[UNOVA_FR, UNOVA_EN, UNOVA_ES].map((texts) => texts["unova.cheren.lost"]),
    ];

    expect(lost.filter((text) => /soign|heal|cura/i.test(text ?? "soigne"))).toEqual([]);
  });
});

describe("Silver, beaten", () => {
  it("says the same words at every battle, so never speaks of a Pokémon just received", () => {
    expect(JOHTO_ES["johto.rival.won"]).not.toMatch(/acaba de empezar/);
  });
});
