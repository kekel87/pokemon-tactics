import { describe, expect, it } from "vitest";
import { TRAINER_HITS } from "../adventure/battle/adventure-battle-state";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { PlayerId } from "../enums/player-id";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { TerrainType } from "../enums/terrain-type";
import { Weather } from "../enums/weather";
import { buildMoveTestEngine } from "../testing/build-move-test-engine";
import { buildTrainerTarget } from "../testing/build-trainer-target";
import { MockPokemon, ZERO_STAT_STAGES } from "../testing/mock-pokemon";
import { canSufferStatus } from "./can-suffer-status";
import { faintedAllyAt } from "./fainted-ally-at";
import { restoreHp } from "./restore-hp";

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

  it.each(["tackle", "endeavor", "super-fang"])("is knocked out by its last hit, %s", (moveId) => {
    const { trainer, state } = useMove([moveId], moveId, 1);
    expect(trainer.currentHp).toBe(0);
    expect(state.adventure?.trainerKoCountdown[trainer.id]).toBeGreaterThan(0);
  });

  it("loses one hit to a one-hit KO move, as the forecast says", () => {
    const setup = buildTrainerTarget(["sheer-cold"]);
    const forecast = setup.engine.estimateDamage("attacker", "sheer-cold", "trainer");
    expect(forecast).toMatchObject({ min: 1, max: 1 });
    expect(setup.engine.previewMove("attacker", "sheer-cold", "trainer")?.isOhko).toBe(false);
  });

  it("does not promise the hit of Cadeau, which may turn out to be a gift", () => {
    const { engine } = buildTrainerTarget(["present", "tackle"]);
    expect(engine.estimateDamage("attacker", "present", "trainer")).toMatchObject({
      min: 0,
      max: 1,
    });
    expect(engine.estimateDamage("attacker", "tackle", "trainer")).toMatchObject({
      min: 1,
      max: 1,
    });
  });

  it("loses one hit to the embers of Flame Burst", () => {
    const setup = buildTrainerTarget(["flame-burst"], { allyPosition: { x: 3, y: 3 } });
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

describe("nothing but a hit sticks to a trainer (plan 313)", () => {
  function strikeWith(abilityId: string, trainerHp = TRAINER_HITS) {
    const setup = buildTrainerTarget(["tackle"], { foe: { abilityId }, random: () => 0 });
    setup.trainer.currentHp = trainerHp;
    setup.engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.UseMove,
      pokemonId: setup.attacker.id,
      moveId: "tackle",
      targetPosition: setup.trainer.position,
    });
    return setup;
  }

  it.each([
    "stench",
    "poison-touch",
    "toxic-chain",
    "intimidate",
    "shadow-tag",
    "arena-trap",
    "supersweet-syrup",
  ])("gets nothing from the talent %s of its neighbour", (abilityId) => {
    const { trainer, engine } = strikeWith(abilityId);
    expect(trainer.currentHp).toBe(TRAINER_HITS - 1);
    expect(trainer.volatileStatuses).toEqual([]);
    expect(trainer.statusEffects).toEqual([]);
    expect(trainer.arenaTrapped).toBeUndefined();
    engine.pinActiveForTest(trainer.id);
    expect(
      engine.getLegalActions(PlayerId.Player1).some(({ kind }) => kind === ActionKind.Move),
    ).toBe(true);
  });

  it("is not announced as intimidated", () => {
    const { engine } = buildTrainerTarget([], { foe: { abilityId: "intimidate" } });
    expect(
      engine.consumeStartupEvents().filter(({ type }) => type === BattleEventType.AbilityActivated),
    ).toEqual([]);
  });

  it("is neither copied by Imposter nor read by Download, which look past it", () => {
    const imposter = buildTrainerTarget([], { foe: { abilityId: "imposter" } });
    imposter.engine.rerunBattleStartChecks();
    expect(
      imposter.engine
        .consumeStartupEvents()
        .find(({ type }) => type === BattleEventType.AbilityActivated),
    ).toMatchObject({ abilityId: "imposter", targetIds: [imposter.ally.id] });

    const download = buildTrainerTarget([], { foe: { abilityId: "download" } });
    download.trainer.combatStats = { ...download.trainer.combatStats, defense: 1, spDefense: 99 };
    download.ally.combatStats = { ...download.ally.combatStats, defense: 99, spDefense: 1 };
    download.attacker.statStages = { ...ZERO_STAT_STAGES };
    download.engine.consumeStartupEvents();
    download.engine.rerunBattleStartChecks();
    expect(download.attacker.statStages).toMatchObject({ attack: 0, spAttack: 1 });
  });

  it.each(["moxie", "beast-boost", "battle-bond", "chilling-neigh", "grim-neigh"])(
    "gives %s nothing once stunned",
    (abilityId) => {
      const { trainer, attacker } = strikeWith(abilityId, 1);
      expect(trainer.currentHp).toBe(0);
      expect(attacker.statStages).toEqual(ZERO_STAT_STAGES);
    },
  );

  it("does not count as a fallen ally for Retaliate once stunned", () => {
    const { state } = strikeWith("no-ability", 1);
    expect(state.lastAllyFaintAtAction?.[PlayerId.Player1]).toBeUndefined();
  });

  it("walks on magma without a burn", () => {
    const { engine, state, trainer } = buildTrainerTarget([]);
    for (const x of [3, 4]) {
      const tile = state.grid[3]?.[x];
      if (tile) {
        tile.terrain = TerrainType.Magma;
      }
    }
    engine.pinActiveForTest(trainer.id);
    const walked = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: trainer.id,
      path: [{ x: 3, y: 3 }],
    });
    expect(walked.success).toBe(true);
    expect(trainer.statusEffects).toEqual([]);
  });

  it("gets no hit back from passive healing", () => {
    const { trainer } = buildTrainerTarget([]);
    trainer.currentHp = 1;
    expect(restoreHp(trainer, 1)).toEqual([]);
    expect(trainer.currentHp).toBe(1);
  });
});

it("a trainer does not wait for a fallen Pokémon whose rain still lasts", () => {
  const trainer = MockPokemon.fresh(MockPokemon.base, {
    id: "trainer",
    playerId: PlayerId.Player1,
    isTrainer: true,
    moveIds: [],
    position: { x: 5, y: 5 },
  });
  const fallen = MockPokemon.fresh(MockPokemon.base, {
    id: "fallen",
    playerId: PlayerId.Player1,
    position: { x: 2, y: 3 },
    currentHp: 1,
    baseStats: { ...MockPokemon.base.baseStats, speed: 1 },
  });
  const standing = MockPokemon.fresh(MockPokemon.base, {
    id: "standing",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    baseStats: { ...MockPokemon.base.baseStats, speed: 200 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: 2, y: 2 },
    moveIds: ["seismic-toss"],
  });
  const { engine, state } = buildMoveTestEngine([foe, fallen, standing, trainer], {
    activePokemonId: foe.id,
    random: () => 0.5,
    prepareState: (prepared) => {
      prepared.adventure = {
        bags: {},
        wildPlayerIds: [],
        trainerKoCountdown: {},
        capturedIds: [],
        healedIds: [],
      };
      prepared.weather = Weather.Rain;
      prepared.weatherTurnsRemaining = 5;
      prepared.weatherSetterPokemonId = fallen.id;
    },
  });
  engine.submitAction(PlayerId.Player2, {
    kind: ActionKind.UseMove,
    pokemonId: foe.id,
    moveId: "seismic-toss",
    targetPosition: fallen.position,
  });
  expect(fallen.currentHp).toBe(0);

  const played: string[] = [];
  while (!played.includes("standing") || played.at(-1) === "standing") {
    const pokemonId = state.activePokemonId;
    played.push(pokemonId);
    engine.submitAction(state.pokemon.get(pokemonId)?.playerId ?? "", {
      kind: ActionKind.EndTurn,
      pokemonId,
      direction: Direction.South,
    });
  }
  expect(played.slice(-2)).toEqual(["standing", "trainer"]);
});
