import { type TeamSet, TeamSetValidationErrorKind, validateTeamSet } from "@pokemon-tactic/core";
import { getTeamBuilderRegistry } from "./team-builder-data";

/** Whether a Pokémon's family (evolutions and forms included) already has its place in the team. */
export function familyTakenIn(team: TeamSet): (pokemonId: string) => boolean {
  const { getSpeciesRoot } = getTeamBuilderRegistry().validator;
  const families = new Set(team.slots.map((slot) => getSpeciesRoot(slot.pokemonId)));
  return (pokemonId) => families.has(getSpeciesRoot(pokemonId));
}

/** Slots whose family is already held by an earlier slot: `[earlier, later]` indexes. */
export function duplicateFamilies(team: TeamSet): [number, number][] {
  const { validator } = getTeamBuilderRegistry();
  return validateTeamSet(team, { registry: validator })
    .errors.filter((error) => error.kind === TeamSetValidationErrorKind.DuplicatePokemon)
    .map((error) => [Number(error.context?.conflictsWithSlot), error.slotIndex ?? 0]);
}
