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
  | { kind: typeof ActionKind.MegaEvolve; pokemonId: string };

export interface ActionResult {
  success: boolean;
  events: BattleEvent[];
  error?: ActionError;
}
