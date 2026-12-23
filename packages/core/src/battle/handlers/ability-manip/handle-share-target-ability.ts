import type { EffectKind } from "../../../enums/effect-kind";
import type { BattleEvent } from "../../../types/battle-event";
import { AbilityChangeReason } from "../../../types/battle-event";
import type { Effect } from "../../../types/effect";
import { manhattanDistance } from "../../../utils/manhattan-distance";
import type { EffectContext } from "../../effect-handler-registry";
import { effectiveAbilityId } from "../../effective-ability";
import { moveFailed } from "../../move-failed";
import { shouldSubstituteBlock } from "../../substitute-system";
import { applyAbilityChange } from "./apply-ability-change";
import { isAbilityUncopyable } from "./is-ability-uncopyable";

/**
 * Décalquage (doodle): the user and its allies within `radius` take the target's ability, but for
 * those whose own can't be moved. Fails when that leaves nobody, or behind a Clone.
 */
export function handleShareTargetAbility(context: EffectContext): BattleEvent[] {
  const { attacker, move, state, abilityRegistry } = context;
  const { radius } = context.effect as Extract<
    Effect,
    { kind: typeof EffectKind.ShareTargetAbility }
  >;
  const [target] = context.targets;
  const copied = target === undefined ? undefined : effectiveAbilityId(target);
  if (
    target === undefined ||
    copied === undefined ||
    shouldSubstituteBlock(attacker, target, move) ||
    isAbilityUncopyable(abilityRegistry, copied)
  ) {
    return moveFailed(attacker.id, move);
  }
  const events = [...state.pokemon.values()]
    .filter((pokemon) => {
      const current = effectiveAbilityId(pokemon);
      return (
        pokemon.currentHp > 0 &&
        pokemon.playerId === attacker.playerId &&
        manhattanDistance(pokemon.position, attacker.position) <= radius &&
        current !== copied &&
        (current === undefined || abilityRegistry?.get(current)?.unsuppressable !== true)
      );
    })
    .flatMap((pokemon) => applyAbilityChange(pokemon, copied, AbilityChangeReason.RolePlay));
  return events.length > 0 ? events : moveFailed(attacker.id, move);
}
