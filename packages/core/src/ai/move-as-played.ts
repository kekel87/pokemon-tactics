import type { BattleEngine } from "../battle/BattleEngine";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";

/** Force Nature is another attack altogether, picked by the ground its user stands on. */
export function moveAsPlayed(
  user: PokemonInstance,
  moveId: string,
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
): MoveDefinition | undefined {
  const move = moveRegistry.get(moveId);
  return move?.naturePowerMorph === true
    ? moveRegistry.get(engine.naturePowerMoveIdOf(user))
    : move;
}
