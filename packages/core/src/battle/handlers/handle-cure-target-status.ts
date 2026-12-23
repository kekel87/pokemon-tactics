import { BattleEventType } from "../../enums/battle-event-type";
import { EffectKind } from "../../enums/effect-kind";
import type { BattleEvent } from "../../types/battle-event";
import type { PokemonInstance } from "../../types/pokemon-instance";
import { cureMajorStatus } from "../cure-major-status";
import type { EffectContext } from "../effect-handler-registry";
import { isHealBlocked } from "../heal-block-system";
import { moveFailed } from "../move-failed";
import { isOffensiveMove } from "../pressure";
import { shouldSubstituteBlock } from "../substitute-system";

/**
 * Purification (purify): cures the target, and only then heals its user; fails on a healthy target or
 * behind its Clone. Aria de l'Écume (sparkling-aria): the burn of whoever it wounded, and still stands.
 */
export function handleCureTargetStatus(context: EffectContext): BattleEvent[] {
  const { attacker, effect, move, shared } = context;
  if (effect.kind !== EffectKind.CureTargetStatus) {
    return [];
  }
  if (isOffensiveMove(move)) {
    return context.targets
      .filter((target) => target.currentHp > 0 && shared.woundedPokemonIds?.has(target.id) === true)
      .flatMap((target) => cureMajorStatus(target, effect.only));
  }
  const target = context.targets[0];
  if (target === undefined) {
    return [];
  }
  const cured = shouldSubstituteBlock(attacker, target, move)
    ? []
    : cureMajorStatus(target, effect.only);
  if (cured.length === 0) {
    return moveFailed(attacker.id, move);
  }
  return effect.healsUser === undefined
    ? cured
    : [...cured, ...healUser(attacker, effect.healsUser)];
}

function healUser(user: PokemonInstance, percent: number): BattleEvent[] {
  if (isHealBlocked(user)) {
    return [{ type: BattleEventType.HealPrevented, pokemonId: user.id }];
  }
  const healed = Math.min(user.maxHp - user.currentHp, Math.ceil(user.maxHp * percent));
  if (healed <= 0) {
    return [];
  }
  user.currentHp += healed;
  return [{ type: BattleEventType.HpRestored, pokemonId: user.id, amount: healed }];
}
