import { BattleEventType } from "../../enums/battle-event-type";
import type { BattleEvent } from "../../types/battle-event";
import type { PokemonInstance } from "../../types/pokemon-instance";
import { manhattanDistance } from "../../utils/manhattan-distance";
import { isTeamDefense, WIDE_GUARD_ALLY_RADIUS } from "../defense-check";
import type { EffectContext } from "../effect-handler-registry";
import { shieldOf } from "../shields";

/**
 * TrouDimensionnel (hyperspace-hole): brings the shield of the target down before striking, and the
 * team defense its allies cover it with (Garde Large, Vigilance, Prévention).
 */
export function handleBreakProtection(context: EffectContext): BattleEvent[] {
  return context.targets.flatMap((target) =>
    context
      .pokemonInRadius(target.position, WIDE_GUARD_ALLY_RADIUS)
      .filter((mon) => mon.playerId === target.playerId && isBroken(mon, target))
      .flatMap((mon): BattleEvent[] => {
        const defenseKind = mon.activeDefense?.kind;
        if (defenseKind === undefined) {
          return [];
        }
        mon.activeDefense = null;
        return [
          {
            type: BattleEventType.ShieldBroken,
            attackerId: context.attacker.id,
            targetId: mon.id,
            defenseKind,
          },
        ];
      }),
  );
}

function isBroken(mon: PokemonInstance, target: PokemonInstance): boolean {
  const kind = mon.activeDefense?.kind;
  return (
    kind !== undefined &&
    (isTeamDefense(kind) || (mon.id === target.id && shieldOf(kind) !== undefined)) &&
    manhattanDistance(mon.position, target.position) <= WIDE_GUARD_ALLY_RADIUS
  );
}
