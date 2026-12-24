import { BattleEventType } from "../../../enums/battle-event-type";
import type { AbilityChangeReason, BattleEvent } from "../../../types/battle-event";
import type { PokemonInstance } from "../../../types/pokemon-instance";
import { abilityShieldBlock, holdsAbilityShield } from "../../ability-shield";

/**
 * Apply a runtime ability change (ability-manip family, plan 153) and emit `AbilityChanged`.
 * `newAbilityId === undefined` means suppression (Suc Digestif) — the mon behaves as if it had no
 * ability. A concrete id sets the override (Soucigraine / Imitation / Échange), clearing any prior
 * suppression. Mirrors `applyTypeOverride`: a single override at a time, overwriting the previous.
 * Garde-Talent (ability-shield) keeps its holder's ability as it is.
 *
 * Aura re-evaluation (Intimidation / Magnépiège gained or lost) and the grounding/terrain
 * interactions (Lévitation) are NOT triggered here: they are read through `effectiveAbilityId` at
 * use time, and the engine's post-action `emitPositionLinkedChecks` pass re-applies/removes auras.
 */
export function applyAbilityChange(
  pokemon: PokemonInstance,
  newAbilityId: string | undefined,
  reason: AbilityChangeReason,
): BattleEvent[] {
  if (holdsAbilityShield(pokemon)) {
    return abilityShieldBlock(pokemon);
  }
  // A talent starts over with whoever receives it (Début Calme).
  pokemon.abilityTurnCounter = undefined;
  if (newAbilityId === undefined) {
    pokemon.abilitySuppressed = true;
    pokemon.abilityIdOverride = undefined;
  } else {
    pokemon.abilityIdOverride = newAbilityId;
    pokemon.abilitySuppressed = undefined;
  }
  return [
    {
      type: BattleEventType.AbilityChanged,
      pokemonId: pokemon.id,
      abilityId: newAbilityId,
      reason,
    },
  ];
}
