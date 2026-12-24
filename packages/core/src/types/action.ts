import type { ActionError } from "../enums/action-error";
import type { ActionKind } from "../enums/action-kind";
import type { Direction } from "../enums/direction";
import type { BattleEvent } from "./battle-event";
import type { Position } from "./position";

export type Action =
  | { kind: typeof ActionKind.Move; pokemonId: string; path: Position[] }
  | {
      kind: typeof ActionKind.UseMove;
      pokemonId: string;
      moveId: string;
      targetPosition: Position;
      retreatPosition?: Position;
      /** Mimique: whose last move it plays. The target tile alone no longer tells, once re-aimed. */
      copiedMonId?: string;
    }
  | { kind: typeof ActionKind.EndTurn; pokemonId: string; direction: Direction }
  | { kind: typeof ActionKind.UndoMove; pokemonId: string }
  | { kind: typeof ActionKind.MegaEvolve; pokemonId: string }
  | {
      kind: typeof ActionKind.UseItem;
      pokemonId: string;
      itemId: string;
      /** La case visée : l'objet agit sur son Pokémon s'il lui sert, sinon il est perdu. */
      targetPosition: Position;
    }
  | {
      kind: typeof ActionKind.ThrowBall;
      pokemonId: string;
      itemId: string;
      /** La case visée : un sauvage s'y capture, une case vide gâche la ball. */
      targetPosition: Position;
    };

export interface ActionResult {
  success: boolean;
  events: BattleEvent[];
  error?: ActionError;
}
