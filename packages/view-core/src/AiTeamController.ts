import {
  type Action,
  ActionKind,
  type AiProfile,
  type BattleEngine,
  type BattleEvent,
  createHealingGuard,
  createRepetitionGuard,
  type HealingGuard,
  isSamePlay,
  type MoveDefinition,
  type PlayerId,
  pickScoredAction,
  type RandomFn,
  type RepetitionGuard,
} from "@pokemon-tactic/core";

const MAX_ACTIONS_PER_TURN = 10;

export class AiTeamController {
  private readonly engine: BattleEngine;
  private readonly playerId: PlayerId;
  private readonly profile: AiProfile;
  private readonly random: RandomFn;
  private readonly moveRegistry: Map<string, MoveDefinition>;
  /**
   * Filet anti-boucle (plan 214). **Un par contrôleur, donc un par camp** : chaque IA compte les
   * positions qu'ELLE a déjà vues jouer. Un filet partagé entre camps se déclencherait deux fois
   * pour un seul aller-retour et dévierait des parties qui avançaient très bien.
   */
  private readonly repetitionGuard: RepetitionGuard = createRepetitionGuard();
  /** Per controller too: what this side saw, it saw on its own turns. */
  private readonly healingGuard: HealingGuard = createHealingGuard();

  constructor(
    engine: BattleEngine,
    playerId: PlayerId,
    profile: AiProfile,
    random: RandomFn,
    moveRegistry: Map<string, MoveDefinition>,
  ) {
    this.engine = engine;
    this.playerId = playerId;
    this.profile = profile;
    this.random = random;
    this.moveRegistry = moveRegistry;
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

      const state = this.engine.getGameState(this.playerId);
      const action = pickScoredAction(
        legalActions,
        state,
        this.moveRegistry,
        this.engine,
        this.profile,
        this.random,
        this.repetitionGuard.observe(state),
        this.healingGuard.observe(state),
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
