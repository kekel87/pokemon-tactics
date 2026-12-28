import { loadData } from "@pokemon-tactic/data";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { Direction } from "../enums/direction";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { FieldTerrain } from "../enums/field-terrain";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { TerrainType } from "../enums/terrain-type";
import { Weather } from "../enums/weather";
import { buildItemTestEngine, damageTo, MockPokemon } from "../testing";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";

const STRONG_ATTACK = { hp: 100, attack: 120, defense: 55, spAttack: 55, spDefense: 55, speed: 55 };
const STRONG_SP_DEFENSE = {
  hp: 100,
  attack: 55,
  defense: 55,
  spAttack: 55,
  spDefense: 120,
  speed: 55,
};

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
  options: {
    extra?: PokemonInstance[];
    roll?: number;
    prepare?: (state: BattleState) => void;
  } = {},
) {
  vi.spyOn(Math, "random").mockReturnValue(options.roll ?? 0.5);
  const { engine, state } = setup(
    { moveIds: [moveId], ...playerOverrides },
    foeOverrides,
    options.extra ?? [],
  );
  options.prepare?.(state);
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "player",
    moveId,
    targetPosition: { x: 3, y: 2 },
  });
  vi.restoreAllMocks();
  return { result, state, damage: damageTo(result.events, "foe") };
}

function sunny(state: BattleState): void {
  state.weather = Weather.Sun;
  state.weatherTurnsRemaining = 5;
}

function hasStatus(pokemon: PokemonInstance | undefined, status: StatusType): boolean {
  return pokemon?.statusEffects.some((effect) => effect.type === status) === true;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Paléosynthèse (protosynthesis)", () => {
  it("boosts the highest stat ×1.3 under sun only", () => {
    const holder = { abilityId: "protosynthesis", combatStats: STRONG_ATTACK };
    const plain = attack(holder, {}, "tackle").damage;

    expect(attack(holder, {}, "tackle", { prepare: sunny }).damage).toBeCloseTo(plain * 1.3, -0.5);
  });

  it("sleeps while Ciel Gris hides the sun", () => {
    const holder = { abilityId: "protosynthesis", combatStats: STRONG_ATTACK };
    const grey = { abilityId: "cloud-nine" };

    expect(attack(holder, grey, "tackle", { prepare: sunny }).damage).toBe(
      attack(holder, grey, "tackle").damage,
    );
  });

  it("also wakes with Énergie Booster", () => {
    const holder = { abilityId: "protosynthesis", combatStats: STRONG_ATTACK };
    const plain = attack(holder, {}, "tackle").damage;

    expect(attack({ ...holder, heldItemId: "booster-energy" }, {}, "tackle").damage).toBeCloseTo(
      plain * 1.3,
      -0.5,
    );
  });
});

describe("Charge Quantique (quark-drive)", () => {
  it("raises the defender's highest stat on Electric Terrain", () => {
    const holder = { abilityId: "quark-drive", combatStats: STRONG_SP_DEFENSE };
    const plain = attack({}, holder, "shadow-ball").damage;
    const onTerrain = attack({}, holder, "shadow-ball", {
      extra: [
        MockPokemon.fresh(MockPokemon.base, {
          id: "setter",
          playerId: PlayerId.Player2,
          position: { x: 4, y: 3 },
          abilityId: "electric-surge",
        }),
      ],
    }).damage;

    expect(onTerrain).toBeCloseTo(plain / 1.3, -0.5);
  });
});

describe("Fléaux", () => {
  const holder = (abilityId: string) =>
    MockPokemon.fresh(MockPokemon.base, {
      id: "ruin",
      playerId: PlayerId.Player2,
      position: { x: 4, y: 3 },
      abilityId,
    });

  it("Perles du Fléau lowers the target's Sp. Def: special damage ×4/3", () => {
    const plain = attack({}, {}, "shadow-ball").damage;

    expect(attack({}, {}, "shadow-ball", { extra: [holder("beads-of-ruin")] }).damage).toBeCloseTo(
      (plain * 4) / 3,
      -0.5,
    );
  });

  it("Bois du Fléau lowers the attacker's Attack: physical damage ×0.75", () => {
    const plain = attack({}, {}, "tackle").damage;
    const ruin = MockPokemon.fresh(MockPokemon.base, {
      id: "ruin",
      playerId: PlayerId.Player2,
      position: { x: 2, y: 4 },
      abilityId: "tablets-of-ruin",
    });

    expect(attack({}, {}, "tackle", { extra: [ruin] }).damage).toBeCloseTo(plain * 0.75, -0.5);
  });

  it("spares an attacker that holds the same Fléau", () => {
    const plain = attack({ abilityId: "tablets-of-ruin" }, {}, "tackle").damage;
    const ruin = MockPokemon.fresh(MockPokemon.base, {
      id: "ruin",
      playerId: PlayerId.Player2,
      position: { x: 2, y: 4 },
      abilityId: "tablets-of-ruin",
    });

    expect(
      attack({ abilityId: "tablets-of-ruin" }, {}, "tackle", { extra: [ruin] }).damage,
    ).toBeCloseTo(plain, -0.5);
  });
});

describe("Chaîne Toxique (toxic-chain)", () => {
  it("badly poisons the target on a lucky hit", () => {
    const { state } = attack({ abilityId: "toxic-chain" }, {}, "tackle", { roll: 0 });

    expect(hasStatus(state.pokemon.get("foe"), StatusType.BadlyPoisoned)).toBe(true);
  });
});

describe("Sel Purificateur (purifying-salt)", () => {
  it("halves Ghost damage and blocks status", () => {
    expect(attack({}, { abilityId: "purifying-salt" }, "shadow-ball").damage).toBeCloseTo(
      attack({}, {}, "shadow-ball").damage * 0.5,
      -0.5,
    );
    const { state } = attack({}, { abilityId: "purifying-salt" }, "spore");

    expect(hasStatus(state.pokemon.get("foe"), StatusType.Asleep)).toBe(false);
  });
});

describe("Thermodynamique (thermal-exchange)", () => {
  it("raises Attack when hit by a Fire move", () => {
    const { state } = attack({}, { abilityId: "thermal-exchange" }, "ember");

    expect(state.pokemon.get("foe")?.statStages.attack).toBe(1);
  });
});

describe("Dépôt Toxique (toxic-debris)", () => {
  it("drops Pics Toxik under a physical attacker", () => {
    const { state } = attack({}, { abilityId: "toxic-debris" }, "tackle");

    expect(state.entryHazards).toContainEqual({
      kind: EntryHazardKind.ToxicSpikes,
      tile: { x: 2, y: 2 },
      layers: 1,
    });
  });

  it("lets them sink when the attacker stands in water", () => {
    const { state, damage } = attack({}, { abilityId: "toxic-debris" }, "tackle", {
      prepare: ({ grid }) => {
        const tile = grid[2]?.[2];
        if (tile) {
          tile.terrain = TerrainType.Water;
        }
      },
    });

    expect(damage).toBeGreaterThan(0);
    expect(state.entryHazards).toEqual([]);
  });
});

describe("Nectar Mielleux (supersweet-syrup)", () => {
  it("lowers an adjacent foe's evasion once", () => {
    const { state } = setup({}, { abilityId: "supersweet-syrup" });

    expect(state.pokemon.get("player")?.statStages.evasion).toBe(-1);
    expect(state.pokemon.get("foe")?.abilityFirstTriggered).toBe(true);
  });
});

describe("Turbine Éolienne, Grecharge", () => {
  it("charge the holder when hit by a wind move or any attack", () => {
    const wind = attack({}, { abilityId: "wind-power" }, "gust").state;
    const any = attack({}, { abilityId: "electromorphosis" }, "tackle").state;
    const charged = (pokemon: PokemonInstance | undefined) =>
      pokemon?.volatileStatuses.some((v) => v.type === StatusType.Charged);

    expect(charged(wind.pokemon.get("foe"))).toBe(true);
    expect(charged(any.pokemon.get("foe"))).toBe(true);
  });
});

describe("Absorbe-Terre (earth-eater)", () => {
  it("heals from a Ground move instead of taking damage", () => {
    const { state, damage } = attack({}, { abilityId: "earth-eater", currentHp: 200 }, "mud-shot");

    expect(damage).toBe(0);
    expect(state.pokemon.get("foe")?.currentHp).toBe(275);
  });
});

describe("Bien Cuit (well-baked-body)", () => {
  it("is immune to Fire and raises Defense by two", () => {
    const { state, damage } = attack({}, { abilityId: "well-baked-body" }, "ember");

    expect(damage).toBe(0);
    expect(state.pokemon.get("foe")?.statStages.defense).toBe(2);
  });
});

describe("Corps en Or (good-as-gold)", () => {
  it("ignores a status move", () => {
    const { state } = attack({}, { abilityId: "good-as-gold" }, "growl");

    expect(state.pokemon.get("foe")?.statStages.attack).toBe(0);
  });
});

describe("Courroupace (anger-shell)", () => {
  it("shifts its stats when a hit takes it under half HP", () => {
    const { state } = attack({}, { abilityId: "anger-shell", currentHp: 151 }, "tackle");
    const stages = state.pokemon.get("foe")?.statStages;

    expect(stages?.attack).toBe(1);
    expect(stages?.defense).toBe(-1);
  });
});

describe("Odeur Tenace (lingering-aroma)", () => {
  it("passes on to a contact attacker", () => {
    const { state } = attack({}, { abilityId: "lingering-aroma" }, "tackle");

    expect(state.pokemon.get("player")?.abilityIdOverride).toBe("lingering-aroma");
  });
});

describe("Pouls Orichalque, Moteur à Hadrons", () => {
  it("set sun or Electric Terrain at battle start", () => {
    const sun = setup({ abilityId: "orichalcum-pulse" }, {}).state;
    const terrain = setup({ abilityId: "hadron-engine" }, {}).state;

    expect(sun.weather).toBe(Weather.Sun);
    expect(terrain.fieldTerrains.map((zone) => zone.kind)).toEqual([FieldTerrain.Electric]);
  });

  it("Pouls Orichalque boosts physical moves ×4/3 under sun", () => {
    const plain = attack({ abilityId: "run-away" }, {}, "tackle", { prepare: sunny }).damage;

    expect(attack({ abilityId: "orichalcum-pulse" }, {}, "tackle").damage).toBeCloseTo(
      (plain * 4) / 3,
      -0.5,
    );
  });
});

describe("Semencier (seed-sower)", () => {
  it("posts Grassy Terrain around the holder when hit", () => {
    const { state } = attack({}, { abilityId: "seed-sower" }, "tackle");

    expect(state.fieldTerrains.map((zone) => [zone.kind, zone.anchor])).toEqual([
      [FieldTerrain.Grassy, { x: 3, y: 2 }],
    ]);
  });
});

describe("abilities with no effect yet", () => {
  it.each(["zero-to-hero", "commander"])("%s is registered", (abilityId) => {
    expect(loadData().abilityRegistry.get(abilityId)).toBeDefined();
  });
});

describe("Chien de Garde (guard-dog)", () => {
  it("turns an adjacent Intimidation into Attack +1 and resists being pushed", () => {
    const { state } = setup({ abilityId: "guard-dog" }, { abilityId: "intimidate" });

    expect(state.pokemon.get("player")?.statStages.attack).toBe(1);
    expect(loadData().abilityRegistry.get("guard-dog")?.resistsForcedDisplacement).toBe(true);
  });
});

describe("Porte-Roche (rocky-payload)", () => {
  it("boosts Rock moves ×1.5", () => {
    const plain = attack({}, {}, "rock-throw").damage;

    expect(attack({ abilityId: "rocky-payload" }, {}, "rock-throw").damage).toBeCloseTo(
      plain * 1.5,
      -0.5,
    );
  });
});

describe("Général Suprême (supreme-overlord)", () => {
  it("gains 10% per K.O. teammate", () => {
    const fallen = (id: string, x: number) =>
      MockPokemon.fresh(MockPokemon.base, {
        id,
        playerId: PlayerId.Player1,
        position: { x, y: 0 },
        currentHp: 0,
      });
    const plain = attack({ abilityId: "supreme-overlord" }, {}, "tackle").damage;
    const boosted = attack({ abilityId: "supreme-overlord" }, {}, "tackle", {
      extra: [fallen("ko-1", 0), fallen("ko-2", 1)],
    }).damage;

    expect(boosted).toBeCloseTo(plain * 1.2, -0.5);
  });
});
