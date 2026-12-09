import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { buildMoveTestEngine, damageTo, endTurnUntilActor, MockPokemon } from "../testing";
import type { BattleEvent } from "../types/battle-event";
import { TypeChangeReason } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveWeight } from "./effective-weight";

const FOE_POSITION = { x: 3, y: 2 };

function setup(playerOverrides: Partial<PokemonInstance>, foeOverrides: Partial<PokemonInstance>) {
  const player = MockPokemon.fresh(MockPokemon.base, {
    id: "player",
    playerId: PlayerId.Player1,
    position: { x: 2, y: 2 },
    orientation: Direction.East,
    derivedStats: { movement: 4, jump: 1, initiative: 100 },
    ...playerOverrides,
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: FOE_POSITION,
    currentHp: 300,
    maxHp: 300,
    derivedStats: { movement: 4, jump: 1, initiative: 10 },
    ...foeOverrides,
  });
  return buildMoveTestEngine([player, foe]);
}

type TestEngine = ReturnType<typeof setup>["engine"];

function useMove(engine: TestEngine, moveId: string, pokemonId = "player") {
  const result = engine.submitAction(pokemonId === "player" ? PlayerId.Player1 : PlayerId.Player2, {
    kind: ActionKind.UseMove,
    pokemonId,
    moveId,
    targetPosition: pokemonId === "player" ? FOE_POSITION : { x: 2, y: 2 },
  });
  expect(result.success).toBe(true);
  return result.events;
}

function abilityActivated(events: readonly BattleEvent[], abilityId: string): boolean {
  return events.some(
    (event) => event.type === BattleEventType.AbilityActivated && event.abilityId === abilityId,
  );
}

function damageOf(
  playerOverrides: Partial<PokemonInstance>,
  foeOverrides: Partial<PokemonInstance>,
  moveId: string,
): number {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  const { engine } = setup({ ...playerOverrides, moveIds: [moveId] }, foeOverrides);
  const damage = damageTo(useMove(engine, moveId), "foe");
  vi.restoreAllMocks();
  return damage;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Heavy Metal (heavy-metal)", () => {
  it("doubles the body weight", () => {
    const heavy = MockPokemon.fresh(MockPokemon.base, { weight: 10, abilityId: "heavy-metal" });

    expect(effectiveWeight(heavy)).toBe(20);
  });

  it("leaves the weight untouched without the ability and halves it for Light Metal", () => {
    const plain = MockPokemon.fresh(MockPokemon.base, { weight: 10, abilityId: "run-away" });
    const light = MockPokemon.fresh(MockPokemon.base, { weight: 10, abilityId: "light-metal" });

    expect(effectiveWeight(plain)).toBe(10);
    expect(effectiveWeight(light)).toBe(5);
  });
});

describe("Lavabo (storm-drain)", () => {
  it("absorbs a Water move: no damage, 1/4 heal, Sp. Atk +1", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup(
      { moveIds: ["water-gun"] },
      { abilityId: "storm-drain", currentHp: 100 },
    );

    const events = useMove(engine, "water-gun");

    expect(state.pokemon.get("foe")?.currentHp).toBe(175);
    expect(state.pokemon.get("foe")?.statStages[StatName.SpAttack]).toBe(1);
    expect(abilityActivated(events, "storm-drain")).toBe(true);
  });

  it("does not absorb a non-Water move", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup(
      { moveIds: ["tackle"] },
      { abilityId: "storm-drain", currentHp: 100 },
    );

    const events = useMove(engine, "tackle");

    expect(state.pokemon.get("foe")?.currentHp).toBeLessThan(100);
    expect(state.pokemon.get("foe")?.statStages[StatName.SpAttack]).toBe(0);
    expect(abilityActivated(events, "storm-drain")).toBe(false);
  });
});

describe("Normalise (normalize)", () => {
  it("turns a Fire move Normal-type: a Ghost foe takes nothing", () => {
    const ghost: Partial<PokemonInstance> = { typeOverride: [PokemonType.Ghost] };

    expect(damageOf({ abilityId: "normalize" }, ghost, "ember")).toBe(0);
    expect(damageOf({ abilityId: "run-away" }, ghost, "ember")).toBeGreaterThan(0);
  });

  it("adds x1.2 power on a damaging move", () => {
    const water = { typeOverride: [PokemonType.Water] };
    const normalTarget = { typeOverride: [PokemonType.Normal] };

    const boosted = damageOf({ abilityId: "normalize", ...water }, normalTarget, "ember");
    const plain = damageOf({ abilityId: "run-away", ...water }, normalTarget, "ember");

    expect(boosted / plain).toBeGreaterThan(1.1);
    expect(boosted / plain).toBeLessThan(1.3);
  });
});

describe("Soin Poison (poison-heal)", () => {
  function tickPoison(
    status: StatusType,
    abilityId: string,
    currentHp: number,
  ): { hp: number; events: BattleEvent[] } {
    const { engine, state } = setup(
      {},
      {
        abilityId,
        currentHp,
        maxHp: 200,
        statusEffects: [{ type: status, remainingTurns: null }],
      },
    );
    const events: BattleEvent[] = [];
    engine.on(BattleEventType.HpRestored, (event) => events.push(event));
    engine.on(BattleEventType.AbilityActivated, (event) => events.push(event));
    endTurnUntilActor(engine, state, "foe");
    return { hp: state.pokemon.get("foe")?.currentHp ?? -1, events };
  }

  it("heals 1/8 max HP instead of taking poison damage", () => {
    const { hp, events } = tickPoison(StatusType.Poisoned, "poison-heal", 100);

    const plainLoss = 100 - tickPoison(StatusType.Poisoned, "run-away", 100).hp;
    expect(plainLoss).toBeGreaterThan(0);
    expect(hp - 100).toBe(plainLoss);
    expect(abilityActivated(events, "poison-heal")).toBe(true);
    expect(events.some((event) => event.type === BattleEventType.HpRestored)).toBe(true);
  });

  it("also heals when badly poisoned", () => {
    expect(tickPoison(StatusType.BadlyPoisoned, "poison-heal", 100).hp).toBeGreaterThan(100);
  });

  it("does nothing at full HP", () => {
    const { hp, events } = tickPoison(StatusType.Poisoned, "poison-heal", 200);

    expect(hp).toBe(200);
    expect(abilityActivated(events, "poison-heal")).toBe(false);
  });

  it("a plain holder still takes the poison damage", () => {
    expect(tickPoison(StatusType.Poisoned, "run-away", 100).hp).toBeLessThan(100);
  });
});

describe("Aéroporté (wind-rider)", () => {
  it("is unaffected by a wind move and gains Attack +1", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup({ moveIds: ["air-cutter"] }, { abilityId: "wind-rider" });

    const events = useMove(engine, "air-cutter");

    expect(state.pokemon.get("foe")?.currentHp).toBe(300);
    expect(state.pokemon.get("foe")?.statStages[StatName.Attack]).toBe(1);
    expect(abilityActivated(events, "wind-rider")).toBe(true);
  });

  it("is still hurt by a non-wind move", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup({ moveIds: ["tackle"] }, { abilityId: "wind-rider" });

    const events = useMove(engine, "tackle");

    expect(state.pokemon.get("foe")?.currentHp).toBeLessThan(300);
    expect(state.pokemon.get("foe")?.statStages[StatName.Attack]).toBe(0);
    expect(abilityActivated(events, "wind-rider")).toBe(false);
  });
});

describe("Frein (stall)", () => {
  it("makes every move cost 25% more CT", () => {
    const { engine: stallEngine } = setup(
      { moveIds: ["tackle", "thunder-wave"], abilityId: "stall" },
      {},
    );
    const { engine: plainEngine } = setup({ moveIds: ["tackle", "thunder-wave"] }, {});

    for (const moveId of ["tackle", "thunder-wave"]) {
      const plain = plainEngine.previewMoveCtCost(moveId).base;
      expect(stallEngine.previewMoveCtCost(moveId).base).toBe(Math.floor(plain * 1.25));
    }
  });
});

describe("Protéen (protean)", () => {
  it("takes the type of the move just before using it", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup(
      { moveIds: ["ember"], abilityId: "protean", typeOverride: [PokemonType.Water] },
      {},
    );

    const events = useMove(engine, "ember");

    expect(state.pokemon.get("player")?.typeOverride).toEqual([PokemonType.Fire]);
    expect(abilityActivated(events, "protean")).toBe(true);
    const change = events.find((event) => event.type === BattleEventType.TypeChanged);
    expect(change).toMatchObject({
      pokemonId: "player",
      newTypes: [PokemonType.Fire],
      reason: TypeChangeReason.Ability,
    });
    const moveStartedIndex = events.findIndex(
      (event) => event.type === BattleEventType.MoveStarted,
    );
    expect(events.findIndex((event) => event.type === BattleEventType.TypeChanged)).toBeGreaterThan(
      moveStartedIndex,
    );
  });

  it("gives the new type's STAB to the move", () => {
    const water = { typeOverride: [PokemonType.Water] };
    const normalTarget = { typeOverride: [PokemonType.Normal] };

    const protean = damageOf({ abilityId: "protean", ...water }, normalTarget, "ember");
    const plain = damageOf({ abilityId: "run-away", ...water }, normalTarget, "ember");

    expect(protean / plain).toBeGreaterThan(1.4);
    expect(protean / plain).toBeLessThan(1.6);
  });

  it("stays silent when the holder already has exactly that type", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine } = setup(
      { moveIds: ["ember"], abilityId: "protean", typeOverride: [PokemonType.Fire] },
      {},
    );

    const events = useMove(engine, "ember");

    expect(events.some((event) => event.type === BattleEventType.TypeChanged)).toBe(false);
    expect(abilityActivated(events, "protean")).toBe(false);
  });

  it("works once per battle: a holder that already changed type keeps it", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup(
      {
        moveIds: ["ember"],
        abilityId: "protean",
        typeOverride: [PokemonType.Water],
        abilityFirstTriggered: true,
      },
      {},
    );

    const events = useMove(engine, "ember");

    expect(state.pokemon.get("player")?.typeOverride).toEqual([PokemonType.Water]);
    expect(abilityActivated(events, "protean")).toBe(false);
  });

  it("does nothing for a holder without the ability", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine } = setup(
      { moveIds: ["ember"], abilityId: "run-away", typeOverride: [PokemonType.Water] },
      {},
    );

    const events = useMove(engine, "ember");

    expect(events.some((event) => event.type === BattleEventType.TypeChanged)).toBe(false);
  });
});

describe("Rage Poison (toxic-boost)", () => {
  const poisoned = { statusEffects: [{ type: StatusType.Poisoned, remainingTurns: null }] };

  it("boosts physical moves x1.5 while poisoned", () => {
    const boosted = damageOf({ abilityId: "toxic-boost", ...poisoned }, {}, "tackle");
    const plain = damageOf({ abilityId: "run-away", ...poisoned }, {}, "tackle");

    expect(boosted / plain).toBeGreaterThan(1.4);
    expect(boosted / plain).toBeLessThan(1.6);
  });

  it("does not boost when not poisoned", () => {
    expect(damageOf({ abilityId: "toxic-boost" }, {}, "tackle")).toBe(
      damageOf({ abilityId: "run-away" }, {}, "tackle"),
    );
  });

  it("does not boost special moves", () => {
    expect(damageOf({ abilityId: "toxic-boost", ...poisoned }, {}, "ember")).toBe(
      damageOf({ abilityId: "run-away", ...poisoned }, {}, "ember"),
    );
  });
});

describe("Simple (simple)", () => {
  it("doubles the stat changes of its own move: Swords Dance gives +4", () => {
    const { engine, state } = setup({ moveIds: ["swords-dance"], abilityId: "simple" }, {});

    useMove(engine, "swords-dance");

    expect(state.pokemon.get("player")?.statStages[StatName.Attack]).toBe(4);
  });

  it("changes nothing without the ability: Swords Dance gives +2", () => {
    const { engine, state } = setup({ moveIds: ["swords-dance"], abilityId: "run-away" }, {});

    useMove(engine, "swords-dance");

    expect(state.pokemon.get("player")?.statStages[StatName.Attack]).toBe(2);
  });
});

describe("Solide Roc (solid-rock)", () => {
  const fireTarget = { typeOverride: [PokemonType.Fire] };

  it("cuts a super-effective hit to x0.75", () => {
    const reduced = damageOf({}, { abilityId: "solid-rock", ...fireTarget }, "water-gun");
    const plain = damageOf({}, { abilityId: "run-away", ...fireTarget }, "water-gun");

    expect(reduced / plain).toBeGreaterThan(0.7);
    expect(reduced / plain).toBeLessThan(0.8);
  });

  it("leaves a neutral hit untouched", () => {
    expect(damageOf({}, { abilityId: "solid-rock" }, "tackle")).toBe(
      damageOf({}, { abilityId: "run-away" }, "tackle"),
    );
  });
});
