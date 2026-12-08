import { loadData } from "@pokemon-tactic/data";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { PlayerId } from "../enums/player-id";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";
import { computeEffectiveAccuracy } from "./accuracy-check";
import { effectiveAbilityId } from "./effective-ability";

function mons(
  playerOverrides: Partial<PokemonInstance>,
  foeOverrides: Partial<PokemonInstance>,
): PokemonInstance[] {
  return [
    MockPokemon.fresh(MockPokemon.base, {
      id: "player",
      playerId: PlayerId.Player1,
      position: { x: 2, y: 2 },
      orientation: Direction.East,
      derivedStats: { movement: 4, jump: 1, initiative: 100 },
      ...playerOverrides,
    }),
    MockPokemon.fresh(MockPokemon.base, {
      id: "foe",
      playerId: PlayerId.Player2,
      position: { x: 3, y: 2 },
      currentHp: 300,
      maxHp: 300,
      derivedStats: { movement: 4, jump: 1, initiative: 10 },
      ...foeOverrides,
    }),
  ];
}

function attack(
  playerOverrides: Partial<PokemonInstance>,
  foeOverrides: Partial<PokemonInstance>,
  moveId: string,
) {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  const { engine, state } = buildMoveTestEngine(
    mons({ moveIds: [moveId], ...playerOverrides }, foeOverrides),
  );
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

describe("Épine de Fer (iron-barbs)", () => {
  it("hurts a contact attacker for 1/8 of its max HP", () => {
    const { state, result } = attack(
      { maxHp: 160, currentHp: 160 },
      { abilityId: "iron-barbs" },
      "tackle",
    );

    expect(state.pokemon.get("player")?.currentHp).toBe(160 - 20);
    expect(
      result.events.some(
        (event) =>
          event.type === BattleEventType.AbilityActivated && event.abilityId === "iron-barbs",
      ),
    ).toBe(true);
  });

  it("spares a non-contact attacker", () => {
    const { state } = attack({ maxHp: 160, currentHp: 160 }, { abilityId: "iron-barbs" }, "ember");

    expect(state.pokemon.get("player")?.currentHp).toBe(160);
  });
});

describe("Téra-Voltage and TurboBrasier (teravolt, turboblaze)", () => {
  it.each(["teravolt", "turboblaze"])(
    "%s lets a Ground move hit a Levitate target",
    (abilityId) => {
      expect(attack({ abilityId }, { abilityId: "levitate" }, "mud-slap").damage).toBeGreaterThan(
        0,
      );
    },
  );

  it("a plain attacker's Ground move misses a Levitate target", () => {
    expect(attack({ abilityId: "run-away" }, { abilityId: "levitate" }, "mud-slap").damage).toBe(0);
  });
});

describe("Défaitiste (defeatist)", () => {
  it("halves the holder's damage at half HP or less", () => {
    const low = attack({ abilityId: "defeatist", maxHp: 200, currentHp: 100 }, {}, "tackle").damage;
    const full = attack(
      { abilityId: "defeatist", maxHp: 200, currentHp: 200 },
      {},
      "tackle",
    ).damage;

    expect(low).toBeCloseTo(full * 0.5, -0.5);
  });

  it("does nothing above half HP", () => {
    expect(
      attack({ abilityId: "defeatist", maxHp: 200, currentHp: 101 }, {}, "tackle").damage,
    ).toBe(attack({ abilityId: "run-away", maxHp: 200, currentHp: 101 }, {}, "tackle").damage);
  });
});

describe("Momie (mummy)", () => {
  it("turns a contact attacker's ability into Momie", () => {
    const { state, result } = attack({ abilityId: "guts" }, { abilityId: "mummy" }, "tackle");
    const attacker = state.pokemon.get("player");

    expect(attacker && effectiveAbilityId(attacker)).toBe("mummy");
    expect(result.events.some((event) => event.type === BattleEventType.AbilityChanged)).toBe(true);
  });

  it("leaves a non-contact attacker's ability alone", () => {
    const { state } = attack({ abilityId: "guts" }, { abilityId: "mummy" }, "ember");
    const attacker = state.pokemon.get("player");

    expect(attacker && effectiveAbilityId(attacker)).toBe("guts");
  });
});

describe("Victorieux (victory-star)", () => {
  const registry = loadData().abilityRegistry;
  const move = loadData().moves.find((candidate) => candidate.id === "thunder");
  if (!move) {
    throw new Error("thunder missing");
  }

  function accuracy(extra: PokemonInstance[], playerAbility: string) {
    const [player, foe] = mons({ abilityId: playerAbility }, {});
    if (!player || !foe) {
      throw new Error("missing mon");
    }
    const { state } = buildMoveTestEngine([player, foe, ...extra]);
    return computeEffectiveAccuracy(
      move as NonNullable<typeof move>,
      player,
      foe,
      0,
      registry,
      state,
    );
  }

  function ally(position: { x: number; y: number }): PokemonInstance {
    return MockPokemon.fresh(MockPokemon.base, {
      id: "ally",
      playerId: PlayerId.Player1,
      position,
      abilityId: "victory-star",
    });
  }

  it("makes the holder ×1.1 accurate", () => {
    const plain = accuracy([], "run-away") ?? 100;
    expect(accuracy([], "victory-star")).toBeCloseTo(plain * 1.1);
  });

  it("boosts an ally within two tiles, not one three tiles away", () => {
    const plain = accuracy([], "run-away") ?? 100;
    expect(accuracy([ally({ x: 2, y: 4 })], "run-away")).toBeCloseTo(plain * 1.1);
    expect(accuracy([ally({ x: 2, y: 5 })], "run-away")).toBeCloseTo(plain);
  });
});

describe("Illusion", () => {
  it("is a known ability that changes nothing on its own", () => {
    expect(loadData().abilityRegistry.get("illusion")).toBeDefined();
    expect(attack({ abilityId: "illusion" }, {}, "tackle").damage).toBe(
      attack({ abilityId: "run-away" }, {}, "tackle").damage,
    );
  });
});
