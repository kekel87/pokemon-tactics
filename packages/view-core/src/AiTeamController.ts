import {
  type Action,
  ActionKind,
  type AiProfile,
  type BattleEngine,
  type BattleEvent,
  createPrng,
  isSamePlay,
  type MoveDefinition,
  type PlayerId,
  pickScoredAction,
} from "@pokemon-tactic/core";
import { AiTeamMemory } from "./AiTeamMemory";

const MAX_ACTIONS_PER_TURN = 10;
const SEED_STRIDE = 0x9e3779b1;

export class AiTeamController {
  private readonly engine: BattleEngine;
  private readonly playerId: PlayerId;
  private readonly profile: AiProfile;
  private readonly seed: number;
  private readonly moveRegistry: Map<string, MoveDefinition>;
  private readonly memory: AiTeamMemory;

  constructor(
    engine: BattleEngine,
    playerId: PlayerId,
    profile: AiProfile,
    seed: number,
    moveRegistry: Map<string, MoveDefinition>,
    /** The memory of a battle taken up again; a new battle starts with an empty one. */
    memory: AiTeamMemory = new AiTeamMemory(playerId),
  ) {
    this.engine = engine;
    this.playerId = playerId;
    this.profile = profile;
    this.seed = seed;
    this.moveRegistry = moveRegistry;
    this.memory = memory;
  }

  isAiTurn(): boolean {
    const state = this.engine.getGameState(this.playerId);
    const activePokemonId = state.activePokemonId;
    if (!activePokemonId) {
      return false;
    }
    const pokemon = state.pokemon.get(activePokemonId);
    return pokemon?.playerId === this.playerId;
  }

  /**
   * Shows the AI the current position. To call after every accepted action, whoever played it: online,
   * a turn of this side may come from a peer, and the AI must remember it as if it had played it.
   */
  observe(): void {
    this.memory.observe(this.engine.getGameState(this.playerId), this.engine.actionLogLength);
  }

  /**
   * The draws of one choice depend on the seed and on how far the battle is, never on the draws made
   * before: a controller rebuilt mid-battle chooses what the one it replaces would have chosen.
   */
  private randomForChoice(): () => number {
    return createPrng(this.seed ^ Math.imul(this.engine.actionLogLength + 1, SEED_STRIDE));
  }

  playTurn(): BattleEvent[] {
    const allEvents: BattleEvent[] = [];

    if (!this.isAiTurn()) {
      return allEvents;
    }

    let actionsPlayed = 0;
    // The engine may refuse a play it listed (a confused Mimique aimed astray): it would be the best
    // one again, forever.
    const refused: Action[] = [];

    while (actionsPlayed < MAX_ACTIONS_PER_TURN) {
      const isLastPlay = actionsPlayed === MAX_ACTIONS_PER_TURN - 1;
      const legalActions = this.engine
        .getLegalActions(this.playerId)
        .filter(
          (action) =>
            !refused.some((other) => isSamePlay(action, other)) &&
            (!isLastPlay || action.kind === ActionKind.EndTurn),
        );
      if (legalActions.length === 0) {
        break;
      }

      this.observe();
      const action = pickScoredAction(
        legalActions,
        this.engine.getGameState(this.playerId),
        this.moveRegistry,
        this.engine,
        this.profile,
        this.randomForChoice(),
        this.memory.repetition,
        this.memory.isStalled,
      );

      const result = this.engine.submitAction(this.playerId, action);
      actionsPlayed++;

      if (result.success) {
        allEvents.push(...result.events);
      } else {
        refused.push(action);
      }

      if (action.kind === ActionKind.EndTurn) {
        break;
      }
    }

    return allEvents;
  }
}
