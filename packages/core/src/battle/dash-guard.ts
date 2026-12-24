import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { manhattanDistance } from "../utils/manhattan-distance";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { resolveDefensiveAbility } from "./ability-suppression";
import { abilityCtMultiplier } from "./ct-multiplier";

const PRIORITY_GUARD_RADIUS = 2;

/**
 * True if the move would strike first in the games: its own priority, or the one a talent gives it
 * (Farceur, Ailes Bourrasque, Prioguérison), which the grid turns into a cheaper turn.
 */
function hasPriority(
  registry: AbilityHandlerRegistry | undefined,
  attacker: PokemonInstance,
  move: MoveDefinition,
): boolean {
  return (move.priority ?? 0) > 0 || abilityCtMultiplier(registry, attacker, move) < 1;
}

/**
 * Corps Coloré, Prestance Royale, Armure Caudale: who keeps this foe's priority move away from `target`,
 * the target itself or a teammate within 2 tiles. The attacker is not hurt, it just hits nothing.
 */
export function priorityGuardOf(
  state: BattleState,
  registry: AbilityHandlerRegistry | undefined,
  attacker: PokemonInstance,
  target: PokemonInstance,
  move: MoveDefinition,
): PokemonInstance | undefined {
  if (
    attacker.playerId === target.playerId ||
    move.aimsAtNoFoe === true ||
    !hasPriority(registry, attacker, move)
  ) {
    return undefined;
  }
  const others = [...state.pokemon.values()].filter((mon) => mon.id !== target.id);
  return [target, ...others].find(
    (mon) =>
      mon.playerId === target.playerId &&
      mon.currentHp > 0 &&
      manhattanDistance(mon.position, target.position) <= PRIORITY_GUARD_RADIUS &&
      resolveDefensiveAbility(registry, mon, attacker, move)?.guardsSideFromPriority === true,
  );
}
