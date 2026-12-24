export const ActionKind = {
  Move: "move",
  UseMove: "use_move",
  EndTurn: "end_turn",
  UndoMove: "undo_move",
  /** Free, once per team and per battle: it costs neither the action nor the step of the turn. */
  MegaEvolve: "mega_evolve",
} as const;

export type ActionKind = (typeof ActionKind)[keyof typeof ActionKind];
