import { BattleEventType } from "../../../enums/battle-event-type";
import { MoveFailedReason } from "../../../enums/move-failed-reason";
import type { PokemonType } from "../../../enums/pokemon-type";
import { Grid } from "../../../grid/Grid";
import type { BattleEvent } from "../../../types/battle-event";
import type { PokemonInstance } from "../../../types/pokemon-instance";
import type { Position } from "../../../types/position";
import { canStandAt } from "../../can-stand-at";
import type { EffectContext } from "../../effect-handler-registry";

/**
 * Interversion (ally-switch, plan 155): the caster swaps grid positions with a target ally. The
 * grid-native reinterpretation of the canon doubles repositioning tool — the most natural of Batch E.
 *
 * The handler mutates the grid occupancy and both `position`s, then emits `AlliesSwapped`. The
 * `BattleEngine` scans for that event post-effect and re-triggers the tile's terrain on each mon
 * (lava / deep water / hazards), so swapping a grounded mon onto lethal terrain has consequences —
 * mirror of the Anti-Air / ability-manip grounding tick. Orientations are kept. Fails if either
 * would be left on foot in a tree or on a wall, where it never comes down. No-op if there is no
 * living ally target other than the caster.
 */
export function handleSwapAllyPositions(context: EffectContext): BattleEvent[] {
  const caster = context.attacker;
  const ally = context.targets.find(
    (mon) => mon.id !== caster.id && mon.currentHp > 0 && mon.playerId === caster.playerId,
  );
  if (!ally) {
    return [];
  }

  const grid = new Grid(
    context.state.grid[0]?.length ?? 0,
    context.state.grid.length,
    context.state.grid,
  );

  const casterFrom: Position = { ...caster.position };
  const allyFrom: Position = { ...ally.position };

  const canStand = (mon: PokemonInstance, types: PokemonType[], position: Position): boolean => {
    const tile = grid.getTile(position);
    return tile !== null && canStandAt(context.state, mon, types, tile);
  };
  if (
    !canStand(caster, context.attackerTypes, allyFrom) ||
    !canStand(ally, context.targetTypesMap.get(ally.id) ?? [], casterFrom)
  ) {
    return [
      {
        type: BattleEventType.MoveFailed,
        attackerId: caster.id,
        moveId: context.move.id,
        reason: MoveFailedReason.NoFooting,
      },
    ];
  }

  grid.setOccupant(casterFrom, ally.id);
  grid.setOccupant(allyFrom, caster.id);
  caster.position = { ...allyFrom };
  ally.position = { ...casterFrom };

  return [
    {
      type: BattleEventType.AlliesSwapped,
      casterId: caster.id,
      allyId: ally.id,
      casterPosition: { ...caster.position },
      allyPosition: { ...ally.position },
    },
  ];
}
