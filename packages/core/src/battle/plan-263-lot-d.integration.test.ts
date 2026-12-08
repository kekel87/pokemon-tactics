import { loadData } from "@pokemon-tactic/data";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { Direction } from "../enums/direction";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { buildItemTestEngine, damageTo, MockPokemon } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

function setup(playerOverrides: Partial<PokemonInstance>, foeOverrides: Partial<PokemonInstance>) {
  return buildItemTestEngine([
    MockPokemon.fresh(MockPokemon.base, {
      id: "player",
      playerId: PlayerId.Player1,
      position: { x: 2, y: 2 },
      orientation: Direction.East,
      derivedStats: { movement: 4, jump: 1, initiative: 100 },
      typeOverride: [PokemonType.Normal],
      maxHp: 160,
      currentHp: 160,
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
  ]);
}

function attack(
  playerOverrides: Partial<PokemonInstance>,
  foeOverrides: Partial<PokemonInstance>,
  moveId: string,
) {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  const { engine, state } = setup({ moveIds: [moveId], ...playerOverrides }, foeOverrides);
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "player",
    moveId,
    targetPosition: { x: 3, y: 2 },
  });
  vi.restoreAllMocks();
  return { state, damage: damageTo(result.events, "foe") };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Hydrata-Son (liquid-voice)", () => {
  it("turns Mégaphone Water-type: it now hits a Ghost", () => {
    const ghost = { typeOverride: [PokemonType.Ghost] };
    expect(attack({ abilityId: "run-away" }, ghost, "hyper-voice").damage).toBe(0);
    expect(attack({ abilityId: "liquid-voice" }, ghost, "hyper-voice").damage).toBeGreaterThan(0);
  });
});

describe("Longue Portée (long-reach)", () => {
  it("takes no recoil from Peau Dure on a contact move", () => {
    const { state } = attack({ abilityId: "long-reach" }, { abilityId: "rough-skin" }, "tackle");
    const plain = attack({ abilityId: "run-away" }, { abilityId: "rough-skin" }, "tackle").state;

    expect(state.pokemon.get("player")?.currentHp).toBe(160);
    expect(plain.pokemon.get("player")?.currentHp).toBe(140);
  });
});

describe("Endurance (stamina)", () => {
  it("raises Defense by one stage per hit", () => {
    const { state } = attack({}, { abilityId: "stamina" }, "ember");

    expect(state.pokemon.get("foe")?.statStages.defense).toBe(1);
  });
});

describe("Prioguérison (triage)", () => {
  it("halves the Charge Time of healing moves only", () => {
    const moveIds = ["recover", "tackle"];
    const plain = setup({ moveIds }, {}).engine;
    const triage = setup({ moveIds, abilityId: "triage" }, {}).engine;

    expect(triage.previewMoveCtCost("recover").base).toBe(
      Math.floor(plain.previewMoveCtCost("recover").base * 0.5),
    );
    expect(triage.previewMoveCtCost("tackle").base).toBe(plain.previewMoveCtCost("tackle").base);
  });
});

describe("Prestance Royale (queenly-majesty)", () => {
  it("is registered", () => {
    expect(loadData().abilityRegistry.get("queenly-majesty")).toBeDefined();
  });
});
