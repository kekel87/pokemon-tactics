import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { Weather } from "../enums/weather";
import { buildMoveTestEngine, damageTo, endTurnUntilActor, MockPokemon } from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";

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
    position: { x: 3, y: 2 },
    currentHp: 300,
    maxHp: 300,
    derivedStats: { movement: 4, jump: 1, initiative: 10 },
    ...foeOverrides,
  });
  return buildMoveTestEngine([player, foe]);
}

function useMove(engine: ReturnType<typeof setup>["engine"], moveId: string) {
  return engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "player",
    moveId,
    targetPosition: { x: 3, y: 2 },
  });
}

function endTurn(
  engine: ReturnType<typeof setup>["engine"],
  pokemonId: string,
  playerId: PlayerId,
) {
  return engine.submitAction(playerId, {
    kind: ActionKind.EndTurn,
    pokemonId,
    direction: Direction.East,
  });
}

function abilityActivated(events: readonly BattleEvent[], abilityId: string): boolean {
  return events.some(
    (event) =>
      event.type === BattleEventType.AbilityActivated &&
      "abilityId" in event &&
      event.abilityId === abilityId,
  );
}

function typeChanges(events: readonly BattleEvent[]): BattleEvent[] {
  return events.filter((event) => event.type === BattleEventType.TypeChanged);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Force Pure (pure-power)", () => {
  function tackleDamage(abilityId: string): number {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine } = setup({ moveIds: ["tackle"], abilityId }, {});
    const damage = damageTo(useMove(engine, "tackle").events, "foe");
    vi.restoreAllMocks();
    return damage;
  }

  it("doubles the damage of physical moves", () => {
    const doubled = tackleDamage("pure-power");
    const plain = tackleDamage("run-away");

    expect(doubled).toBeGreaterThanOrEqual(plain * 2 - 1);
    expect(doubled).toBeLessThanOrEqual(plain * 2 + 1);
  });

  it("leaves special moves untouched", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine: boostedEngine } = setup({ moveIds: ["ember"], abilityId: "pure-power" }, {});
    const boosted = damageTo(useMove(boostedEngine, "ember").events, "foe");
    vi.restoreAllMocks();
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine: plainEngine } = setup({ moveIds: ["ember"], abilityId: "run-away" }, {});
    const plain = damageTo(useMove(plainEngine, "ember").events, "foe");

    expect(boosted).toBe(plain);
  });
});

describe("Moins (minus)", () => {
  function emberDamage(allyPosition: { x: number; y: number }, allyAbilityId: string): number {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const ally = MockPokemon.fresh(MockPokemon.base, {
      id: "ally",
      playerId: PlayerId.Player1,
      position: allyPosition,
      abilityId: allyAbilityId,
    });
    const player = MockPokemon.fresh(MockPokemon.base, {
      id: "player",
      playerId: PlayerId.Player1,
      position: { x: 2, y: 2 },
      orientation: Direction.East,
      moveIds: ["ember"],
      abilityId: "minus",
      derivedStats: { movement: 4, jump: 1, initiative: 100 },
    });
    const foe = MockPokemon.fresh(MockPokemon.base, {
      id: "foe",
      playerId: PlayerId.Player2,
      position: { x: 3, y: 2 },
      currentHp: 300,
      maxHp: 300,
      derivedStats: { movement: 4, jump: 1, initiative: 10 },
    });
    const { engine } = buildMoveTestEngine([player, foe, ally]);
    const damage = damageTo(useMove(engine, "ember").events, "foe");
    vi.restoreAllMocks();
    return damage;
  }

  it("boosts special moves x1.5 with a Plus ally two tiles away", () => {
    const boosted = emberDamage({ x: 2, y: 4 }, "plus");
    const plain = emberDamage({ x: 0, y: 5 }, "plus");

    expect(boosted).toBe(Math.floor(plain * 1.5));
  });

  it("boosts special moves x1.5 with a Minus ally two tiles away", () => {
    const boosted = emberDamage({ x: 2, y: 4 }, "minus");
    const plain = emberDamage({ x: 0, y: 5 }, "minus");

    expect(boosted).toBe(Math.floor(plain * 1.5));
  });

  it("gives no bonus when the partner is three tiles away", () => {
    const far = emberDamage({ x: 2, y: 5 }, "plus");
    const farther = emberDamage({ x: 0, y: 5 }, "plus");

    expect(far).toBe(farther);
  });
});

describe("Air Lock (air-lock)", () => {
  it("negates the weather effects: Météo does not react to Rain while an Air Lock holder is on the field", () => {
    const { engine, state } = setup(
      { abilityId: "air-lock", moveIds: ["tackle"] },
      { abilityId: "forecast", definitionId: "bulbasaur" },
    );
    state.weather = Weather.Rain;
    state.weatherTurnsRemaining = 9;

    const result = useMove(engine, "tackle");

    expect(typeChanges(result.events)).toHaveLength(0);
    expect(state.pokemon.get("foe")?.typeOverride).toBeUndefined();
  });

  it("lets the same Rain through without an Air Lock holder", () => {
    const { engine, state } = setup(
      { abilityId: "run-away", moveIds: ["tackle"] },
      { abilityId: "forecast", definitionId: "bulbasaur" },
    );
    state.weather = Weather.Rain;
    state.weatherTurnsRemaining = 9;

    const result = useMove(engine, "tackle");

    expect(typeChanges(result.events)).toHaveLength(1);
  });
});

describe("Écran Fumée (white-smoke)", () => {
  it("blocks the stat drop of Groz'Yeux", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { engine, state } = setup({ moveIds: ["leer"] }, { abilityId: "white-smoke" });

    const result = useMove(engine, "leer");

    expect(state.pokemon.get("foe")?.statStages[StatName.Defense]).toBe(0);
    expect(abilityActivated(result.events, "white-smoke")).toBe(true);
  });

  it("lets the same drop land on a mon without the ability", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { engine, state } = setup({ moveIds: ["leer"] }, { abilityId: "run-away" });

    useMove(engine, "leer");

    expect(state.pokemon.get("foe")?.statStages[StatName.Defense]).toBe(-1);
  });
});

describe("Peau Dure (rough-skin)", () => {
  it("hurts a contact attacker for 1/8 of its max HP", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup({ moveIds: ["tackle"] }, { abilityId: "rough-skin" });

    const result = useMove(engine, "tackle");

    expect(state.pokemon.get("player")?.currentHp).toBe(100 - 12);
    expect(damageTo(result.events, "player")).toBe(12);
    expect(abilityActivated(result.events, "rough-skin")).toBe(true);
  });

  it("does not trigger on a non-contact move", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup({ moveIds: ["ember"] }, { abilityId: "rough-skin" });

    const result = useMove(engine, "ember");

    expect(state.pokemon.get("player")?.currentHp).toBe(100);
    expect(abilityActivated(result.events, "rough-skin")).toBe(false);
  });

  it("still hurts the attacker when the hit KOs the holder", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup(
      { moveIds: ["tackle"] },
      { abilityId: "rough-skin", currentHp: 1 },
    );

    const result = useMove(engine, "tackle");

    expect(state.pokemon.get("foe")?.currentHp).toBe(0);
    expect(state.pokemon.get("player")?.currentHp).toBe(100 - 12);
    expect(abilityActivated(result.events, "rough-skin")).toBe(true);
  });

  it("emits PokemonKo when the recoil kills the attacker", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup(
      { moveIds: ["tackle"], currentHp: 5 },
      { abilityId: "rough-skin" },
    );

    const result = useMove(engine, "tackle");

    expect(state.pokemon.get("player")?.currentHp).toBe(0);
    expect(
      result.events.some(
        (event) => event.type === BattleEventType.PokemonKo && event.pokemonId === "player",
      ),
    ).toBe(true);
  });
});

describe("Absentéisme (truant)", () => {
  function playerActions(engine: ReturnType<typeof setup>["engine"]) {
    return engine.getLegalActions(PlayerId.Player1);
  }

  it("locks moves on the next turn (moves stay allowed), then frees them the turn after", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup({ moveIds: ["tackle"], abilityId: "truant" }, {});

    const result = useMove(engine, "tackle");
    expect(abilityActivated(result.events, "truant")).toBe(true);
    expect(result.events.map((event) => event.type)).toContain(BattleEventType.RechargeStarted);

    endTurn(engine, "player", PlayerId.Player1);
    endTurnUntilActor(engine, state, "player");
    const loafing = playerActions(engine);
    expect(loafing.some((action) => action.kind === ActionKind.UseMove)).toBe(false);
    expect(loafing.some((action) => action.kind === ActionKind.Move)).toBe(true);

    endTurn(engine, "player", PlayerId.Player1);
    endTurnUntilActor(engine, state, "player");
    expect(playerActions(engine).some((action) => action.kind === ActionKind.UseMove)).toBe(true);
  });

  it("does not loaf for a holder without the ability", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup({ moveIds: ["tackle"], abilityId: "run-away" }, {});

    const result = useMove(engine, "tackle");
    expect(result.events.map((event) => event.type)).not.toContain(BattleEventType.RechargeStarted);

    endTurn(engine, "player", PlayerId.Player1);
    endTurnUntilActor(engine, state, "player");

    expect(playerActions(engine).some((action) => action.kind === ActionKind.UseMove)).toBe(true);
  });
});

describe("Garde Mystik (wonder-guard)", () => {
  it("blocks a neutral hit", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup(
      { moveIds: ["tackle"] },
      { abilityId: "wonder-guard", typeOverride: [PokemonType.Grass] },
    );

    const result = useMove(engine, "tackle");

    expect(damageTo(result.events, "foe")).toBe(0);
    expect(state.pokemon.get("foe")?.currentHp).toBe(300);
    expect(abilityActivated(result.events, "wonder-guard")).toBe(true);
  });

  it("lets a super-effective hit through", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup(
      { moveIds: ["ember"] },
      { abilityId: "wonder-guard", typeOverride: [PokemonType.Grass] },
    );

    const result = useMove(engine, "ember");

    expect(damageTo(result.events, "foe")).toBeGreaterThan(0);
    expect(state.pokemon.get("foe")?.currentHp).toBeLessThan(300);
    expect(abilityActivated(result.events, "wonder-guard")).toBe(false);
  });

  it("is ignored by a Brise Moule attacker", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine } = setup(
      { moveIds: ["tackle"], abilityId: "mold-breaker" },
      { abilityId: "wonder-guard", typeOverride: [PokemonType.Grass] },
    );

    const result = useMove(engine, "tackle");

    expect(damageTo(result.events, "foe")).toBeGreaterThan(0);
  });

  it("blocks a resisted hit too", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine } = setup(
      { moveIds: ["ember"] },
      { abilityId: "wonder-guard", typeOverride: [PokemonType.Water] },
    );

    const result = useMove(engine, "ember");

    expect(damageTo(result.events, "foe")).toBe(0);
  });
});

describe("Homochromie (color-change)", () => {
  it("takes the type of the move that hit it", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup(
      { moveIds: ["ember"] },
      { abilityId: "color-change", typeOverride: [PokemonType.Normal] },
    );

    const result = useMove(engine, "ember");

    expect(state.pokemon.get("foe")?.typeOverride).toEqual([PokemonType.Fire]);
    expect(typeChanges(result.events)).toContainEqual(
      expect.objectContaining({
        pokemonId: "foe",
        newTypes: [PokemonType.Fire],
        reason: "ability",
      }),
    );
    expect(abilityActivated(result.events, "color-change")).toBe(true);
  });

  it("announces the change once for a multi-hit move", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup(
      { moveIds: ["arm-thrust"] },
      { abilityId: "color-change", typeOverride: [PokemonType.Normal] },
    );

    const result = useMove(engine, "arm-thrust");

    const hits = result.events.filter(
      (event) => event.type === BattleEventType.DamageDealt && event.targetId === "foe",
    );
    expect(hits.length).toBeGreaterThan(1);
    expect(typeChanges(result.events)).toHaveLength(1);
    expect(state.pokemon.get("foe")?.typeOverride).toEqual([PokemonType.Fighting]);
  });

  it("does not change when the move type is already one of its types", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup(
      { moveIds: ["tackle"] },
      { abilityId: "color-change", typeOverride: [PokemonType.Normal] },
    );

    const result = useMove(engine, "tackle");

    expect(typeChanges(result.events)).toHaveLength(0);
    expect(state.pokemon.get("foe")?.typeOverride).toEqual([PokemonType.Normal]);
  });

  it("does not change when the hit KOs the holder", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup(
      { moveIds: ["ember"] },
      { abilityId: "color-change", typeOverride: [PokemonType.Normal], currentHp: 1 },
    );

    const result = useMove(engine, "ember");

    expect(typeChanges(result.events)).toHaveLength(0);
    expect(state.pokemon.get("foe")?.typeOverride).not.toEqual([PokemonType.Fire]);
  });
});

describe("Météo (forecast)", () => {
  function setupForecast() {
    return setup(
      { abilityId: "run-away", moveIds: ["tackle"] },
      { abilityId: "forecast", definitionId: "bulbasaur" },
    );
  }

  function nextPlayerTackle(
    engine: ReturnType<typeof setup>["engine"],
    state: ReturnType<typeof setup>["state"],
  ) {
    endTurn(engine, "player", PlayerId.Player1);
    endTurnUntilActor(engine, state, "player");
    return useMove(engine, "tackle");
  }

  it("turns Fire under Sun, then back to its species types without weather", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setupForecast();
    state.weather = Weather.Sun;
    state.weatherTurnsRemaining = 9;

    const sunny = useMove(engine, "tackle");

    expect(state.pokemon.get("foe")?.typeOverride).toEqual([PokemonType.Fire]);
    expect(typeChanges(sunny.events)).toContainEqual(
      expect.objectContaining({ newTypes: [PokemonType.Fire], reason: "ability" }),
    );
    expect(abilityActivated(sunny.events, "forecast")).toBe(true);

    state.weather = Weather.None;
    state.weatherTurnsRemaining = 0;
    const clear = nextPlayerTackle(engine, state);

    expect(typeChanges(clear.events)).toContainEqual(
      expect.objectContaining({
        newTypes: [PokemonType.Grass, PokemonType.Poison],
        reason: "ability",
      }),
    );
  });

  it("turns Water under Rain and Ice under Snow", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setupForecast();
    state.weather = Weather.Rain;
    state.weatherTurnsRemaining = 9;
    useMove(engine, "tackle");
    expect(state.pokemon.get("foe")?.typeOverride).toEqual([PokemonType.Water]);

    state.weather = Weather.Snow;
    nextPlayerTackle(engine, state);
    expect(state.pokemon.get("foe")?.typeOverride).toEqual([PokemonType.Ice]);
  });

  it("stays silent when the weather already matches its type", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setupForecast();
    state.weather = Weather.Sun;
    state.weatherTurnsRemaining = 9;
    useMove(engine, "tackle");

    const second = nextPlayerTackle(engine, state);

    expect(typeChanges(second.events)).toHaveLength(0);
  });
});
