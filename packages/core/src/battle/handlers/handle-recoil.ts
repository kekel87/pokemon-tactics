import type { EffectKind } from "../../enums/effect-kind";
import type { BattleEvent } from "../../types/battle-event";
import type { Effect } from "../../types/effect";
import type { EffectContext } from "../effect-handler-registry";
import { inflictRecoil } from "../inflict-recoil";
import { isPaidRecoil } from "../paid-recoil";

export function handleRecoil(context: EffectContext): BattleEvent[] {
  const effect = context.effect as Extract<Effect, { kind: typeof EffectKind.Recoil }>;
  const pokemon = context.attacker;

  const ability = context.abilityRegistry?.getForPokemon(pokemon);
  const isPaid = isPaidRecoil(effect);
  if (ability?.blocksIndirectDamage || (ability?.blocksRecoil && !isPaid)) {
    return [];
  }

  // A miss or an immune target gives nothing to recoil from; a paid cost falls all the same.
  if (!isPaid && context.shared.lastDamageDealt <= 0) {
    return [];
  }

  const damage = effect.ofMaxHp
    ? Math.round(pokemon.maxHp * effect.fraction)
    : Math.floor(context.shared.lastDamageDealt * effect.fraction);
  return inflictRecoil(pokemon, Math.max(1, damage));
}
