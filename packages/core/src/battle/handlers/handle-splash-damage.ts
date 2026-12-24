import { trainerDamage } from "../../adventure/battle/adventure-battle-state";
import type { EffectKind } from "../../enums/effect-kind";
import type { BattleEvent } from "../../types/battle-event";
import type { Effect } from "../../types/effect";
import type { EffectContext } from "../effect-handler-registry";
import { inflictRecoil } from "../inflict-recoil";

/**
 * Rebondifeu (flame-burst): the hit throws embers on the target's teammates, whatever took it (the
 * Clone included). Not an attack of its own: only Garde Magik keeps them off.
 */
export function handleSplashDamage(context: EffectContext): BattleEvent[] {
  const effect = context.effect as Extract<Effect, { kind: typeof EffectKind.SplashDamage }>;
  if (context.shared.lastDamageDealt <= 0) {
    return [];
  }
  return context.targets.flatMap((target) =>
    context
      .pokemonInRadius(target.position, effect.radius)
      .filter(
        (mon) =>
          mon.id !== target.id &&
          mon.playerId === target.playerId &&
          context.abilityRegistry?.getForPokemon(mon)?.blocksIndirectDamage !== true,
      )
      .flatMap((mon) =>
        inflictRecoil(
          mon,
          trainerDamage(mon, Math.max(1, Math.floor(mon.maxHp * effect.fraction))),
        ),
      ),
  );
}
