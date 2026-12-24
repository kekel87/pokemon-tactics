import { EffectKind } from "../enums/effect-kind";
import type { Effect } from "../types/effect";

/**
 * True for a cost in max HP (Métalaser, Caboche-Kaboum): owed even on a miss, and Tête de Roc does not
 * spare it. Herblast also takes a share of max HP, but as a recoil: only once it has struck.
 */
export function isPaidRecoil(effect: Effect): boolean {
  return effect.kind === EffectKind.Recoil && effect.ofMaxHp === true && effect.onlyOnHit !== true;
}

/** Bélier, Damoclès: a share of the damage dealt. */
export function isDamageRecoil(
  effect: Effect,
): effect is Extract<Effect, { kind: typeof EffectKind.Recoil }> {
  return effect.kind === EffectKind.Recoil && effect.ofMaxHp !== true;
}
