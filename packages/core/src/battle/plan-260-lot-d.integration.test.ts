import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { StatusType } from "../enums/status-type";
import { buildItemTestEngine, buildMoveTestEngine, damageTo, MockPokemon } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

function pair(playerOverrides: Partial<PokemonInstance>, foeOverrides: Partial<PokemonInstance>) {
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
  return [player, foe];
}

function hit(
  playerOverrides: Partial<PokemonInstance>,
  foeOverrides: Partial<PokemonInstance>,
  moveId: string,
) {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  const { engine } = buildMoveTestEngine(
    pair({ moveIds: [moveId], ...playerOverrides }, foeOverrides),
  );
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "player",
    moveId,
    targetPosition: { x: 3, y: 2 },
  });
  vi.restoreAllMocks();
  return damageTo(result.events, "foe");
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Ignifugé (heatproof)", () => {
  it("halves the damage of a Fire move", () => {
    const plain = hit({}, { abilityId: "run-away" }, "ember");
    expect(hit({}, { abilityId: "heatproof" }, "ember")).toBe(Math.floor(plain * 0.5));
  });

  it("leaves a non-Fire move untouched", () => {
    expect(hit({}, { abilityId: "heatproof" }, "tackle")).toBe(
      hit({}, { abilityId: "run-away" }, "tackle"),
    );
  });

  it("halves the burn tick to 1/32 max HP (two ticks before its next turn)", () => {
    const { engine, state } = buildMoveTestEngine(
      pair(
        {
          abilityId: "heatproof",
          currentHp: 320,
          maxHp: 320,
          statusEffects: [{ type: StatusType.Burned, remainingTurns: null }],
        },
        {},
      ),
    );
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.EndTurn,
      pokemonId: "player",
      direction: Direction.East,
    });
    for (let i = 0; i < 20 && state.activePokemonId !== "player"; i++) {
      const current = state.pokemon.get(state.activePokemonId);
      if (!current) {
        break;
      }
      engine.submitAction(current.playerId, {
        kind: ActionKind.EndTurn,
        pokemonId: current.id,
        direction: Direction.South,
      });
    }

    expect(state.pokemon.get("player")?.currentHp).toBe(320 - 2 * 10);
  });
});

describe("Maladresse (klutz)", () => {
  function lifeOrbAttack(abilityId: string) {
    const [player, foe] = pair(
      { abilityId, heldItemId: HeldItemId.LifeOrb, moveIds: ["tackle"] },
      {},
    );
    if (!player || !foe) {
      throw new Error("missing mon");
    }
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine } = buildItemTestEngine([player, foe]);
    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "player",
      moveId: "tackle",
      targetPosition: { x: 3, y: 2 },
    });
    vi.restoreAllMocks();
    return { result, player: engine.getGameState(PlayerId.Player1).pokemon.get("player") };
  }

  it("turns off the holder's Orbe Vie: no boost, no recoil", () => {
    const klutz = lifeOrbAttack("klutz");
    const plain = lifeOrbAttack("run-away");

    expect(klutz.player?.currentHp).toBe(klutz.player?.maxHp);
    expect(
      klutz.result.events.some((event) => event.type === BattleEventType.HeldItemActivated),
    ).toBe(false);
    expect(damageTo(klutz.result.events, "foe")).toBeLessThan(damageTo(plain.result.events, "foe"));
  });
});

describe("Rage Brûlure (flare-boost)", () => {
  const burned = { statusEffects: [{ type: StatusType.Burned, remainingTurns: null }] };

  it("boosts special moves ×1.5 while burned", () => {
    const plain = hit({ abilityId: "run-away", ...burned }, {}, "ember");
    expect(hit({ abilityId: "flare-boost", ...burned }, {}, "ember")).toBeCloseTo(
      plain * 1.5,
      -0.5,
    );
  });

  it("does nothing while not burned", () => {
    expect(hit({ abilityId: "flare-boost" }, {}, "ember")).toBe(
      hit({ abilityId: "run-away" }, {}, "ember"),
    );
  });
});

describe("Incisif (sharpness)", () => {
  it("boosts slicing moves ×1.5", () => {
    const plain = hit({ abilityId: "run-away" }, {}, "night-slash");
    expect(hit({ abilityId: "sharpness" }, {}, "night-slash")).toBeCloseTo(plain * 1.5, -0.5);
  });

  it.each(["dragon-claw", "shadow-claw", "metal-claw", "crush-claw"])(
    "boosts %s, a slicing move as in Champions",
    (moveId) => {
      const plain = hit({ abilityId: "run-away" }, {}, moveId);
      expect(hit({ abilityId: "sharpness" }, {}, moveId)).toBeCloseTo(plain * 1.5, -0.5);
    },
  );

  it("leaves a non-slicing move untouched", () => {
    expect(hit({ abilityId: "sharpness" }, {}, "tackle")).toBe(
      hit({ abilityId: "run-away" }, {}, "tackle"),
    );
  });
});
