import { TargetingKind } from "../enums/targeting-kind";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { manhattanDistance } from "../utils/manhattan-distance";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { resolveDefensiveAbility } from "./ability-suppression";

const DASH_GUARD_RADIUS = 2;

/**
 * Corps Coloré, Prestance Royale, Armure Caudale: who keeps this foe's dash away from `target`, the
 * target itself or a teammate within 2 tiles. A dash is the grid's priority move, as on Champ
 * Psychique; here the attacker is not hurt, it just hits nothing.
 */
export function dashGuardOf(
  state: BattleState,
  registry: AbilityHandlerRegistry | undefined,
  attacker: PokemonInstance,
  target: PokemonInstance,
  move: MoveDefinition,
): PokemonInstance | undefined {
  if (move.targeting.kind !== TargetingKind.Dash || attacker.playerId === target.playerId) {
    return undefined;
  }
  const others = [...state.pokemon.values()].filter((mon) => mon.id !== target.id);
  return [target, ...others].find(
    (mon) =>
      mon.playerId === target.playerId &&
      mon.currentHp > 0 &&
      manhattanDistance(mon.position, target.position) <= DASH_GUARD_RADIUS &&
      resolveDefensiveAbility(registry, mon, attacker, move)?.guardsSideFromDashes === true,
  );
}
