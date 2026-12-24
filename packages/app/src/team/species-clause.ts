import { type TeamSet, TeamSetValidationErrorKind, validateTeamSet } from "@pokemon-tactic/core";
import { getTeamBuilderRegistry } from "./team-builder-data";

/** Whether a Pokémon's species (forms included, evolutions not) already has its place in the team. */
export function speciesTakenIn(team: TeamSet): (pokemonId: string) => boolean {
  const { getDexNumber } = getTeamBuilderRegistry().validator;
  const takenDexNumbers = new Set(team.slots.map((slot) => getDexNumber(slot.pokemonId)));
  return (pokemonId) => takenDexNumbers.has(getDexNumber(pokemonId));
}

/** Slots whose species is already held by an earlier slot: `[earlier, later]` indexes. */
export function duplicateSpecies(team: TeamSet): [number, number][] {
  const { validator } = getTeamBuilderRegistry();
  return validateTeamSet(team, { registry: validator })
    .errors.filter((error) => error.kind === TeamSetValidationErrorKind.DuplicatePokemon)
    .map((error) => [Number(error.context?.conflictsWithSlot), error.slotIndex ?? 0]);
}
