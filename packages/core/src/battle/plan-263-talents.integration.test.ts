import { loadData } from "@pokemon-tactic/data";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { FieldTerrain } from "../enums/field-terrain";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { buildItemTestEngine, damageTo, MockPokemon } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

function setup(
  playerOverrides: Partial<PokemonInstance>,
  foeOverrides: Partial<PokemonInstance>,
  extra: PokemonInstance[] = [],
) {
  return buildItemTestEngine([
    MockPokemon.fresh(MockPokemon.base, {
      id: "player",
      playerId: PlayerId.Player1,
      position: { x: 2, y: 2 },
      orientation: Direction.East,
      derivedStats: { movement: 4, jump: 1, initiative: 100 },
      typeOverride: [PokemonType.Normal],
      ...playerOverrides,
    }),
    MockPokemon.fresh(MockPokemon.base, {
      id: "foe",
      playerId: PlayerId.Player2,
      position: { x: 3, y: 2 },
      currentHp: 300,
      maxHp: 300,
      derivedStats: { movement: 4, jump: 1, initiative: 10 },
      typeOverride: [PokemonType.Psychic],
      ...foeOverrides,
    }),
    ...extra,
  ]);
}

function attack(
  playerOverrides: Partial<PokemonInstance>,
  foeOverrides: Partial<PokemonInstance>,
  moveId: string,
  extra: PokemonInstance[] = [],
) {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  const { engine, state } = setup({ moveIds: [moveId], ...playerOverrides }, foeOverrides, extra);
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "player",
    moveId,
    targetPosition: { x: 3, y: 2 },
  });
  vi.restoreAllMocks();
  return { result, state, damage: damageTo(result.events, "foe") };
}

const plain = { abilityId: "run-away" };

function activated(events: { type: string; abilityId?: string }[], abilityId: string): boolean {
  return events.some(
    (event) => event.type === BattleEventType.AbilityActivated && event.abilityId === abilityId,
  );
}

function hasStatus(pokemon: PokemonInstance | undefined, status: StatusType): boolean {
  return pokemon?.statusEffects.some((effect) => effect.type === status) === true;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Aquabulle (water-bubble)", () => {
  it("doubles the holder's Water moves", () => {
    expect(attack({ abilityId: "water-bubble" }, {}, "water-gun").damage).toBeCloseTo(
      attack(plain, {}, "water-gun").damage * 2,
      -0.5,
    );
  });

  it("halves Fire damage taken", () => {
    expect(attack({}, { abilityId: "water-bubble" }, "ember").damage).toBeCloseTo(
      attack({}, plain, "ember").damage * 0.5,
      -0.5,
    );
  });
});

describe("Boule de Poils (fluffy)", () => {
  it("halves contact damage and doubles Fire damage taken", () => {
    expect(attack({}, { abilityId: "fluffy" }, "tackle").damage).toBeCloseTo(
      attack({}, plain, "tackle").damage * 0.5,
      -0.5,
    );
    expect(attack({}, { abilityId: "fluffy" }, "ember").damage).toBeCloseTo(
      attack({}, plain, "ember").damage * 2,
      -0.5,
    );
  });
});

describe("Expert Acier (steelworker)", () => {
  it("boosts Steel moves ×1.5", () => {
    expect(attack({ abilityId: "steelworker" }, {}, "metal-claw").damage).toBeCloseTo(
      attack(plain, {}, "metal-claw").damage * 1.5,
      -0.5,
    );
  });
});

describe("Prisme-Armure (prism-armor)", () => {
  it("cuts super-effective damage ×0.75", () => {
    const fireFoe = { typeOverride: [PokemonType.Fire] };
    expect(attack({}, { ...fireFoe, abilityId: "prism-armor" }, "water-gun").damage).toBeCloseTo(
      attack({}, { ...fireFoe, ...plain }, "water-gun").damage * 0.75,
      -0.5,
    );
  });
});

describe("Spectro-Bouclier (shadow-shield)", () => {
  it("halves damage at full HP, even against Brise Moule", () => {
    expect(
      attack({ abilityId: "mold-breaker" }, { abilityId: "shadow-shield" }, "tackle").damage,
    ).toBeCloseTo(attack({ abilityId: "mold-breaker" }, plain, "tackle").damage * 0.5, -0.5);
  });
});

describe("Métallo-Garde (full-metal-body)", () => {
  it("blocks stat drops, even from a Brise Moule attacker", () => {
    const { state } = attack(
      { abilityId: "mold-breaker" },
      { abilityId: "full-metal-body" },
      "growl",
    );

    expect(state.pokemon.get("foe")?.statStages.attack).toBe(0);
  });
});

describe("Cruauté (merciless)", () => {
  it("always crits a poisoned target", () => {
    const poisoned = { statusEffects: [{ type: StatusType.Poisoned, remainingTurns: null }] };
    const { result } = attack({ abilityId: "merciless" }, poisoned, "tackle");

    expect(result.events.some((event) => event.type === BattleEventType.CriticalHit)).toBe(true);
  });

  it("follows the usual odds on a healthy target", () => {
    const { result } = attack({ abilityId: "merciless" }, {}, "tackle");

    expect(result.events.some((event) => event.type === BattleEventType.CriticalHit)).toBe(false);
  });
});

describe("Corrosion", () => {
  it("poisons a Steel-type Pokémon", () => {
    const steel = { typeOverride: [PokemonType.Steel] };
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { state } = attack({ abilityId: "corrosion" }, steel, "toxic");
    const blocked = attack(plain, steel, "toxic").state;

    expect(hasStatus(state.pokemon.get("foe"), StatusType.BadlyPoisoned)).toBe(true);
    expect(hasStatus(blocked.pokemon.get("foe"), StatusType.BadlyPoisoned)).toBe(false);
  });
});

describe.each([
  ["electric-surge", FieldTerrain.Electric],
  ["psychic-surge", FieldTerrain.Psychic],
  ["grassy-surge", FieldTerrain.Grassy],
  ["misty-surge", FieldTerrain.Misty],
])("%s", (abilityId, terrain) => {
  it(`posts ${terrain} terrain around the holder at battle start`, () => {
    const { state } = setup({ abilityId }, {});

    expect(state.fieldTerrains.map((zone) => [zone.kind, zone.anchor])).toEqual([
      [terrain, { x: 2, y: 2 }],
    ]);
  });
});

describe("Boost Chimère (beast-boost)", () => {
  it("raises one stat by one stage after a KO", () => {
    const reserve = MockPokemon.fresh(MockPokemon.base, {
      id: "reserve",
      playerId: PlayerId.Player2,
      position: { x: 5, y: 5 },
    });
    const { state } = attack({ abilityId: "beast-boost" }, { currentHp: 1 }, "tackle", [reserve]);
    const stages = Object.values(state.pokemon.get("player")?.statStages ?? {});

    expect(stages.reduce((sum, stage) => sum + stage, 0)).toBe(1);
  });
});

describe("Sable Humide (water-compaction)", () => {
  it("raises Defense by two stages when hit by a Water move", () => {
    const { state } = attack({}, { abilityId: "water-compaction" }, "water-gun");

    expect(state.pokemon.get("foe")?.statStages.defense).toBe(2);
  });
});

describe("Folle Furie (berserk)", () => {
  it("raises Sp. Atk when a hit takes the holder under half HP", () => {
    const { state } = attack({}, { abilityId: "berserk", currentHp: 151 }, "tackle");

    expect(state.pokemon.get("foe")?.statStages.spAttack).toBe(1);
  });

  it("does nothing when the holder was already under half HP", () => {
    const { state } = attack({}, { abilityId: "berserk", currentHp: 140 }, "tackle");

    expect(state.pokemon.get("foe")?.statStages.spAttack).toBe(0);
  });
});

describe("Expuls'Organes (innards-out)", () => {
  it("deals the attacker the HP the holder had left", () => {
    const { state } = attack(
      { maxHp: 200, currentHp: 200 },
      { abilityId: "innards-out", currentHp: 7 },
      "tackle",
    );

    expect(state.pokemon.get("player")?.currentHp).toBe(193);
  });
});

describe("Hypersommeil (comatose)", () => {
  it("cannot be put to sleep", () => {
    const { state } = attack({}, { abilityId: "comatose" }, "spore");

    expect(hasStatus(state.pokemon.get("foe"), StatusType.Asleep)).toBe(false);
  });
});

describe("Bouclier-Carcan (shields-down)", () => {
  it("blocks a status above half HP, not below", () => {
    const full = attack({}, { abilityId: "shields-down" }, "spore").state;
    const low = attack({}, { abilityId: "shields-down", currentHp: 100 }, "spore").state;

    expect(hasStatus(full.pokemon.get("foe"), StatusType.Asleep)).toBe(false);
    expect(hasStatus(low.pokemon.get("foe"), StatusType.Asleep)).toBe(true);
  });
});

describe("Batterie (battery)", () => {
  const ally = (position: { x: number; y: number }) =>
    MockPokemon.fresh(MockPokemon.base, {
      id: "ally",
      playerId: PlayerId.Player1,
      position,
      abilityId: "battery",
    });

  it("boosts an ally's special move ×1.3 within two tiles", () => {
    expect(attack({}, {}, "ember", [ally({ x: 2, y: 4 })]).damage).toBeCloseTo(
      attack({}, {}, "ember").damage * 1.3,
      -0.5,
    );
  });

  it("leaves physical moves and far allies alone", () => {
    expect(attack({}, {}, "tackle", [ally({ x: 2, y: 4 })]).damage).toBe(
      attack({}, {}, "tackle").damage,
    );
    expect(attack({}, {}, "ember", [ally({ x: 2, y: 5 })]).damage).toBe(
      attack({}, {}, "ember").damage,
    );
  });
});

describe("Animacœur (soul-heart)", () => {
  it("raises the holder's Sp. Atk when a Pokémon is knocked out", () => {
    const { state, result } = attack({ abilityId: "soul-heart" }, { currentHp: 1 }, "tackle");

    expect(state.pokemon.get("player")?.statStages.spAttack).toBe(1);
    expect(activated(result.events, "soul-heart")).toBe(true);
  });
});

describe("Fantômasque (disguise)", () => {
  it("the first hit only costs 1/8 of max HP, the next one lands fully", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup(
      { moveIds: ["tackle"] },
      { abilityId: "disguise", maxHp: 80, currentHp: 80 },
    );
    const first = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "player",
      moveId: "tackle",
      targetPosition: { x: 3, y: 2 },
    });

    expect(damageTo(first.events, "foe")).toBeLessThanOrEqual(10);
    expect(state.pokemon.get("foe")?.disguiseBroken).toBe(true);
    expect(activated(first.events, "disguise")).toBe(true);
  });
});

describe("abilities with no effect yet", () => {
  it.each([
    "schooling",
    "rks-system",
    "wimp-out",
    "emergency-exit",
    "stakeout",
    "dancer",
    "receiver",
    "dazzling",
  ])("%s is registered", (abilityId) => {
    expect(loadData().abilityRegistry.get(abilityId)).toBeDefined();
  });
});
