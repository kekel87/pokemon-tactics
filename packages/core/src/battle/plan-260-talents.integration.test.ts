import { loadData } from "@pokemon-tactic/data";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { PlayerId } from "../enums/player-id";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { Weather } from "../enums/weather";
import {
  buildMoveTestEngine,
  damageTo,
  endTurnUntilActor,
  MockPokemon,
  playMove,
  setupMove,
} from "../testing";
import { AbilityChangeReason, type BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import { applyAbilityChange } from "./handlers/ability-manip/apply-ability-change";

function build(
  playerOverrides: Partial<PokemonInstance>,
  foeOverrides: Partial<PokemonInstance>,
  extra: PokemonInstance[] = [],
) {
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
  return buildMoveTestEngine([player, foe, ...extra]);
}

function useMove(engine: ReturnType<typeof build>["engine"], moveId: string) {
  return engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "player",
    moveId,
    targetPosition: { x: 3, y: 2 },
  });
}

function endPlayerTurn(engine: ReturnType<typeof build>["engine"]) {
  return engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.EndTurn,
    pokemonId: "player",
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

function ally(position: { x: number; y: number }, abilityId: string): PokemonInstance {
  return MockPokemon.fresh(MockPokemon.base, {
    id: "ally",
    playerId: PlayerId.Player1,
    position,
    abilityId,
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Alerte Neige (snow-warning)", () => {
  it("summons a 5-turn snow at battle start", () => {
    const { state } = build({ abilityId: "snow-warning" }, { position: { x: 5, y: 5 } });

    expect(state.weather).toBe(Weather.Snow);
    expect(state.weatherTurnsRemaining).toBe(5);
  });
});

describe("Motorisé (motor-drive)", () => {
  it("absorbs an Electric move and raises Speed by one stage", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = build(
      { moveIds: ["thunder-shock"] },
      { abilityId: "motor-drive", currentHp: 300 },
    );

    const result = useMove(engine, "thunder-shock");

    expect(damageTo(result.events, "foe")).toBe(0);
    expect(state.pokemon.get("foe")?.statStages[StatName.Speed]).toBe(1);
    expect(abilityActivated(result.events, "motor-drive")).toBe(true);
  });

  it("lets a non-Electric move through", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine } = build({ moveIds: ["tackle"] }, { abilityId: "motor-drive" });

    expect(damageTo(useMove(engine, "tackle").events, "foe")).toBeGreaterThan(0);
  });
});

describe("Mauvais Rêve (bad-dreams)", () => {
  it("drains 1/8 max HP from a sleeping foe within two tiles at the end of the holder's turn", () => {
    const { engine, state } = build(
      { abilityId: "bad-dreams" },
      { statusEffects: [{ type: StatusType.Asleep, remainingTurns: 3 }] },
    );

    const result = endPlayerTurn(engine);

    expect(state.pokemon.get("foe")?.currentHp).toBe(300 - Math.floor(300 / 8));
    expect(abilityActivated(result.events, "bad-dreams")).toBe(true);
  });

  it("spares an awake foe", () => {
    const { engine, state } = build({ abilityId: "bad-dreams" }, {});

    endPlayerTurn(engine);

    expect(state.pokemon.get("foe")?.currentHp).toBe(300);
  });

  it("spares a sleeping foe three tiles away", () => {
    const { engine, state } = build(
      { abilityId: "bad-dreams" },
      { position: { x: 5, y: 2 }, statusEffects: [{ type: StatusType.Asleep, remainingTurns: 3 }] },
    );

    endPlayerTurn(engine);

    expect(state.pokemon.get("foe")?.currentHp).toBe(300);
  });

  it("knocks out a sleeping foe with little HP left", () => {
    const { engine, state } = build(
      { abilityId: "bad-dreams" },
      { currentHp: 5, statusEffects: [{ type: StatusType.Asleep, remainingTurns: 3 }] },
    );

    const result = endPlayerTurn(engine);

    expect(state.pokemon.get("foe")?.currentHp).toBe(0);
    expect(result.events.some((event) => event.type === BattleEventType.PokemonKo)).toBe(true);
    expect(result.events.some((event) => event.type === BattleEventType.BattleEnded)).toBe(true);
  });
});

describe("Don Floral (flower-gift)", () => {
  function damage(
    moveId: string,
    weather: Weather,
    allyAbility: string,
    allyPosition = { x: 2, y: 4 },
    target: "foe-holder" | "plain" = "plain",
  ): number {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = build(
      { moveIds: [moveId] },
      target === "foe-holder" ? { abilityId: "flower-gift" } : {},
      [ally(allyPosition, allyAbility)],
    );
    state.weather = weather;
    state.weatherTurnsRemaining = 5;
    const dealt = damageTo(useMove(engine, moveId).events, "foe");
    vi.restoreAllMocks();
    return dealt;
  }

  it("boosts an ally's physical move ×1.5 under sun", () => {
    const boosted = damage("tackle", Weather.Sun, "flower-gift");
    const plain = damage("tackle", Weather.Sun, "run-away");

    expect(boosted).toBe(Math.floor(plain * 1.5));
  });

  it("does nothing without sun", () => {
    expect(damage("tackle", Weather.None, "flower-gift")).toBe(
      damage("tackle", Weather.None, "run-away"),
    );
  });

  it("does nothing for an ally three tiles away", () => {
    expect(damage("tackle", Weather.Sun, "flower-gift", { x: 2, y: 5 })).toBe(
      damage("tackle", Weather.Sun, "run-away", { x: 2, y: 5 }),
    );
  });

  it("cuts special damage taken by the holder under sun", () => {
    const cut = damage("thunder-shock", Weather.Sun, "run-away", { x: 0, y: 5 }, "foe-holder");
    const plain = damage("thunder-shock", Weather.Sun, "run-away", { x: 0, y: 5 });

    expect(cut).toBe(Math.max(1, Math.floor(plain / 1.5)));
  });
});

describe("Début Calme (slow-start)", () => {
  it("halves the holder's physical damage during its first five turns", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const slow = build({ moveIds: ["tackle"], abilityId: "slow-start" }, {});
    const slowDamage = damageTo(useMove(slow.engine, "tackle").events, "foe");
    const plain = build({ moveIds: ["tackle"], abilityId: "run-away" }, {});
    const plainDamage = damageTo(useMove(plain.engine, "tackle").events, "foe");

    expect(slowDamage).toBe(Math.floor(plainDamage * 0.5));
  });

  it("halves Speed, then wakes up after five of the holder's turns", () => {
    const { engine, state } = build({ moveIds: ["tackle"], abilityId: "slow-start" }, {});
    const holder = state.pokemon.get("player");
    if (!holder) {
      throw new Error("missing holder");
    }

    const ownSpeed = holder.combatStats.speed;
    expect(engine.getDisplaySpeed(holder)).toBe(Math.floor(ownSpeed / 2));

    let woke = false;
    for (let turn = 0; turn < 5; turn++) {
      endTurnUntilActor(engine, state, "player");
      woke = abilityActivated(endPlayerTurn(engine).events, "slow-start") || woke;
    }

    expect(woke).toBe(true);
    expect(holder.abilityTurnCounter).toBe(5);
    expect(engine.getDisplaySpeed(holder)).toBe(ownSpeed);
  });

  it("starts its five turns over when the talent is given back", () => {
    const holder = MockPokemon.fresh(MockPokemon.base, {
      abilityId: "slow-start",
      abilityTurnCounter: 5,
    });
    applyAbilityChange(holder, undefined, AbilityChangeReason.GastroAcid);
    applyAbilityChange(holder, "slow-start", AbilityChangeReason.RolePlay);

    expect(holder.abilityTurnCounter ?? 0).toBe(0);
  });

  it("starts them over when Gaz Inhibiteur lifts, not before", () => {
    const slow = { abilityId: "slow-start", abilityTurnCounter: 5 };
    const foe = { abilityId: "neutralizing-gas", currentHp: 1 };
    const speedOf = ({ engine, state }: ReturnType<typeof setupMove>) => {
      const caster = state.pokemon.get("caster");
      return caster ? engine.getDisplaySpeed(caster) : 0;
    };
    const ownSpeed = speedOf(setupMove("tackle", { caster: slow }));

    expect(speedOf(setupMove("tackle", { caster: slow, foe }))).toBe(ownSpeed);
    expect(speedOf(playMove("tackle", { caster: slow, foe }))).toBe(Math.floor(ownSpeed / 2));
  });
});

describe("Multi-Type (multitype)", () => {
  it("is a known ability that changes nothing on its own", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const multitype = build({ moveIds: ["tackle"], abilityId: "multitype" }, {});
    const plain = build({ moveIds: ["tackle"], abilityId: "run-away" }, {});

    expect(loadData().abilityRegistry.get("multitype")).toBeDefined();
    expect(damageTo(useMove(multitype.engine, "tackle").events, "foe")).toBe(
      damageTo(useMove(plain.engine, "tackle").events, "foe"),
    );
  });
});
