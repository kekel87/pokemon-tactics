import { EffectKind } from "../enums/effect-kind";
import type { MoveDefinition } from "../types/move-definition";

/** True if a move that connects always strikes at least twice (Double Pied, Baston). */
export function surelyHitsTwice(move: MoveDefinition): boolean {
  const damage = move.effects.find((effect) => effect.kind === EffectKind.Damage);
  if (damage?.teamBeatUp === true) {
    return true;
  }
  const hits = damage?.hits ?? 1;
  return (typeof hits === "number" ? hits : hits.min) > 1 && move.perHitAccuracy !== true;
}
