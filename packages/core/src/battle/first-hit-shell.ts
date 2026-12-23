import { Category } from "../enums/category";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { resolveDefensiveAbility } from "./ability-suppression";

/** Fantômasque: what the broken disguise costs its holder, at most. */
const DISGUISE_LOSS_FRACTION = 1 / 8;

export interface FirstHitShell {
  readonly abilityId: "disguise" | "ice-face";
  /** What is left of the hit. */
  readonly damage: number;
}

/**
 * The hit a one-time shell takes for its holder, read by the real hit and by the forecast. Tête de
 * Gel (ice-face): the first physical hit deals nothing. Fantômasque (disguise): the first damaging
 * hit costs 1/8 of max HP (Gen 8+ rule). Brise Moule goes through both.
 */
export function firstHitShell(
  abilityRegistry: AbilityHandlerRegistry | undefined,
  target: PokemonInstance,
  attacker: PokemonInstance,
  move: MoveDefinition,
  damage: number,
): FirstHitShell | null {
  if (damage <= 0) {
    return null;
  }
  const abilityId = resolveDefensiveAbility(abilityRegistry, target, attacker, move)?.id;
  if (
    abilityId === "ice-face" &&
    target.iceFaceBroken !== true &&
    move.category === Category.Physical
  ) {
    return { abilityId, damage: 0 };
  }
  if (abilityId === "disguise" && target.disguiseBroken !== true) {
    const loss = Math.max(1, Math.floor(target.maxHp * DISGUISE_LOSS_FRACTION));
    return { abilityId, damage: Math.min(damage, loss) };
  }
  return null;
}
