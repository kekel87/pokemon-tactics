import {
  ActionKind,
  type BattleEngine,
  type BattleEvent,
  type Direction,
  type PlayerId,
} from "@pokemon-tactic/core";

export class DummyAiController {
  private readonly engine: BattleEngine;
  private readonly playerId: PlayerId;
  private readonly dummyPokemonId: string;
  private readonly assignedMoveId: string | null;
  private readonly direction: Direction;

  constructor(
    engine: BattleEngine,
    playerId: PlayerId,
    dummyPokemonId: string,
    assignedMoveId: string | null,
    direction: Direction,
  ) {
    this.engine = engine;
    this.playerId = playerId;
    this.dummyPokemonId = dummyPokemonId;
    this.assignedMoveId = assignedMoveId;
    this.direction = direction;
  }

  private isDummyTurn(): boolean {
    const state = this.engine.getGameState(this.playerId);
    return state.activePokemonId === this.dummyPokemonId;
  }

  playTurn(): BattleEvent[] {
    const allEvents: BattleEvent[] = [];

    if (!this.isDummyTurn()) {
      return allEvents;
    }

    if (this.assignedMoveId) {
      const legalActions = this.engine.getLegalActions(this.playerId);
      const moveAction = legalActions.find(
        (action) => action.kind === ActionKind.UseMove && action.moveId === this.assignedMoveId,
      );
      if (moveAction) {
        const result = this.engine.submitAction(this.playerId, moveAction);
        if (result.success) {
          allEvents.push(...result.events);
        }
      }
    }

    const postActions = this.engine.getLegalActions(this.playerId);
    const endTurnAction = postActions.find(
      (action) => action.kind === ActionKind.EndTurn && action.direction === this.direction,
    );

    if (endTurnAction) {
      const result = this.engine.submitAction(this.playerId, endTurnAction);
      if (result.success) {
        allEvents.push(...result.events);
      }
    }

    return allEvents;
  }
}
