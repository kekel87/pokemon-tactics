import { loadData, megaEvolutionWith } from "@pokemon-tactic/data";
import { buildBattleForms } from "../battle/battle-form";
import type { HeldItemId } from "../enums/held-item-id";
import type { PokemonInstance } from "../types/pokemon-instance";
import { MockPokemon } from "./mock-pokemon";

/**
 * What a species that holds its own Mega Stone, or knows the move that stands for it, joins a battle
 * with. Mixes into the mons of `playMove`.
 */
export function megaHolderTraits(
  speciesId: string,
  heldItemId: HeldItemId | undefined,
  overrides: Partial<PokemonInstance> = {},
): Partial<PokemonInstance> {
  const { pokemon, forms } = loadData();
  const megaEvolution = megaEvolutionWith(speciesId, heldItemId, overrides.moveIds);
  const start = pokemon.find(({ id }) => id === speciesId);
  const mega = forms.find(({ id }) => id === megaEvolution?.definitionId);
  if (megaEvolution === undefined || start === undefined || mega === undefined) {
    throw new Error(`${heldItemId ?? "no item"} does nothing for ${speciesId}`);
  }
  const abilityId = overrides.abilityId ?? start.abilityId;
  const battleForms = buildBattleForms(
    [
      { ...start, ownAbilityId: abilityId },
      { ...mega, ownAbilityId: mega.abilityId },
    ],
    MockPokemon.base.level,
  );
  const [stats] = battleForms;
  if (stats === undefined) {
    throw new Error(`${speciesId} has no form`);
  }
  const { hp } = stats.combatStats;
  return {
    definitionId: speciesId,
    baseStats: stats.baseStats,
    combatStats: stats.combatStats,
    weight: stats.weight,
    maxHp: hp,
    currentHp: hp,
    battleForms,
    megaEvolution,
    ...(heldItemId === undefined ? {} : { heldItemId, lockedHeldItemIds: [heldItemId] }),
    ...overrides,
    ...(abilityId === undefined ? {} : { abilityId }),
  };
}
