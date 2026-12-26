import {
  type BattleState,
  createHealingGuard,
  createRepetitionGuard,
  type HealingGuard,
  type PlayerId,
  type RepetitionGuard,
} from "@pokemon-tactic/core";

/**
 * What one AI side remembers of the battle: the positions it met on its own turns, and whether the
 * battle still moves on. One per side: shared, a single round trip would count twice.
 *
 * Lives apart from the controller because a battle taken up again (plan 181) must hand its AI the same
 * memory: online, every peer plays the AI by itself, and one that forgot plays another battle.
 */
export class AiTeamMemory {
  private readonly playerId: PlayerId;
  private readonly repetitionGuard: RepetitionGuard = createRepetitionGuard();
  private readonly healingGuard: HealingGuard = createHealingGuard();
  private lastActionCount = -1;
  private signal = 0;
  private stalled = false;

  constructor(playerId: PlayerId) {
    this.playerId = playerId;
  }

  /**
   * Records the position `actionCount` actions led to, when it is this side's turn. Each counts once,
   * however many times it is shown: played live, received from a peer or replayed, the count agrees.
   */
  observe(state: BattleState, actionCount: number): void {
    if (
      actionCount === this.lastActionCount ||
      state.pokemon.get(state.activePokemonId)?.playerId !== this.playerId
    ) {
      return;
    }
    this.lastActionCount = actionCount;
    this.signal = this.repetitionGuard.observe(state);
    this.stalled = this.healingGuard.observe(state);
  }

  /** How strongly the current position repeats, 0 when it is new. */
  get repetition(): number {
    return this.signal;
  }

  /** True when the battle goes nowhere. */
  get isStalled(): boolean {
    return this.stalled;
  }
}
