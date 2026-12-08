import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { FieldTerrain } from "../enums/field-terrain";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { buildItemTestEngine, damageTo, MockPokemon } from "../testing";
import type { BattleState } from "../types/battle-state";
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
  options: { extra?: PokemonInstance[]; prepare?: (state: BattleState) => void } = {},
) {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  const { engine, state } = setup(
    { moveIds: [moveId], ...playerOverrides },
    foeOverrides,
    options.extra,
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

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Ailes Bourrasque (gale-wings)", () => {
  const moveIds = ["gust", "tackle"];

  it("cuts the CT of Flying moves by 25% at full HP", () => {
    const plain = setup({ moveIds }, {}).engine;
    const wings = setup({ moveIds, abilityId: "gale-wings" }, {}).engine;

    expect(wings.previewMoveCtCost("gust").base).toBe(
      Math.floor(plain.previewMoveCtCost("gust").base * 0.75),
    );
    expect(wings.previewMoveCtCost("tackle").base).toBe(plain.previewMoveCtCost("tackle").base);
  });

  it("does nothing once the holder is hurt", () => {
    const plain = setup({ moveIds }, {}).engine;
    const hurt = setup({ moveIds, abilityId: "gale-wings", maxHp: 100, currentHp: 99 }, {}).engine;

    expect(hurt.previewMoveCtCost("gust").base).toBe(plain.previewMoveCtCost("gust").base);
  });
});

describe("Pare-Balles (bulletproof)", () => {
  it("blocks ball and bomb moves, not the others", () => {
    expect(attack({}, { abilityId: "bulletproof" }, "shadow-ball").damage).toBe(0);
    expect(attack({}, { abilityId: "bulletproof" }, "ember").damage).toBeGreaterThan(0);
  });
});

describe("Poisseux (gooey)", () => {
  it("lowers a contact attacker's Speed by one stage", () => {
    const { state } = attack({}, { abilityId: "gooey" }, "tackle");

    expect(state.pokemon.get("player")?.statStages.speed).toBe(-1);
  });

  it("spares a non-contact attacker", () => {
    const { state } = attack({}, { abilityId: "gooey" }, "ember");

    expect(state.pokemon.get("player")?.statStages.speed).toBe(0);
  });
});

describe("Peau Féérique (pixilate)", () => {
  it("turns Charge Fairy-type: it now hits a Ghost", () => {
    const ghost = { typeOverride: [PokemonType.Ghost] };
    expect(attack({ abilityId: "run-away" }, ghost, "tackle").damage).toBe(0);
    expect(attack({ abilityId: "pixilate" }, ghost, "tackle").damage).toBeGreaterThan(0);
  });
});

describe("Aroma-Voile (aroma-veil)", () => {
  it("keeps Provoc off an ally within two tiles", () => {
    const veil = MockPokemon.fresh(MockPokemon.base, {
      id: "veil",
      playerId: PlayerId.Player2,
      position: { x: 3, y: 4 },
      abilityId: "aroma-veil",
    });
    const { state, result } = attack({}, {}, "taunt", { extra: [veil] });

    expect(state.pokemon.get("foe")?.volatileStatuses.length).toBe(0);
    expect(
      result.events.some(
        (event) =>
          event.type === BattleEventType.AbilityActivated && event.abilityId === "aroma-veil",
      ),
    ).toBe(true);
  });
});

describe("Toison Herbue (grass-pelt)", () => {
  const grassyUnderFoe = (state: BattleState) => {
    state.fieldTerrains.push({
      kind: FieldTerrain.Grassy,
      casterId: "foe",
      tiles: [{ x: 3, y: 2 }],
      anchor: { x: 3, y: 2 },
      remainingTurns: 5,
    });
  };

  it("cuts physical damage ÷1.5 on a Grassy Terrain tile", () => {
    const pelt = attack({}, { abilityId: "grass-pelt" }, "tackle", { prepare: grassyUnderFoe });
    const plain = attack({}, { abilityId: "run-away" }, "tackle", { prepare: grassyUnderFoe });

    expect(pelt.damage).toBeCloseTo(plain.damage / 1.5, -0.5);
  });

  it("does nothing off the terrain", () => {
    expect(attack({}, { abilityId: "grass-pelt" }, "tackle").damage).toBe(
      attack({}, { abilityId: "run-away" }, "tackle").damage,
    );
  });
});
