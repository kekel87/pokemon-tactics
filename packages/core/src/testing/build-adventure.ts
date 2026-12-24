import { AdventureItemId } from "../adventure/battle/adventure-item";
import { BattleEngine } from "../battle/BattleEngine";
import { PlayerId } from "../enums/player-id";
import type { BattleState } from "../types/battle-state";
import { MockBattle } from "./mock-battle";
import { MockPokemon } from "./mock-pokemon";

/** An Aventure battle on the trainer's turn, a wild mon three tiles away and an ally next to the trainer. */
export function buildAdventure(
  wildHp: number,
  allyHp = 100,
): { engine: BattleEngine; state: BattleState } {
  const trainer = MockPokemon.fresh(MockBattle.player1Fast, {
    id: "trainer",
    isTrainer: true,
    moveIds: [],
    position: { x: 0, y: 0 },
    baseStats: { hp: 100, attack: 50, defense: 50, spAttack: 50, spDefense: 50, speed: 200 },
  });
  const ally = MockPokemon.fresh(MockBattle.player1Fast, {
    id: "ally",
    currentHp: allyHp,
    position: { x: 1, y: 0 },
  });
  const wild = MockPokemon.fresh(MockBattle.player2Slow, {
    id: "wild",
    currentHp: wildHp,
    catchRate: 255,
    position: { x: 3, y: 0 },
  });
  const state = MockBattle.stateFrom([trainer, ally, wild]);
  state.adventure = {
    bags: { [PlayerId.Player1]: { [AdventureItemId.PokeBall]: 2, [AdventureItemId.Potion]: 1 } },
    wildPlayerIds: [PlayerId.Player2],
    trainerKoCountdown: {},
    capturedIds: [],
    healedIds: [],
  };
  const engine = new BattleEngine(state, new Map(), undefined, undefined, undefined, () => 0);
  engine.pinActiveForTest("trainer");
  return { engine, state };
}
