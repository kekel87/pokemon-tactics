import type { BattleState } from "../types/battle-state";

/** Turns without progress, per Pokemon still standing, before the battle is said to go nowhere. */
export const TOLERATED_TURNS_PER_POKEMON = 6;

/**
 * Tells when a battle goes nowhere: two sides that restore more than they lose, or that a wall of fallen
 * Pokemon keeps apart. The AI then gives up healing and walks to the foe, the long way round if need be.
 * The repetition guard is blind to the first, as damage rolls and steps make every position new, and
 * only swaps one play for another in the second.
 *
 * Progress is a Pokemon falling lower than ever before. Healing cannot undo it, so it runs out. A trainer
 * of Aventure is no Pokemon: they always come back, and hitting them forever would pass for progress.
 *
 * Reads the battle state only: online, each peer replays the AI and must reach the same answer.
 */
export interface HealingGuard {
  /** Records the current position and says whether the battle goes nowhere. */
  observe(state: BattleState): boolean;
}

/** One guard per side and per battle. */
export function createHealingGuard(): HealingGuard {
  const lowestHp = new Map<string, number>();
  let lastProgressAt = 0;

  return {
    observe(state: BattleState): boolean {
      const now = state.actionCounter ?? 0;
      let standing = 0;
      for (const mon of state.pokemon.values()) {
        if (mon.currentHp > 0) {
          standing += 1;
        }
        if (mon.isTrainer === true) {
          continue;
        }
        const lowest = lowestHp.get(mon.id);
        const isRevived = lowest === 0 && mon.currentHp > 0;
        if (lowest === undefined || isRevived || mon.currentHp < lowest) {
          lowestHp.set(mon.id, mon.currentHp);
          lastProgressAt = now;
        }
      }
      return now - lastProgressAt > standing * TOLERATED_TURNS_PER_POKEMON;
    },
  };
}
