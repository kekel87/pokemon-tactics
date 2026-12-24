import { MockTeam } from "@pokemon-tactic/core/testing";
import { describe, expect, it } from "vitest";
import { lostMovesBySlot, lostMovesNotice } from "./lost-moves";
import { getAllOpSetsRaw, getMoveInfo, getPlayablePokemonById } from "./team-builder-data";

describe("moves a saved team no longer learns", () => {
  const team = MockTeam.of(
    { pokemonId: "raichu", moveIds: ["thunderbolt"] },
    { pokemonId: "kecleon", moveIds: ["toxic", "nasty-plot"] },
  );

  it("points at the slot and the move, and at nothing else", () => {
    expect([...lostMovesBySlot(team)]).toEqual([[1, new Set(["toxic"])]]);
  });

  it("names the Pokémon and its lost moves only", () => {
    const notice = lostMovesNotice(team);

    expect(notice).toContain(getPlayablePokemonById("kecleon")?.name);
    expect(notice).toContain(getMoveInfo("toxic", "kecleon")?.name);
    expect(notice).not.toContain(getMoveInfo("nasty-plot", "kecleon")?.name);
  });

  it("stays silent on a pre-evolution's move and on a move of an older game", () => {
    const legal = MockTeam.of(
      { pokemonId: "raichu", moveIds: ["charm"] },
      { pokemonId: "vaporeon", moveIds: ["toxic"] },
      { pokemonId: "charizard", moveIds: ["skull-bash"] },
    );

    expect(lostMovesNotice(legal)).toBeNull();
  });

  it("stays silent on every set we ship", () => {
    const warned = getAllOpSetsRaw().filter(
      ({ pokemonId, moveIds }) =>
        lostMovesNotice(MockTeam.of({ pokemonId, moveIds: [...moveIds] })) !== null,
    );

    expect(warned.map(({ id }) => id)).toEqual([]);
  });
});
