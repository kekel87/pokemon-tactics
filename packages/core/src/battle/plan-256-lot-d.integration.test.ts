import { loadData } from "@pokemon-tactic/data";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { Weather } from "../enums/weather";
import { buildItemTestEngine, buildMoveTestEngine, MockPokemon } from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveCritChance } from "./crit-chance";
import { effectiveWeight } from "./effective-weight";

const FOE_POSITION = { x: 3, y: 2 };

function player(overrides: Partial<PokemonInstance>): PokemonInstance {
  return MockPokemon.fresh(MockPokemon.base, {
    id: "player",
    playerId: PlayerId.Player1,
    position: { x: 2, y: 2 },
    orientation: Direction.East,
    derivedStats: { movement: 4, jump: 1, initiative: 100 },
    ...overrides,
  });
}

function foe(overrides: Partial<PokemonInstance>): PokemonInstance {
  return MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: FOE_POSITION,
    currentHp: 300,
    maxHp: 300,
    derivedStats: { movement: 4, jump: 1, initiative: 10 },
    ...overrides,
  });
}

function setup(playerOverrides: Partial<PokemonInstance>, foeOverrides: Partial<PokemonInstance>) {
  return buildMoveTestEngine([player(playerOverrides), foe(foeOverrides)]);
}

function useMove(
  engine: ReturnType<typeof setup>["engine"],
  moveId: string,
  targetPosition = FOE_POSITION,
): BattleEvent[] {
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "player",
    moveId,
    targetPosition,
  });
  expect(result.success).toBe(true);
  return result.events;
}

function endTurn(engine: ReturnType<typeof setup>["engine"]): BattleEvent[] {
  return engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.EndTurn,
    pokemonId: "player",
    direction: Direction.East,
  }).events;
}

function abilityActivated(events: BattleEvent[], abilityId: string): boolean {
  return events.some(
    (event) => event.type === BattleEventType.AbilityActivated && event.abilityId === abilityId,
  );
}

function damageTo(events: BattleEvent[], targetId: string): number {
  let total = 0;
  for (const event of events) {
    if (event.type === BattleEventType.DamageDealt && event.targetId === targetId) {
      total += event.amount;
    }
  }
  return total;
}

function isParalyzed(pokemon: PokemonInstance | undefined): boolean {
  return pokemon?.statusEffects.some((status) => status.type === StatusType.Paralyzed) ?? false;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Herbivore (sap-sipper)", () => {
  it("takes no damage from a Grass move and raises its Attack instead", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup({ moveIds: ["vine-whip"] }, { abilityId: "sap-sipper" });

    const events = useMove(engine, "vine-whip");

    expect(state.pokemon.get("foe")?.currentHp).toBe(300);
    expect(state.pokemon.get("foe")?.statStages[StatName.Attack]).toBe(1);
    expect(abilityActivated(events, "sap-sipper")).toBe(true);
  });

  it("is ignored by a Brise Moule attacker", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup(
      { moveIds: ["vine-whip"], abilityId: "mold-breaker" },
      { abilityId: "sap-sipper" },
    );

    useMove(engine, "vine-whip");

    expect(state.pokemon.get("foe")?.currentHp).toBeLessThan(300);
    expect(state.pokemon.get("foe")?.statStages[StatName.Attack]).toBe(0);
  });
});

describe("Chanceux (super-luck)", () => {
  it("adds one crit stage: 1/8 instead of 1/24", () => {
    const data = loadData();
    const tackle = data.moves.find((move) => move.id === "tackle");
    if (tackle === undefined) {
      throw new Error("tackle missing");
    }
    const lucky = player({ abilityId: "super-luck" });
    const plain = player({ abilityId: "run-away" });
    const target = foe({});

    expect(effectiveCritChance(lucky, target, tackle, undefined, data.abilityRegistry)).toBe(1 / 8);
    expect(effectiveCritChance(plain, target, tackle, undefined, data.abilityRegistry)).toBe(
      1 / 24,
    );
  });
});

describe("Lunatique (moody)", () => {
  it("raises one stat by 2 and lowers another by 1 at the end of the holder's turn", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { engine, state } = setup({ abilityId: "moody" }, { position: { x: 5, y: 5 } });

    const events = endTurn(engine);

    expect(state.pokemon.get("player")?.statStages[StatName.Attack]).toBe(2);
    expect(state.pokemon.get("player")?.statStages[StatName.Defense]).toBe(-1);
    expect(abilityActivated(events, "moody")).toBe(true);
  });

  it("never picks a stat already at +6 to raise", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { engine, state } = setup({ abilityId: "moody" }, { position: { x: 5, y: 5 } });
    const holder = state.pokemon.get("player");
    if (holder !== undefined) {
      holder.statStages[StatName.Attack] = 6;
    }

    endTurn(engine);

    expect(state.pokemon.get("player")?.statStages[StatName.Attack]).toBe(5);
    expect(state.pokemon.get("player")?.statStages[StatName.Defense]).toBe(2);
  });
});

describe("Miroir Magik (magic-bounce)", () => {
  it("sends Cage-Éclair back at its caster", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { engine, state } = setup({ moveIds: ["thunder-wave"] }, { abilityId: "magic-bounce" });

    const events = useMove(engine, "thunder-wave");

    expect(isParalyzed(state.pokemon.get("foe"))).toBe(false);
    expect(isParalyzed(state.pokemon.get("player"))).toBe(true);
    expect(abilityActivated(events, "magic-bounce")).toBe(true);
  });

  it("does not bounce a trap aimed at the holder's tile: one trap, under the holder", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { engine, state } = setup({ moveIds: ["spikes"] }, { abilityId: "magic-bounce" });

    const events = useMove(engine, "spikes");

    expect(state.entryHazards).toEqual([
      expect.objectContaining({ tile: FOE_POSITION, layers: 1 }),
    ]);
    expect(abilityActivated(events, "magic-bounce")).toBe(false);
  });

  it("is ignored by a Brise Moule attacker", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { engine, state } = setup(
      { moveIds: ["thunder-wave"], abilityId: "mold-breaker" },
      { abilityId: "magic-bounce" },
    );

    useMove(engine, "thunder-wave");

    expect(isParalyzed(state.pokemon.get("foe"))).toBe(true);
    expect(isParalyzed(state.pokemon.get("player"))).toBe(false);
  });
});

describe("Plus", () => {
  function emberDamage(allyPosition: { x: number; y: number }): number {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const ally = MockPokemon.fresh(MockPokemon.base, {
      id: "ally",
      playerId: PlayerId.Player1,
      position: allyPosition,
      abilityId: "plus",
    });
    const { engine } = buildMoveTestEngine([
      player({ moveIds: ["ember"], abilityId: "plus" }),
      foe({}),
      ally,
    ]);
    return damageTo(useMove(engine, "ember"), "foe");
  }

  it("boosts special moves ×1.5 with a Plus ally within 2 tiles, not beyond", () => {
    const boosted = emberDamage({ x: 2, y: 4 });
    vi.restoreAllMocks();
    const plain = emberDamage({ x: 0, y: 5 });

    expect(boosted).toBe(Math.floor(plain * 1.5));
  });
});

describe("Coloforce (huge-power)", () => {
  function tackleDamage(abilityId: string): number {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine } = setup({ moveIds: ["tackle"], abilityId }, {});
    const damage = damageTo(useMove(engine, "tackle"), "foe");
    vi.restoreAllMocks();
    return damage;
  }

  it("doubles the damage of physical moves", () => {
    const doubled = tackleDamage("huge-power");
    const plain = tackleDamage("run-away");

    expect(doubled).toBeGreaterThanOrEqual(plain * 2 - 1);
    expect(doubled).toBeLessThanOrEqual(plain * 2 + 1);
  });
});

describe("Contestation (contrary)", () => {
  it("turns an enemy's Groz'Yeux into a Defense boost", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { engine, state } = setup({ moveIds: ["leer"] }, { abilityId: "contrary" });

    useMove(engine, "leer");

    expect(state.pokemon.get("foe")?.statStages[StatName.Defense]).toBe(1);
  });

  it("turns the holder's own Danse Lames into an Attack drop", () => {
    const { engine, state } = setup(
      { moveIds: ["swords-dance"], abilityId: "contrary" },
      { position: { x: 5, y: 5 } },
    );

    useMove(engine, "swords-dance", { x: 2, y: 2 });

    expect(state.pokemon.get("player")?.statStages[StatName.Attack]).toBe(-2);
  });

  it("is ignored by a Brise Moule attacker", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { engine, state } = setup(
      { moveIds: ["leer"], abilityId: "mold-breaker" },
      { abilityId: "contrary" },
    );

    useMove(engine, "leer");

    expect(state.pokemon.get("foe")?.statStages[StatName.Defense]).toBe(-1);
  });
});

describe("Crachin (drizzle)", () => {
  it("summons a 5-turn rain at battle start", () => {
    const { state } = setup({ abilityId: "drizzle" }, { position: { x: 5, y: 5 } });

    expect(state.weather).toBe(Weather.Rain);
    expect(state.weatherTurnsRemaining).toBe(5);
  });
});

describe("Farceur (prankster)", () => {
  it("makes status moves cost 25% less CT, attacks unchanged", () => {
    const { engine: pranksterEngine } = setup(
      { moveIds: ["thunder-wave", "tackle"], abilityId: "prankster" },
      {},
    );
    const { engine: plainEngine } = setup({ moveIds: ["thunder-wave", "tackle"] }, {});

    expect(plainEngine.previewMoveCtCost("thunder-wave").base).toBe(700);
    expect(pranksterEngine.previewMoveCtCost("thunder-wave").base).toBe(525);
    expect(pranksterEngine.previewMoveCtCost("tackle").base).toBe(
      plainEngine.previewMoveCtCost("tackle").base,
    );
  });

  it("predicts the same discounted cost in the timeline", () => {
    const { engine: pranksterEngine } = setup(
      { moveIds: ["thunder-wave"], abilityId: "prankster" },
      {},
    );
    const { engine: plainEngine } = setup({ moveIds: ["thunder-wave"] }, {});

    const playerSlot = (engine: typeof plainEngine) =>
      engine
        .predictCtTimeline(6, "thunder-wave")
        .findIndex((entry, index) => index > 0 && entry.pokemonId === "player");

    expect(playerSlot(pranksterEngine)).toBeLessThanOrEqual(playerSlot(plainEngine));
  });

  it("has no effect on a Dark-type enemy", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { engine, state } = setup(
      { moveIds: ["thunder-wave"], abilityId: "prankster" },
      { typeOverride: [PokemonType.Dark] },
    );

    const events = useMove(engine, "thunder-wave");

    expect(isParalyzed(state.pokemon.get("foe"))).toBe(false);
    expect(
      events.some(
        (event) =>
          event.type === BattleEventType.DamageDealt &&
          event.targetId === "foe" &&
          event.effectiveness === 0,
      ),
    ).toBe(true);
  });

  it("lets the same move land on a Dark-type enemy without the talent", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { engine, state } = setup(
      { moveIds: ["thunder-wave"] },
      { typeOverride: [PokemonType.Dark] },
    );

    useMove(engine, "thunder-wave");

    expect(isParalyzed(state.pokemon.get("foe"))).toBe(true);
  });
});

describe("Light Metal (light-metal)", () => {
  it("halves the holder's weight", () => {
    expect(effectiveWeight(player({ abilityId: "light-metal", weight: 118 }))).toBe(59);
    expect(effectiveWeight(player({ abilityId: "run-away", weight: 118 }))).toBe(118);
  });
});

describe("Pickpocket", () => {
  it("steals the item of a contact attacker", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup(
      { moveIds: ["tackle"], heldItemId: HeldItemId.Leftovers },
      { abilityId: "pickpocket" },
    );

    const events = useMove(engine, "tackle");

    expect(state.pokemon.get("foe")?.heldItemId).toBe(HeldItemId.Leftovers);
    expect(state.pokemon.get("player")?.heldItemId).toBeUndefined();
    expect(abilityActivated(events, "pickpocket")).toBe(true);
  });

  it("does nothing against a non-contact move", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup(
      { moveIds: ["ember"], heldItemId: HeldItemId.Leftovers },
      { abilityId: "pickpocket" },
    );

    useMove(engine, "ember");

    expect(state.pokemon.get("player")?.heldItemId).toBe(HeldItemId.Leftovers);
  });
});

describe("Télépathe (telepathy)", () => {
  function earthquakeOnAlly(allyAbility: string) {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const ally = MockPokemon.fresh(MockPokemon.base, {
      id: "ally",
      playerId: PlayerId.Player1,
      position: { x: 2, y: 3 },
      abilityId: allyAbility,
    });
    const { engine, state } = buildMoveTestEngine([
      player({ moveIds: ["earthquake"] }),
      foe({}),
      ally,
    ]);
    const events = useMove(engine, "earthquake", { x: 2, y: 2 });
    return { events, state };
  }

  it("is not hit by an ally's zone, the enemy still is", () => {
    const { events, state } = earthquakeOnAlly("telepathy");

    expect(state.pokemon.get("ally")?.currentHp).toBe(100);
    expect(state.pokemon.get("foe")?.currentHp).toBeLessThan(300);
    expect(abilityActivated(events, "telepathy")).toBe(true);
  });

  it("an ally without the talent takes the hit", () => {
    const { state } = earthquakeOnAlly("run-away");

    expect(state.pokemon.get("ally")?.currentHp).toBeLessThan(100);
  });
});

describe("Vive Griffe (quick-claw)", () => {
  function endTurnWithClaw(roll: number) {
    vi.spyOn(Math, "random").mockReturnValue(roll);
    const { engine, state } = buildItemTestEngine([
      player({ heldItemId: HeldItemId.QuickClaw }),
      foe({ position: { x: 5, y: 5 } }),
    ]);
    const events = endTurn(engine);
    // Same Speed for both mons: the ticks that follow add the same CT to each, so the gap between
    // them measures what the holder paid for its turn, whatever the number of ticks.
    const snapshot = state.ctSnapshot ?? {};
    return { events, gap: (snapshot.player ?? 0) - (snapshot.foe ?? 0) };
  }

  it("halves the CT cost of the turn on a roll under 3/16 and shows the item", () => {
    const lucky = endTurnWithClaw(0);
    vi.restoreAllMocks();
    const unlucky = endTurnWithClaw(0.99);

    const activated = (events: BattleEvent[]) =>
      events.some(
        (event) =>
          event.type === BattleEventType.HeldItemActivated && event.itemId === HeldItemId.QuickClaw,
      );
    expect(activated(lucky.events)).toBe(true);
    expect(activated(unlucky.events)).toBe(false);
    expect(lucky.gap - unlucky.gap).toBe(350 / 2);
  });
});

describe("Baie Oran (oran-berry)", () => {
  it("restores 10 HP once the holder drops to half HP or less, and is consumed", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = buildItemTestEngine([
      player({ moveIds: ["tackle"] }),
      foe({ currentHp: 155, heldItemId: HeldItemId.OranBerry }),
    ]);

    const events = useMove(engine, "tackle");

    expect(
      events.some(
        (event) =>
          event.type === BattleEventType.HpRestored &&
          event.pokemonId === "foe" &&
          event.amount === 10,
      ),
    ).toBe(true);
    expect(state.pokemon.get("foe")?.heldItemId).toBeUndefined();
  });

  it("stays on a holder above half HP", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = buildItemTestEngine([
      player({ moveIds: ["tackle"] }),
      foe({ heldItemId: HeldItemId.OranBerry }),
    ]);

    useMove(engine, "tackle");

    expect(state.pokemon.get("foe")?.heldItemId).toBe(HeldItemId.OranBerry);
  });
});
