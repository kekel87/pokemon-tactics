export const ActionKind = {
  Move: "move",
  UseMove: "use_move",
  EndTurn: "end_turn",
  UndoMove: "undo_move",
  /** Free, once per team and per battle: it costs neither the action nor the step of the turn. */
  MegaEvolve: "mega_evolve",
  /** Aventure (plan 255): a trainer uses a bag item on an ally. */
  UseItem: "use_item",
  /** Aventure (plan 255): a trainer throws a ball at a wild Pokémon. */
  ThrowBall: "throw_ball",
} as const;

export type ActionKind = (typeof ActionKind)[keyof typeof ActionKind];
