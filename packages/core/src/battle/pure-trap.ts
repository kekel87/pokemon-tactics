import { EffectKind } from "../enums/effect-kind";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import type { MoveDefinition } from "../types/move-definition";
import type { VolatileStatus } from "../types/volatile-status";

/** Regard Noir, Myria-Vagues, Verrou Enchanté: they hold their target back without hurting it each turn. */
function isPureTrap(move: MoveDefinition): boolean {
  return move.effects.some(
    (effect) =>
      effect.kind === EffectKind.Status &&
      "status" in effect &&
      effect.status === StatusType.Trapped &&
      effect.damagePerTurn === undefined,
  );
}

/** Étreinte, Siphon, Danse Flammes: the grip that wounds its target each turn. */
export function isDamagingTrap(status: VolatileStatus): boolean {
  return status.type === StatusType.Trapped && status.damagePerTurn !== undefined;
}

/** Nothing holds a Ghost back; it still suffers from Étreinte and the like. */
export function slipsThroughTrap(types: readonly PokemonType[], move: MoveDefinition): boolean {
  return types.includes(PokemonType.Ghost) && isPureTrap(move);
}
