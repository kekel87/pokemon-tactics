import { PokemonType } from "../enums/pokemon-type";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import { effectiveAbilityId } from "./effective-ability";

const AURA_MULTIPLIER = 4 / 3;
const BROKEN_AURA_MULTIPLIER = 3 / 4;
const AURA_TYPE_BY_ABILITY: Readonly<Record<string, PokemonType>> = {
  "fairy-aura": PokemonType.Fairy,
  "dark-aura": PokemonType.Dark,
};

/**
 * Aura Féérique / Aura Ténébreuse (fairy-aura, dark-aura): while a living holder stands anywhere on the
 * field, every Fairy (Dark) move hits ×4/3, whoever uses it. Aura Inversée (aura-break) on the field
 * turns that into ×3/4. Field-wide like the canon, so it needs `state` (applied in `damage-context`).
 */
export function typeAuraMultiplier(state: BattleState, move: MoveDefinition): number {
  let auraActive = false;
  let auraBroken = false;
  for (const pokemon of state.pokemon.values()) {
    if (pokemon.currentHp <= 0) {
      continue;
    }
    const abilityId = effectiveAbilityId(pokemon);
    if (abilityId === "aura-break") {
      auraBroken = true;
    } else if (abilityId !== undefined && AURA_TYPE_BY_ABILITY[abilityId] === move.type) {
      auraActive = true;
    }
  }
  if (!auraActive) {
    return 1;
  }
  return auraBroken ? BROKEN_AURA_MULTIPLIER : AURA_MULTIPLIER;
}
