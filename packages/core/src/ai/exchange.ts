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
    const blow = engine.estimateDamage(attacker.id, moveId, defender.id)?.likely ?? 0;
    // Everything the reader may not know is already hidden from the defender.
    if (blow > best && !engine.isMoveWastedOn(attacker.id, moveId, defender.id, true)) {
      best = blow;
    }
  }
  return Math.min(best, defender.currentHp);
}

/** Abri, Vol and the like are over by the next turn: they say nothing of the blows to come. */
function withoutShelter(mon: PokemonInstance): PokemonInstance {
  const { semiInvulnerableState, ...rest } = mon;
  return { ...rest, activeDefense: null };
}

export interface Exchange {
  /** Share of its HP the foe loses to one blow, minus what its answer takes from the caster. */
  balance: number;
  /** The foe's answer knocks the caster out. */
  isFatal: boolean;
}

/**
 * One blow each way between two mons, read as the instances given and not as the board has them. The
 * same goes for `bystanders`, everyone else whose ability weighs on the fight.
 */
export function exchangeBetween(
  caster: PokemonInstance,
  foe: PokemonInstance,
  bystanders: readonly PokemonInstance[],
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
): Exchange {
  return engine.withMonsAs([...bystanders, caster, foe].map(withoutShelter), () => {
    const dealt = bestBlow(caster, foe, moveRegistry, engine);
    const taken = bestBlow(foe, caster, moveRegistry, engine);
    return {
      balance: dealt / foe.maxHp - taken / caster.maxHp,
      isFatal: taken >= caster.currentHp,
    };
  });
}
