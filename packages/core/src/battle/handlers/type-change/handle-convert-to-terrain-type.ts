import { PokemonType } from "../../../enums/pokemon-type";
import { Grid } from "../../../grid/Grid";
import type { BattleEvent } from "../../../types/battle-event";
import { TypeChangeReason } from "../../../types/battle-event";
import type { EffectContext } from "../../effect-handler-registry";
import { moveFailed } from "../../move-failed";
import { resolveNaturePowerMoveId } from "../../nature-power-system";
import { applyTypeOverride } from "./apply-type-override";

/** Camouflage: the ground gives the type of the move Force Nature would become there. */
export function handleConvertToTerrainType(context: EffectContext): BattleEvent[] {
  const { attacker, attackerTypes, state } = context;
  const grid = new Grid(state.grid[0]?.length ?? 0, state.grid.length, state.grid);
  const groundMoveId = resolveNaturePowerMoveId(state, grid, attacker);
  const type = context.moveTypeOf(groundMoveId) ?? PokemonType.Normal;
  if (attackerTypes.length === 1 && attackerTypes[0] === type) {
    return moveFailed(attacker.id, context.move);
  }
  return applyTypeOverride(attacker, [type], TypeChangeReason.Camouflage);
}
