import type { BattleState } from "../types/battle-state";

/** Turns without progress, per Pokemon still standing, before healing stops being worth a turn. */
export const TOLERATED_TURNS_PER_POKEMON = 6;

/**
 * Tells when healing only postpones the end: two sides that restore more than they lose would never
 * finish. The repetition guard is blind to it, as damage rolls and steps make every position new.
 *
 * Progress is a Pokemon falling lower than ever before. Healing cannot undo it, so it runs out.
 *
 * Reads the battle state only: online, each peer replays the AI and must reach the same answer.
 */
export interface HealingGuard {
  /** Records the current position and says whether healing has become pointless. */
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
        const lowest = lowestHp.get(mon.id);
        const isRevived = lowest === 0 && mon.currentHp > 0;
        if (lowest === undefined || isRevived || mon.currentHp < lowest) {
          lowestHp.set(mon.id, mon.currentHp);
          lastProgressAt = now;
        }
        if (mon.currentHp > 0) {
          standing += 1;
        }
      }
      return now - lastProgressAt > standing * TOLERATED_TURNS_PER_POKEMON;
    },
  };
}
