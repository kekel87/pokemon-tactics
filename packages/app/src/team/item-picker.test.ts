import { HeldItemId } from "@pokemon-tactic/core";
import { MEGA_STONES } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { getItemsFor } from "./team-builder-data";

function stonesOffered(pokemonId: string) {
  return getItemsFor(pokemonId)
    .map(({ id }) => id)
    .filter((id) => MEGA_STONES.has(id));
}

describe("the items offered to a Pokémon", () => {
  it("starts with its own Mega Stones and leaves out those of the others", () => {
    const first = getItemsFor("charizard").slice(0, 2);
    expect(first.map(({ id }) => id)).toEqual([HeldItemId.CharizarditeX, HeldItemId.CharizarditeY]);
    expect(stonesOffered("charizard")).toHaveLength(2);
    expect(stonesOffered("pikachu")).toEqual([]);
  });

  it("gives everybody every other item", () => {
    const count = Object.values(HeldItemId).length - MEGA_STONES.size;
    expect(getItemsFor("pikachu").filter(({ implemented }) => implemented)).toHaveLength(count);
  });
});
