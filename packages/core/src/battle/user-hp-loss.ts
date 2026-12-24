import { EffectKind } from "../enums/effect-kind";
import type { HpLoss } from "../types/hp-loss";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { isPaidRecoil } from "./paid-recoil";
import { computeSubstituteHp, hasSubstitute } from "./substitute-system";

export interface UserHpLossContext {
  readonly user: PokemonInstance;
  readonly move: MoveDefinition;
  readonly isGhost: boolean;
  /** HP the move takes from all its targets together. */
  readonly dealt: HpLoss;
  /** False when every target is immune: Tout ou Rien then spares its user. */
  readonly connects: boolean;
  /** False when the user's ability spares it that recoil. */
  readonly suffersRecoil: (isPaid: boolean) => boolean;
}

/**
 * What a move costs its own user in HP: price, recoil or sacrifice. Null when it costs nothing, or
 * when the user can't afford it: the move then fails for free.
 */
export function userHpLoss(context: UserHpLossContext): HpLoss | null {
  const { user, move, isGhost, dealt, connects, suffersRecoil } = context;
  const exactly = (amount: number): HpLoss => ({
    min: Math.min(amount, user.currentHp),
    max: Math.min(amount, user.currentHp),
  });
  const ifAffordable = (cost: number): HpLoss | null =>
    user.currentHp > cost ? exactly(cost) : null;

  if (
    move.selfKo === true ||
    move.isExplosion === true ||
    (move.selfKoOnConnect === true && connects)
  ) {
    return exactly(user.currentHp);
  }
  for (const effect of move.effects) {
    switch (effect.kind) {
      case EffectKind.BellyDrum:
        return ifAffordable(Math.max(1, Math.floor(user.maxHp * effect.hpCostFraction)));
      case EffectKind.Curse:
        return isGhost ? ifAffordable(Math.floor(user.maxHp * effect.hpCostFraction)) : null;
      case EffectKind.PostSubstitute:
        return hasSubstitute(user) ? null : ifAffordable(computeSubstituteHp(user.maxHp));
      case EffectKind.GiveSubstitute:
        return ifAffordable(Math.ceil(user.maxHp / 2));
      case EffectKind.Recoil: {
        const isPaid = isPaidRecoil(effect);
        if (!suffersRecoil(isPaid) || (!isPaid && dealt.max <= 0)) {
          return null;
        }
        if (effect.ofMaxHp === true) {
          return exactly(Math.max(1, Math.round(user.maxHp * effect.fraction)));
        }
        const share = (damage: number) =>
          Math.min(user.currentHp, Math.max(1, Math.floor(damage * effect.fraction)));
        return { min: share(dealt.min), max: share(dealt.max) };
      }
    }
  }
  return null;
}
