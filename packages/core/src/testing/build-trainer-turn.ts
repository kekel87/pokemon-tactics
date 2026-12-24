import { AdventureItemId } from "../adventure/battle/adventure-item";
import { BattleEngine } from "../battle/BattleEngine";
import { PlayerId } from "../enums/player-id";
import { createPrng } from "../utils/prng";
import { MockBattle } from "./mock-battle";
import { MockPokemon } from "./mock-pokemon";

/** The turn of an AI trainer with one Potion, next to an ally at `allyHp`. */
export function buildTrainerTurn(allyHp: number) {
  const trainer = MockPokemon.fresh(MockBattle.player2Slow, {
    id: "trainer",
    isTrainer: true,
    moveIds: [],
    position: { x: 3, y: 3 },
    baseStats: { hp: 100, attack: 50, defense: 50, spAttack: 50, spDefense: 50, speed: 250 },
  });
  const ally = MockPokemon.fresh(MockBattle.player2Slow, {
    id: "ally",
    currentHp: allyHp,
    position: { x: 3, y: 4 },
  });
  const foe = MockPokemon.fresh(MockBattle.player1Fast, { id: "foe", position: { x: 0, y: 0 } });
  const state = MockBattle.stateFrom([trainer, ally, foe]);
  state.adventure = {
    bags: { [PlayerId.Player2]: { [AdventureItemId.Potion]: 1 } },
    wildPlayerIds: [],
    trainerKoCountdown: {},
    capturedIds: [],
    healedIds: [],
  };
  const random = createPrng(7);
  const engine = new BattleEngine(state, new Map(), undefined, undefined, undefined, random);
  engine.pinActiveForTest("trainer");
  return { engine, state, random };
}
