import { EffectKind } from "../enums/effect-kind";
import { EffectTarget } from "../enums/effect-target";
import { StatusType } from "../enums/status-type";
import type { Effect } from "../types/effect";
import type { MoveDefinition } from "../types/move-definition";
import { isOffensiveMove } from "./pressure";

/** Secondary even though they never fail to take: Écran Poudre and Cape Obscure keep them off. */
const SURE_SECONDARY_STATUSES: ReadonlySet<StatusType> = new Set([
  StatusType.Flinch,
  StatusType.SyrupCovered,
  StatusType.Salted,
  StatusType.SoundBlocked,
]);

/**
 * A "secondary" effect is a chance-based ({@link Effect.chance} < 100) status or stat change
 * applied by a damaging move, to its targets or, for a stat (Griffe Acier, Orage Adamantin), to its
 * user, the trap it lays, and the cure of Aria de l'Écume. Guaranteed (100%) effects are *primary*, as
 * are any effect on a non-damaging move.
 *
 * This is the runtime notion the engine already uses for Écran Poudre (shield-dust) target
 * filtering, and the lever for Sans Limite (sheer-force) / Sérénité (serene-grace).
 *
 * Divergence from Showdown (assumed): Showdown also treats 100%-chance secondaries as secondaries,
 * here only the {@link SURE_SECONDARY_STATUSES}.
 */
export function isSecondaryEffect(effect: Effect, moveHasDamage: boolean): boolean {
  if (!moveHasDamage) {
    return false;
  }
  if (effect.kind === EffectKind.Status) {
    if ("target" in effect && effect.target === EffectTarget.Self) {
      return false;
    }
    return (
      effect.chance < 100 || ("status" in effect && SURE_SECONDARY_STATUSES.has(effect.status))
    );
  }
  // Hache de Pierre: Sans Limite trades the trap it lays too.
  if (effect.kind === EffectKind.PostEntryHazard) {
    return true;
  }
  if (effect.kind === EffectKind.StatChange) {
    return (effect.chance ?? 100) < 100;
  }
  return effect.kind === EffectKind.CureTargetStatus;
}

/** True if the move deals damage and carries at least one secondary effect. */
export function moveHasSecondaryEffect(move: MoveDefinition): boolean {
  const moveHasDamage = isOffensiveMove(move);
  return move.effects.some((effect) => isSecondaryEffect(effect, moveHasDamage));
}
