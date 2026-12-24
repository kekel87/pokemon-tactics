import { type TeamSlot, validateSlot } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import { playablePokemon } from "../playable/playable-pokemon";
import { ONCE_OFFERED_MOVES } from "../team/learnset-extensions";
import { getLegalMoves } from "../team/learnset-resolver";
import { buildTeamBuilderRegistry } from "../team/team-builder-registry";
import { getAllOpSets } from "./load-op-sets";

describe("builds of playable species", () => {
  it("all turn into a legal team slot", () => {
    const validator = buildTeamBuilderRegistry().validator;
    const playableIds = new Set(playablePokemon.map((entry) => entry.id));
    const playableOpSets = getAllOpSets().filter((opSet) => playableIds.has(opSet.pokemonId));

    const illegalOpSetIds = playableOpSets
      .filter((opSet) => {
        const slot: TeamSlot = {
          pokemonId: opSet.pokemonId,
          ability: opSet.ability,
          nature: opSet.nature,
          moveIds: opSet.moveIds,
          statSpread: opSet.statSpread,
          ...(opSet.heldItemId === null ? {} : { heldItemId: opSet.heldItemId }),
          ...(opSet.gender === null ? {} : { gender: opSet.gender }),
        };
        return validateSlot(slot, 0, validator).length > 0;
      })
      .map((opSet) => opSet.id);

    expect(playableOpSets.length).toBeGreaterThan(0);
    expect(illegalOpSetIds).toEqual([]);
  });

  it("belong to a playable species, so that none escapes the check above", () => {
    const playableIds = new Set(playablePokemon.map((entry) => entry.id));

    expect(getAllOpSets().filter((opSet) => !playableIds.has(opSet.pokemonId))).toEqual([]);
  });

  it("use each move once, whole stat points, and cite where they were read", () => {
    const malformed = getAllOpSets().filter(
      (opSet) =>
        new Set(opSet.moveIds).size !== opSet.moveIds.length ||
        Object.values(opSet.statSpread).some((points) => !Number.isInteger(points)) ||
        (opSet.source === "smogon") !== (opSet.sourceUrl !== undefined),
    );

    expect(malformed.map((opSet) => opSet.id)).toEqual([]);
  });

  it("no longer use a move their species never learnt", () => {
    const misused = getAllOpSets().filter((opSet) =>
      opSet.moveIds.some((moveId) => ONCE_OFFERED_MOVES[opSet.pokemonId]?.includes(moveId)),
    );
    expect(misused).toEqual([]);
  });

  it("leave legal the moves that saved teams may have copied from them", () => {
    for (const [pokemonId, moveId] of [
      ["beedrill", "leech-life"],
      ["beedrill", "quiver-dance"],
      ["beedrill", "twineedle"],
      ["fearow", "quick-attack"],
      ["parasect", "razor-leaf"],
      ["starmie", "taunt"],
      ["vaporeon", "toxic"],
    ] as const) {
      expect(getLegalMoves(pokemonId), pokemonId).toContain(moveId);
    }
  });
});
