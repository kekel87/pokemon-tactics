import { EffectKind } from "../enums/effect-kind";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";

const OFFENSIVE_EFFECT_KINDS: ReadonlySet<EffectKind> = new Set([
  EffectKind.Damage,
  EffectKind.Drain,
  EffectKind.Present,
]);

export function isOffensiveMove(move: MoveDefinition): boolean {
  return move.effects.some((effect) => OFFENSIVE_EFFECT_KINDS.has(effect.kind));
}

const SET_LOSS_EFFECT_KINDS: ReadonlySet<EffectKind> = new Set([
  EffectKind.HalveTargetHp,
  EffectKind.Endeavor,
  EffectKind.FinalGambit,
]);

/** Takes a set loss, whatever the types and stats: Croc Fatal, Effort, Tout ou Rien. */
export function takesSetLoss(move: MoveDefinition): boolean {
  return move.effects.some((effect) => SET_LOSS_EFFECT_KINDS.has(effect.kind));
}

/** A blow, that an immunity to its type stops: an attack, or one that takes a set loss. */
export function isStoppedByTypeImmunity(move: MoveDefinition): boolean {
  return isOffensiveMove(move) || takesSetLoss(move);
}

export function computePressureBonus(
  attackerId: string,
  move: MoveDefinition,
  targetIds: readonly string[],
  state: BattleState,
  abilityRegistry: AbilityHandlerRegistry | null,
): number {
  if (!abilityRegistry) {
    return 0;
  }
  if (!isOffensiveMove(move)) {
    return 0;
  }
  let bonus = 0;
  for (const targetId of targetIds) {
    if (targetId === attackerId) {
      continue;
    }
    const target = state.pokemon.get(targetId);
    if (!target) {
      continue;
    }
    const ability = abilityRegistry.getForPokemon(target);
    if (ability?.targetedCtBonus) {
      bonus += ability.targetedCtBonus;
    }
  }
  return bonus;
}
