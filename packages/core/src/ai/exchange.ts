import type { BattleEngine } from "../battle/BattleEngine";
import { effectiveMoveIds } from "../battle/effective-move-ids";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { isImmuneToMoveType } from "./threat-detection";

/** Best likely blow of one mon on another, wherever they stand. Moves that cost the user its life don't count. */
function bestBlow(
  attacker: PokemonInstance,
  defender: PokemonInstance,
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
): number {
  let best = 0;
  for (const moveId of effectiveMoveIds(attacker)) {
    const move = moveRegistry.get(moveId);
    if (
      move === undefined ||
      move.selfKo === true ||
      move.isExplosion === true ||
      isImmuneToMoveType(defender, move, engine)
    ) {
      continue;
    }
    best = Math.max(best, engine.estimateDamage(attacker.id, moveId, defender.id)?.likely ?? 0);
  }
  return Math.min(best, defender.currentHp);
}

export interface Exchange {
  /** Share of its HP the foe loses to one blow, minus what its answer takes from the caster. */
  balance: number;
  /** The foe's answer knocks the caster out. */
  isFatal: boolean;
}

/** One blow each way between two mons, read as the two instances given and not as the board has them. */
export function exchangeBetween(
  caster: PokemonInstance,
  foe: PokemonInstance,
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
): Exchange {
  return engine.withMonsAs([caster, foe], () => {
    const dealt = bestBlow(caster, foe, moveRegistry, engine);
    const taken = bestBlow(foe, caster, moveRegistry, engine);
    return {
      balance: dealt / foe.maxHp - taken / caster.maxHp,
      isFatal: taken >= caster.currentHp,
    };
  });
}
