import { Category } from "../enums/category";
import { DynamicPowerKind } from "../enums/dynamic-power-kind";
import { EffectKind } from "../enums/effect-kind";
import type { MoveDefinition } from "../types/move-definition";

/** A move the games leave to a single strike, though nothing in what it does here says so. */
const STRIKES_ONCE: ReadonlySet<string> = new Set(["dynamax-cannon"]);

function strikesOnlyOnce(move: MoveDefinition): boolean {
  return (
    move.category === Category.Status ||
    move.twoTurnCharge === true ||
    move.isOhko === true ||
    move.isExplosion === true ||
    move.selfKo === true ||
    move.dynamicPower?.kind === DynamicPowerKind.RolloutStreak ||
    move.dynamicPower?.kind === DynamicPowerKind.HeldItemFling ||
    STRIKES_ONCE.has(move.id)
  );
}

/**
 * Amour Filial (parental-bond): a move that strikes once strikes again, for `share` of the damage.
 * Its added effects only play once, as for any move of several hits here.
 * The second blow only comes when the move aims at a single target: `withStrikesAt` checks that.
 */
export function withSecondStrike(move: MoveDefinition, share: number | undefined): MoveDefinition {
  if (share === undefined || strikesOnlyOnce(move)) {
    return move;
  }
  return {
    ...move,
    effects: move.effects.map((effect) => {
      // Croc Fatal: each blow takes half of what is left, whatever the share.
      if (effect.kind === EffectKind.HalveTargetHp) {
        return { ...effect, hits: 2 };
      }
      return effect.kind === EffectKind.Damage &&
        effect.hits === undefined &&
        effect.escalatingHitPower === undefined &&
        effect.teamBeatUp !== true
        ? { ...effect, hits: 2, laterHitShare: share }
        : effect;
    }),
  };
}

export function hasSecondStrike(move: MoveDefinition): boolean {
  return move.effects.some(
    (effect) => effect.kind === EffectKind.Damage && effect.laterHitShare !== undefined,
  );
}

/** The same move, once it aims at several targets: one blow each. */
export function withoutSecondStrike(move: MoveDefinition): MoveDefinition {
  return {
    ...move,
    effects: move.effects.map((effect) =>
      effect.kind === EffectKind.Damage && effect.laterHitShare !== undefined
        ? { ...effect, hits: undefined, laterHitShare: undefined }
        : effect,
    ),
  };
}
