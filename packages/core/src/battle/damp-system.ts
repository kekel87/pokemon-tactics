import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { ignoresBreakableAbilities } from "./ability-suppression";
import { effectiveAbilityId } from "./effective-ability";

/** Brise Moule goes off beside Moiteur all the same (Showdown: breakable). */
export function isStifling(
  holder: PokemonInstance,
  attacker: PokemonInstance,
  move: MoveDefinition,
): boolean {
  return (
    effectiveAbilityId(holder) === "damp" && !ignoresBreakableAbilities(attacker, holder, move)
  );
}

/**
 * Moiteur (damp): relational, not field-wide. An explosion move (Destruction) fizzles entirely when
 * a living Moiteur holder is among its targets. Returns that holder (first by id order, so the
 * emitted AbilityActivated is deterministic when several targets carry Moiteur). Boom Final
 * (aftermath) is handled separately: its recoil is cancelled when the recoil recipient has Moiteur.
 */
export function findDampInTargets(
  attacker: PokemonInstance,
  targets: readonly PokemonInstance[],
  move: MoveDefinition,
): PokemonInstance | undefined {
  let blocker: PokemonInstance | undefined;
  for (const target of targets) {
    if (target.currentHp > 0 && isStifling(target, attacker, move)) {
      if (blocker === undefined || target.id < blocker.id) {
        blocker = target;
      }
    }
  }
  return blocker;
}
