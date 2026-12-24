import { loadData } from "@pokemon-tactic/data";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { DefensiveKind } from "../enums/defensive-kind";
import { Direction } from "../enums/direction";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { Weather } from "../enums/weather";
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
      abilityId: "run-away",
      ...playerOverrides,
    }),
    MockPokemon.fresh(MockPokemon.base, {
      id: "foe",
      playerId: PlayerId.Player2,
      position: { x: 3, y: 2 },
      orientation: Direction.West,
      currentHp: 300,
      maxHp: 300,
      derivedStats: { movement: 4, jump: 1, initiative: 10 },
      typeOverride: [PokemonType.Psychic],
      abilityId: "run-away",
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

function ally(abilityId: string, position: { x: number; y: number }) {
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

describe("Turbine (steam-engine)", () => {
  it("maxes Speed when hit by a Fire move", () => {
    const { state } = attack({}, { abilityId: "steam-engine" }, "ember");

    expect(state.pokemon.get("foe")?.statStages.speed).toBe(6);
  });

  it("ignores other types", () => {
    const { state } = attack({}, { abilityId: "steam-engine" }, "tackle");

    expect(state.pokemon.get("foe")?.statStages.speed).toBe(0);
  });
});

describe("Effilochage (cotton-down)", () => {
  it("lowers the Speed of every other Pokémon within two tiles", () => {
    const { state } = attack({}, { abilityId: "cotton-down" }, "tackle", [
      ally("run-away", { x: 3, y: 4 }),
    ]);

    expect(state.pokemon.get("player")?.statStages.speed).toBe(-1);
    expect(state.pokemon.get("ally")?.statStages.speed).toBe(-1);
    expect(state.pokemon.get("foe")?.statStages.speed).toBe(0);
  });

  it("spares a Grass-type Pokémon shielded by an allied Flora-Voile", () => {
    const { state } = attack(
      { typeOverride: undefined, definitionId: "bulbasaur" },
      { abilityId: "cotton-down" },
      "tackle",
      [ally("flower-veil", { x: 2, y: 3 })],
    );

    expect(state.pokemon.get("player")?.statStages.speed).toBe(0);
  });

  it("does not wake the Acharné of the holder's own ally", () => {
    const holderAlly = MockPokemon.fresh(MockPokemon.base, {
      id: "holder-ally",
      playerId: PlayerId.Player2,
      position: { x: 4, y: 2 },
      abilityId: "defiant",
    });
    const { state } = attack({}, { abilityId: "cotton-down" }, "tackle", [holderAlly]);

    expect(state.pokemon.get("holder-ally")?.statStages.speed).toBe(-1);
    expect(state.pokemon.get("holder-ally")?.statStages.attack).toBe(0);
  });

  it("is stopped by Corps Sain", () => {
    const { state } = attack({ abilityId: "clear-body" }, { abilityId: "cotton-down" }, "tackle");

    expect(state.pokemon.get("player")?.statStages.speed).toBe(0);
  });
});

describe("Expul'Sable (sand-spit)", () => {
  it("whips up a sandstorm when hit", () => {
    const { state } = attack({}, { abilityId: "sand-spit" }, "tackle");

    expect(state.weather).toBe(Weather.Sandstorm);
  });
});

describe("Âme Vagabonde (wandering-spirit)", () => {
  it("swaps abilities on a contact hit", () => {
    const { state } = attack({ abilityId: "blaze" }, { abilityId: "wandering-spirit" }, "tackle");

    expect(state.pokemon.get("player")?.abilityIdOverride).toBe("wandering-spirit");
    expect(state.pokemon.get("foe")?.abilityIdOverride).toBe("blaze");
  });

  it("keeps abilities on a non-contact hit", () => {
    const { state } = attack({ abilityId: "blaze" }, { abilityId: "wandering-spirit" }, "ember");

    expect(state.pokemon.get("player")?.abilityIdOverride).toBeUndefined();
  });
});

describe.each([
  ["chilling-neigh", "attack"],
  ["grim-neigh", "spAttack"],
] as const)("%s", (abilityId, stat) => {
  it(`raises ${stat} after a KO`, () => {
    const reserve = MockPokemon.fresh(MockPokemon.base, {
      id: "reserve",
      playerId: PlayerId.Player2,
      position: { x: 5, y: 5 },
    });
    const { state } = attack({ abilityId }, { currentHp: 1 }, "tackle", [reserve]);

    expect(state.pokemon.get("player")?.statStages[stat]).toBe(1);
  });
});

describe("type boosters", () => {
  it.each([
    ["dragons-maw", "dragon-pulse", 1.5],
    ["transistor", "thunderbolt", 1.3],
  ] as const)("%s boosts its type ×%s", (abilityId, moveId, multiplier) => {
    expect(attack({ abilityId }, {}, moveId).damage).toBeCloseTo(
      attack({}, {}, moveId).damage * multiplier,
      -0.5,
    );
  });
});

describe("Punk Rock (punk-rock)", () => {
  it("boosts its sound moves ×1.3 and halves sound damage taken", () => {
    expect(attack({ abilityId: "punk-rock" }, {}, "boomburst").damage).toBeCloseTo(
      attack({}, {}, "boomburst").damage * 1.3,
      -0.5,
    );
    expect(attack({}, { abilityId: "punk-rock" }, "boomburst").damage).toBeCloseTo(
      attack({}, {}, "boomburst").damage * 0.5,
      -0.5,
    );
  });
});

describe("Lame Indomptable, Égide Inflexible", () => {
  it("raise Attack or Defense at battle start", () => {
    const { state } = setup({ abilityId: "intrepid-sword" }, { abilityId: "dauntless-shield" });

    expect(state.pokemon.get("player")?.statStages.attack).toBe(1);
    expect(state.pokemon.get("foe")?.statStages.defense).toBe(1);
  });
});

describe("Poing Invisible (unseen-fist)", () => {
  function hitProtected(abilityId: string, moveId: string): number {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = setup({ abilityId, moveIds: [moveId] }, {});
    const foe = state.pokemon.get("foe");
    if (foe) {
      foe.activeDefense = { kind: DefensiveKind.Protect, appliedAtAction: 0 };
    }
    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "player",
      moveId,
      targetPosition: { x: 3, y: 2 },
    });
    return damageTo(result.events, "foe");
  }

  it("hits through Abri with a contact move, for a quarter of the damage", () => {
    const whole = attack({ abilityId: "unseen-fist" }, {}, "tackle").damage;
    const share = hitProtected("unseen-fist", "tackle");
    expect(share).toBeGreaterThan(0);
    expect(Math.abs(share - whole / 4)).toBeLessThanOrEqual(1);
    expect(hitProtected("run-away", "tackle")).toBe(0);
  });

  it("is still blocked with a non-contact move", () => {
    expect(hitProtected("unseen-fist", "ember")).toBe(0);
  });
});

describe("Cercle d'Énergie (power-spot)", () => {
  it("boosts an adjacent ally's move ×1.3, not a farther one", () => {
    const base = attack({}, {}, "tackle").damage;

    expect(attack({}, {}, "tackle", [ally("power-spot", { x: 2, y: 3 })]).damage).toBeCloseTo(
      base * 1.3,
      -0.5,
    );
    expect(attack({}, {}, "tackle", [ally("power-spot", { x: 2, y: 4 })]).damage).toBe(base);
  });
});

describe("Boost Acier (steely-spirit)", () => {
  it("boosts the Steel moves of the holder and its allies ×1.5", () => {
    const base = attack({}, {}, "flash-cannon").damage;

    expect(attack({ abilityId: "steely-spirit" }, {}, "flash-cannon").damage).toBeCloseTo(
      base * 1.5,
      -0.5,
    );
    expect(
      attack({}, {}, "flash-cannon", [ally("steely-spirit", { x: 2, y: 4 })]).damage,
    ).toBeCloseTo(base * 1.5, -0.5);
  });
});

describe("Tête de Gel (ice-face)", () => {
  it("takes no damage from the first physical hit, then breaks", () => {
    const { damage, state, result } = attack({}, { abilityId: "ice-face" }, "tackle");

    expect(damage).toBe(0);
    expect(state.pokemon.get("foe")?.iceFaceBroken).toBe(true);
    expect(
      result.events.some(
        (event) =>
          event.type === BattleEventType.AbilityActivated && event.abilityId === "ice-face",
      ),
    ).toBe(true);
  });

  it("does not block a special hit", () => {
    expect(attack({}, { abilityId: "ice-face" }, "ember").damage).toBeGreaterThan(0);
  });
});

describe("abilities with no effect yet", () => {
  it.each(["hunger-switch", "gulp-missile", "ball-fetch"])("%s is registered", (id) => {
    expect(loadData().abilityRegistry.get(id)).toBeDefined();
  });
});
