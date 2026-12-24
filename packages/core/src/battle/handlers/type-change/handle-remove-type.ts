import type { EffectKind } from "../../../enums/effect-kind";
import { PokemonType } from "../../../enums/pokemon-type";
import type { BattleEvent } from "../../../types/battle-event";
import { TypeChangeReason } from "../../../types/battle-event";
import type { Effect } from "../../../types/effect";
import type { EffectContext } from "../../effect-handler-registry";
import { applyTypeOverride } from "./apply-type-override";

/**
 * Flamme Ultime (burn-up), Double Décharge (double-shock): after dealing damage, the caster loses the
 * move's type (typeless if it had no other). It is sure to have it: the engine checks
 * `requiresUserType` before the damage. A move that hits nobody costs nothing, and
 * a caster that fell has nothing left to lose.
 */
export function handleRemoveType(context: EffectContext): BattleEvent[] {
  const { removedType } = context.effect as Extract<Effect, { kind: typeof EffectKind.RemoveType }>;
  if (
    context.targets.length === 0 ||
    context.attacker.currentHp <= 0 ||
    !context.attackerTypes.includes(removedType)
  ) {
    return [];
  }
  const { attacker: caster } = context;
  const newTypes = context.attackerTypes.filter(
    (type) => type !== removedType && type !== caster.addedType,
  );
  return applyTypeOverride(
    caster,
    newTypes,
    removedType === PokemonType.Electric ? TypeChangeReason.DoubleShock : TypeChangeReason.BurnUp,
  );
}
