import type { EffectKind } from "../../enums/effect-kind";
import type { BattleEvent } from "../../types/battle-event";
import type { Effect } from "../../types/effect";
import type { EffectContext } from "../effect-handler-registry";
import { inflictRecoil } from "../inflict-recoil";

export function handleRecoil(context: EffectContext): BattleEvent[] {
  const effect = context.effect as Extract<Effect, { kind: typeof EffectKind.Recoil }>;
  const pokemon = context.attacker;

  const ability = context.abilityRegistry?.getForPokemon(pokemon);
  if (ability?.blocksIndirectDamage || ability?.blocksRecoil) {
    return [];
  }

  // A miss or an immune target gives nothing to recoil from; Métalaser costs its HP all the same.
  const isPaidAnyway = effect.ofMaxHp === true && effect.onlyOnHit !== true;
  if (!isPaidAnyway && context.shared.lastDamageDealt <= 0) {
    return [];
  }

  // Métalaser (steel-beam): recoil is a fraction of the user's MAX HP, independent of damage dealt.
  const base = effect.ofMaxHp === true ? pokemon.maxHp : context.shared.lastDamageDealt;
  const damage = Math.max(1, Math.floor(base * effect.fraction));
  return inflictRecoil(pokemon, damage);
}
