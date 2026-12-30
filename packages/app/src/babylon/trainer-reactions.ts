import { type BattleEvent, BattleEventType, type BattleState } from "@pokemon-tactic/core";
import type { CombatPokemonHandle } from "@pokemon-tactic/render-ports";

/** Rest on the idle pose between two victory celebrations (`decision-1240`). */
const CELEBRATION_PAUSE_MS = 1500;

export interface TrainerReactions {
  /** Feed every reported battle event; trainers react to their own camp's. */
  observe(event: BattleEvent): void;
  /** Stop the victory loop: the scene is going away. */
  dispose(): void;
}

/** Trainers order an attack, flinch at a KO, then celebrate or fall to their knees (`decision-1240`). */
export function trainerReactions(
  state: BattleState,
  trainersByPlayer: ReadonlyMap<string, readonly CombatPokemonHandle[]>,
): TrainerReactions {
  const trainersOf = (pokemonId: string): readonly CombatPokemonHandle[] => {
    const playerId = state.pokemon.get(pokemonId)?.playerId;
    return (playerId === undefined ? undefined : trainersByPlayer.get(playerId)) ?? [];
  };

  const celebrationTimers = new Map<CombatPokemonHandle, ReturnType<typeof setTimeout>>();
  const celebrate = (handle: CombatPokemonHandle): void => {
    handle.playOnce("Celebrate");
    celebrationTimers.set(
      handle,
      setTimeout(
        () => celebrate(handle),
        handle.animationDurationMs("Celebrate") + CELEBRATION_PAUSE_MS,
      ),
    );
  };

  return {
    observe(event) {
      if (event.type === BattleEventType.MoveStarted) {
        for (const handle of trainersOf(event.attackerId)) {
          handle.playOnce("Command");
        }
      } else if (event.type === BattleEventType.PokemonKo) {
        for (const handle of trainersOf(event.pokemonId)) {
          handle.playOnce("Hurt");
        }
      } else if (event.type === BattleEventType.BattleEnded && event.winnerId !== null) {
        for (const [playerId, handles] of trainersByPlayer) {
          for (const handle of handles) {
            if (playerId === event.winnerId) {
              celebrate(handle);
            } else {
              handle.setKnockedOut(true);
            }
          }
        }
      }
    },
    dispose() {
      for (const timer of celebrationTimers.values()) {
        clearTimeout(timer);
      }
    },
  };
}
