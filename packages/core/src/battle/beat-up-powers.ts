import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { isMajorStatus } from "./stat-modifier";

/**
 * Beat Up (B3): one hit per healthy team member, power = 5 + floor(ally base Attack / 10).
 * The user always participates; other allies are skipped if fainted or holding a major status
 * (parity with Showdown's `pokemon.side.pokemon.filter(...)`).
 */
export function beatUpPowers(state: BattleState, attacker: PokemonInstance): number[] {
  const powers: number[] = [];
  for (const mon of state.pokemon.values()) {
    if (mon.playerId !== attacker.playerId || mon.isTrainer === true) {
      continue;
    }
    const isSelf = mon.id === attacker.id;
    if (!isSelf) {
      if (mon.currentHp <= 0) {
        continue;
      }
      if (mon.statusEffects.some((status) => isMajorStatus(status.type))) {
        continue;
      }
    }
    powers.push(5 + Math.floor(mon.baseStats.attack / 10));
  }
  return powers;
}
