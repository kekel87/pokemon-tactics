import { EffectKind } from "../enums/effect-kind";
import type { MoveDefinition } from "../types/move-definition";

/** True if a move goes for two hits or more, each of which may still miss (Double Pied, Triple Axel). */
export function strikesRepeatedly(move: MoveDefinition): boolean {
  const damage = move.effects.find((effect) => effect.kind === EffectKind.Damage);
  if (damage?.teamBeatUp === true) {
    return true;
  }
  const hits = damage?.escalatingHitPower?.length ?? damage?.hits ?? 1;
  return (typeof hits === "number" ? hits : hits.min) > 1;
}

/** True if a move that connects always strikes at least twice (Double Pied, Baston). */
export function surelyHitsTwice(move: MoveDefinition): boolean {
  return strikesRepeatedly(move) && move.perHitAccuracy !== true;
}
