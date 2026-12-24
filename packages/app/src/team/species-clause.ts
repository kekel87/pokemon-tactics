import { duplicateSpeciesSlots, type TeamSet, type TeamSlot } from "@pokemon-tactic/core";
import { t } from "../i18n";
import { getPlayablePokemonById, getTeamBuilderRegistry } from "./team-builder-data";

/** Whether a Pokémon's species (forms included, evolutions not) already has its place in the team. */
export function speciesTakenIn(team: TeamSet): (pokemonId: string) => boolean {
  const { getDexNumber } = getTeamBuilderRegistry().validator;
  const takenDexNumbers = new Set(team.slots.map((slot) => getDexNumber(slot.pokemonId)));
  return (pokemonId) => takenDexNumbers.has(getDexNumber(pokemonId));
}

/** Slots whose species is already held by an earlier slot: `[earlier, later]` indexes. */
export function duplicateSpecies(pokemonIds: readonly string[]): [number, number][] {
  return duplicateSpeciesSlots(pokemonIds, getTeamBuilderRegistry().validator);
}

/** Why a team with two of a species cannot fight, naming them, or `null` when it can. */
export function duplicateSpeciesNotice(pokemonIds: readonly string[]): string | null {
  const nameOf = (index: number): string => {
    const pokemonId = pokemonIds[index] ?? "";
    return getPlayablePokemonById(pokemonId)?.name ?? pokemonId;
  };
  const sentences = duplicateSpecies(pokemonIds).map(([first, second]) =>
    t("teamBuilder.duplicateSpecies", { first: nameOf(first), second: nameOf(second) }),
  );
  return sentences.length === 0 ? null : sentences.join(" ");
}

export const pokemonIdsOf = (
  team: { slots: readonly Pick<TeamSlot, "pokemonId">[] } | null,
): string[] => team?.slots.map(({ pokemonId }) => pokemonId) ?? [];

/** The notice as every screen shows it. */
export function createDuplicateNoticeElement(tag: "div" | "span", notice: string): HTMLElement {
  const element = document.createElement(tag);
  element.className = "tb-duplicate-notice";
  element.dataset.testid = "team-duplicate-notice";
  element.textContent = notice;
  return element;
}
