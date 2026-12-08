import { loadData } from "@pokemon-tactic/data";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { Direction } from "../enums/direction";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { buildItemTestEngine, damageTo, MockPokemon } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

function attack(
  playerOverrides: Partial<PokemonInstance>,
  foeOverrides: Partial<PokemonInstance>,
  moveId: string,
) {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  const { engine, state } = buildItemTestEngine([
    MockPokemon.fresh(MockPokemon.base, {
      id: "player",
      playerId: PlayerId.Player1,
      position: { x: 2, y: 2 },
      orientation: Direction.East,
      derivedStats: { movement: 4, jump: 1, initiative: 100 },
      typeOverride: [PokemonType.Normal],
      abilityId: "run-away",
      moveIds: [moveId],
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
  ]);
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

describe("Libéro (libero)", () => {
  it("takes the type of the move it uses", () => {
    const { state } = attack({ abilityId: "libero", typeOverride: undefined }, {}, "ember");

    expect(state.pokemon.get("player")?.typeOverride).toEqual([PokemonType.Fire]);
  });
});

describe("Écailles Glacées (ice-scales)", () => {
  it("halves special damage, not physical", () => {
    expect(attack({}, { abilityId: "ice-scales" }, "ember").damage).toBeCloseTo(
      attack({}, {}, "ember").damage * 0.5,
      -0.5,
    );
    expect(attack({}, { abilityId: "ice-scales" }, "tackle").damage).toBe(
      attack({}, {}, "tackle").damage,
    );
  });
});

describe("Armure Miroir (mirror-armor)", () => {
  it("bounces a stat drop back onto its source", () => {
    const { state } = attack({}, { abilityId: "mirror-armor" }, "growl");

    expect(state.pokemon.get("foe")?.statStages.attack).toBe(0);
    expect(state.pokemon.get("player")?.statStages.attack).toBe(-1);
  });
});

describe("Corps Condamné (perish-body)", () => {
  it("sets off a radius-1 Requiem aura on the holder after a contact hit", () => {
    const { state } = attack({}, { abilityId: "perish-body" }, "tackle");

    expect(state.pokemon.get("foe")?.perishAura).toEqual({ turnsRemaining: 3, radius: 1 });
  });

  it("stays quiet on a non-contact hit", () => {
    const { state } = attack({}, { abilityId: "perish-body" }, "ember");

    expect(state.pokemon.get("foe")?.perishAura).toBeUndefined();
  });
});

describe("abilities with no effect yet", () => {
  it.each(["propeller-tail", "stalwart", "screen-cleaner", "steely-spirit"])(
    "%s is registered",
    (abilityId) => {
      expect(loadData().abilityRegistry.get(abilityId)).toBeDefined();
    },
  );
});
