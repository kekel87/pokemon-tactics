import { BattleEventType } from "../enums/battle-event-type";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import type { BattleEvent } from "../types/battle-event";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";

/**
 * A Fire attack, or one of the few others that thaw (Ébullition, Sable Ardent…), frees the frozen
 * targets it wounded. Runs after the move's own effects: the burn it may inflict finds the target
 * still frozen and fails.
 */
export function thawWounded(
  move: MoveDefinition,
  targets: readonly PokemonInstance[],
  woundedPokemonIds: ReadonlySet<string> | undefined,
): BattleEvent[] {
  if (move.type !== PokemonType.Fire && move.flags?.defrost !== true) {
    return [];
  }
  const events: BattleEvent[] = [];
  for (const target of targets) {
    const frozen = target.statusEffects.some((status) => status.type === StatusType.Frozen);
    if (!frozen || target.currentHp <= 0 || woundedPokemonIds?.has(target.id) !== true) {
      continue;
    }
    target.statusEffects = target.statusEffects.filter(
      (status) => status.type !== StatusType.Frozen,
    );
    events.push({
      type: BattleEventType.StatusRemoved,
      targetId: target.id,
      status: StatusType.Frozen,
    });
  }
  return events;
}
