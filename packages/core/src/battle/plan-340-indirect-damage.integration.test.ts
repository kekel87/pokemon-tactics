import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { Direction } from "../enums/direction";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { PlayerId } from "../enums/player-id";
import { StatusType } from "../enums/status-type";
import { Weather } from "../enums/weather";
import { buildMoveTestEngine, MockPokemon } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";
import { postEntryHazard } from "./entry-hazard-system";

function build(player: Partial<PokemonInstance>, foe: Partial<PokemonInstance>) {
  return buildMoveTestEngine([
    MockPokemon.fresh(MockPokemon.base, {
      id: "player",
      playerId: PlayerId.Player1,
      position: { x: 2, y: 2 },
      orientation: Direction.East,
      currentHp: 300,
      maxHp: 300,
      derivedStats: { movement: 4, jump: 1, initiative: 100 },
      ...player,
    }),
    MockPokemon.fresh(MockPokemon.base, {
      id: "foe",
      playerId: PlayerId.Player2,
      position: { x: 3, y: 2 },
      currentHp: 300,
      maxHp: 300,
      ...foe,
    }),
  ]);
}

describe("sandstorm damage", () => {
  it.each([
    [undefined, true],
    ["overcoat", false],
    ["sand-veil", false],
    ["sand-rush", false],
    ["sand-force", false],
    ["magic-guard", false],
  ])("with %s, the sand hurts: %s", (abilityId, isHurt) => {
    const { engine, state } = build({ abilityId }, {});
    state.weather = Weather.Sandstorm;
    state.weatherTurnsRemaining = 5;

    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.EndTurn,
      pokemonId: "player",
      direction: Direction.East,
    });

    expect((state.pokemon.get("player")?.currentHp ?? 0) < 300).toBe(isHurt);
  });
});

describe("Garde Magik (magic-guard)", () => {
  it.each([
    ["a curse", StatusType.Cursed],
    ["a binding trap", StatusType.Trapped],
  ])("shrugs off %s", (_label, type) => {
    const hpAfterTurn = (abilityId: string | undefined) => {
      const { engine, state } = build(
        {
          abilityId,
          volatileStatuses: [{ type, remainingTurns: 3, damagePerTurn: 1 / 8, sourceId: "foe" }],
        },
        {},
      );
      engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.EndTurn,
        pokemonId: "player",
        direction: Direction.East,
      });
      return state.pokemon.get("player")?.currentHp;
    };

    expect(hpAfterTurn(undefined)).toBeLessThan(300);
    expect(hpAfterTurn("magic-guard")).toBe(300);
  });

  it("walks over Stealth Rock unharmed", () => {
    const hpAfterStep = (abilityId: string | undefined) => {
      const { engine, state } = build({ abilityId }, { position: { x: 5, y: 5 } });
      postEntryHazard(state, EntryHazardKind.StealthRock, { x: 3, y: 2 });
      engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.Move,
        pokemonId: "player",
        path: [{ x: 3, y: 2 }],
      });
      return state.pokemon.get("player")?.currentHp;
    };

    expect(hpAfterStep(undefined)).toBeLessThan(300);
    expect(hpAfterStep("magic-guard")).toBe(300);
  });
});
