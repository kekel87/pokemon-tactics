import type { TeamSlot } from "@pokemon-tactic/core";
import { MockTeam } from "@pokemon-tactic/core/testing";
import { loadData } from "../load-data";

/** A legal slot for a Pokémon of the roster: its first ability and its first two moves. */
export function rosterSlot(pokemonId: string, overrides: Partial<TeamSlot> = {}): TeamSlot {
  const definition = loadData().pokemon.find((pokemon) => pokemon.id === pokemonId);
  return {
    ...MockTeam.baseSlot,
    pokemonId,
    ability: definition?.abilityId ?? "",
    moveIds: definition?.movepool.slice(0, 2) ?? [],
    ...overrides,
  };
}
