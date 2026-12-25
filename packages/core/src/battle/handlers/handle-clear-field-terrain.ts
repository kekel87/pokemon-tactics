import { BattleEventType } from "../../enums/battle-event-type";
import type { BattleEvent } from "../../types/battle-event";
import type { EffectContext } from "../effect-handler-registry";
import { removeFieldTerrainsAt } from "../field-terrain-system";

/** Cryo-Pirouette, Métalliroue: the field terrains under what they hit are gone, Clone or not. */
export function handleClearFieldTerrain({ state, targets, shared }: EffectContext): BattleEvent[] {
  return targets.flatMap(({ id, position }) =>
    removeFieldTerrainsAt(state, shared.tilesAtImpact?.get(id) ?? position).map(
      ({ casterId, kind }) => ({ type: BattleEventType.FieldTerrainExpired, casterId, kind }),
    ),
  );
}
