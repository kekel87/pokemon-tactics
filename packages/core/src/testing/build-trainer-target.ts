import { PlayerId } from "../enums/player-id";
import { buildMoveTestEngine } from "./build-move-test-engine";
import { MockPokemon } from "./mock-pokemon";

/** An Aventure battle on the turn of a foe standing next to the trainer. */
export function buildTrainerTarget(moveIds: string[], allyPosition = { x: 5, y: 5 }) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player2,
    position: { x: 2, y: 2 },
    moveIds,
    baseStats: { hp: 100, attack: 200, defense: 50, spAttack: 200, spDefense: 50, speed: 100 },
  });
  const trainer = MockPokemon.fresh(MockPokemon.base, {
    id: "trainer",
    playerId: PlayerId.Player1,
    isTrainer: true,
    moveIds: [],
    maxHp: 60,
    currentHp: 60,
    position: { x: 2, y: 3 },
  });
  const ally = MockPokemon.fresh(MockPokemon.base, {
    id: "ally",
    playerId: PlayerId.Player1,
    position: allyPosition,
  });
  const { engine, state } = buildMoveTestEngine([attacker, trainer, ally], {
    activePokemonId: attacker.id,
    random: () => 0.5,
    prepareState: (prepared) => {
      prepared.adventure = {
        bags: {},
        wildPlayerIds: [],
        trainerKoCountdown: {},
        capturedIds: [],
        healedIds: [],
      };
    },
  });
  return { engine, state, attacker, trainer };
}
