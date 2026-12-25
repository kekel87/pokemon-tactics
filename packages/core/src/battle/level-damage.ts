import type { MoveDefinition } from "../types/move-definition";

/** Frappe Atlas, Ombre Nocturne as a mon of that level strikes with them. */
export function withLevelDamage(move: MoveDefinition, level: number): MoveDefinition {
  return move.damageFromLevel === true ? { ...move, fixedDamage: level } : move;
}
