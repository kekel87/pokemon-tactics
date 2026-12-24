import { describe, expect, it } from "vitest";
import { TRAINER_HITS } from "../adventure/battle/adventure-battle-state";
import { ActionKind } from "../enums/action-kind";
import { PlayerId } from "../enums/player-id";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { buildMoveTestEngine } from "../testing/build-move-test-engine";
import { MockPokemon } from "../testing/mock-pokemon";
import { canSufferStatus } from "./can-suffer-status";
import { faintedAllyAt } from "./fainted-ally-at";

function buildTrainerTarget(moveIds: string[], allyPosition = { x: 5, y: 5 }) {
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

function useMove(moveIds: string[], moveId: string, trainerHp?: number) {
  const setup = buildTrainerTarget(moveIds);
  if (trainerHp !== undefined) {
    setup.trainer.currentHp = trainerHp;
  }
  setup.engine.submitAction(PlayerId.Player2, {
    kind: ActionKind.UseMove,
    pokemonId: setup.attacker.id,
    moveId,
    targetPosition: setup.trainer.position,
  });
  return setup;
}

describe("trainer takes hits, not damage (plan 255)", () => {
  it("has as many hit points as hits it can take", () => {
    const { trainer } = buildTrainerTarget(["tackle"]);
    expect(trainer.maxHp).toBe(TRAINER_HITS);
    expect(trainer.currentHp).toBe(TRAINER_HITS);
  });

  it("loses one hit to a damaging move, whatever its power", () => {
    const { trainer } = useMove(["tackle"], "tackle");
    expect(trainer.currentHp).toBe(TRAINER_HITS - 1);
  });

  it("loses one hit to Super Fang", () => {
    const { trainer } = useMove(["super-fang"], "super-fang");
    expect(trainer.currentHp).toBe(TRAINER_HITS - 1);
  });

  it("loses one hit to Final Gambit, however many HP the user sacrifices", () => {
    const { trainer } = useMove(["final-gambit"], "final-gambit");
    expect(trainer.currentHp).toBe(TRAINER_HITS - 1);
  });

  it("loses one hit to Endeavor, whatever HP the user has left", () => {
    const setup = buildTrainerTarget(["endeavor"]);
    setup.engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.UseMove,
      pokemonId: setup.attacker.id,
      moveId: "endeavor",
      targetPosition: setup.trainer.position,
    });
    expect(setup.trainer.currentHp).toBe(TRAINER_HITS - 1);
  });

  it("loses a single hit to a multi-hit move", () => {
    const { trainer } = useMove(["fury-attack"], "fury-attack");
    expect(trainer.currentHp).toBe(TRAINER_HITS - 1);
  });

  it("is knocked out by its last hit", () => {
    const { trainer, state } = useMove(["tackle"], "tackle", 1);
    expect(trainer.currentHp).toBe(0);
    expect(state.adventure?.trainerKoCountdown[trainer.id]).toBeGreaterThan(0);
  });

  it("loses one hit to a one-hit KO move, as the forecast says", () => {
    const setup = buildTrainerTarget(["sheer-cold"]);
    const forecast = setup.engine.estimateDamage("attacker", "sheer-cold", "trainer");
    expect(forecast).toMatchObject({ min: 1, max: 1 });
    expect(setup.engine.previewMove("attacker", "sheer-cold", "trainer")?.isOhko).toBe(false);
  });

  it("loses one hit to the embers of Flame Burst", () => {
    const setup = buildTrainerTarget(["flame-burst"], { x: 3, y: 3 });
    const ally = setup.state.pokemon.get("ally");
    if (!ally) {
      throw new Error("the ally is missing");
    }
    setup.engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.UseMove,
      pokemonId: setup.attacker.id,
      moveId: "flame-burst",
      targetPosition: ally.position,
    });
    expect(ally.currentHp).toBeLessThan(ally.maxHp);
    expect(setup.trainer.currentHp).toBe(TRAINER_HITS - 1);
  });

  it("is no target for a talent's status", () => {
    const { state, attacker, trainer } = buildTrainerTarget(["tackle"]);
    expect(
      canSufferStatus({
        state,
        source: attacker,
        target: trainer,
        targetTypes: [],
        status: StatusType.Paralyzed,
        abilityRegistry: undefined,
      }),
    ).toBe(false);
  });

  it("cannot be raised by Revival Blessing", () => {
    const { state, trainer } = buildTrainerTarget(["tackle"]);
    trainer.currentHp = 0;
    const caster = state.pokemon.get("ally");
    if (!caster) {
      throw new Error("the ally is missing");
    }
    expect(faintedAllyAt(state, caster, trainer.position)).toBeUndefined();
  });

  it("ignores statuses", () => {
    const { trainer } = useMove(["toxic"], "toxic");
    expect(trainer.statusEffects).toEqual([]);
  });

  it("ignores stat changes", () => {
    const { trainer } = useMove(["growl"], "growl");
    expect(trainer.statStages[StatName.Attack]).toBe(0);
  });
});
