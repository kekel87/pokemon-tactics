import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { Direction } from "../enums/direction";
import { PlayerId } from "../enums/player-id";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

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

function cast(engine: ReturnType<typeof build>["engine"], moveId: string, x = 3) {
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "player",
    moveId,
    targetPosition: { x, y: 2 },
  });
  expect(result.success).toBe(true);
  return result.events;
}

function strike(moveId: string, player: Partial<PokemonInstance>, foe: Partial<PokemonInstance>) {
  const { engine } = build({ moveIds: [moveId], ...player }, foe);
  return damageTo(cast(engine, moveId), "foe");
}

const isAfflicted = (mon: PokemonInstance | undefined, type: StatusType) =>
  [...(mon?.statusEffects ?? []), ...(mon?.volatileStatuses ?? [])].some(
    (status) => status.type === type,
  );

afterEach(() => vi.restoreAllMocks());

describe("Regard Vif, Lumiattirance (keen-eye, illuminate)", () => {
  it.each(["keen-eye", "illuminate"])(
    "%s ignores the raised evasion of its target",
    (abilityId) => {
      vi.spyOn(Math, "random").mockReturnValue(0.6);
      const foe = { statStages: { ...MockPokemon.base.statStages, [StatName.Evasion]: 6 } };

      expect(strike("tackle", {}, foe)).toBe(0);
      expect(strike("tackle", { abilityId }, foe)).toBeGreaterThan(0);
    },
  );
});

describe("Benêt (oblivious)", () => {
  it("cannot be taunted", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { engine, state } = build({ moveIds: ["taunt"] }, { abilityId: "oblivious" });

    cast(engine, "taunt");

    expect(isAfflicted(state.pokemon.get("foe"), StatusType.Taunted)).toBe(false);
  });
});

describe("Téméraire (reckless)", () => {
  it.each(["high-jump-kick", "double-edge"])("strengthens %s", (moveId) => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);

    const plain = strike(moveId, {}, {});
    const boosted = strike(moveId, { abilityId: "reckless" }, {});

    expect(boosted / plain).toBeGreaterThan(1.15);
  });
});

describe("Phobique (rattled)", () => {
  it("gains a stage of Speed from Intimidation, and loses it with the aura", () => {
    const { engine, state } = build(
      { abilityId: "intimidate", position: { x: 0, y: 2 } },
      { abilityId: "rattled" },
    );
    const speed = () => state.pokemon.get("foe")?.statStages[StatName.Speed];
    const walk = (path: { x: number; y: number }[]) =>
      expect(
        engine.submitAction(PlayerId.Player1, { kind: ActionKind.Move, pokemonId: "player", path })
          .success,
      ).toBe(true);

    walk([
      { x: 1, y: 2 },
      { x: 2, y: 2 },
    ]);
    expect(speed()).toBe(1);

    engine.submitAction(PlayerId.Player1, { kind: ActionKind.UndoMove, pokemonId: "player" });
    expect(speed()).toBe(0);
  });
});

describe("absorbed status moves", () => {
  it.each([
    ["volt-absorb", "thunder-wave", StatusType.Paralyzed],
    ["lightning-rod", "thunder-wave", StatusType.Paralyzed],
    ["flash-fire", "will-o-wisp", StatusType.Burned],
  ])("%s absorbs %s", (abilityId, moveId, status) => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { engine, state } = build({ moveIds: [moveId] }, { abilityId, currentHp: 100 });

    cast(engine, moveId);

    const foe = state.pokemon.get("foe");
    expect(isAfflicted(foe, status)).toBe(false);
    expect(foe?.currentHp).toBe(abilityId === "volt-absorb" ? 175 : foe?.currentHp);
    expect(foe?.hasAbsorbedFire ?? false).toBe(abilityId === "flash-fire");
    expect(foe?.statStages[StatName.SpAttack]).toBe(abilityId === "lightning-rod" ? 1 : 0);
  });

  it.each([
    ["volt-absorb", "charge"],
    ["sap-sipper", "synthesis"],
  ])("%s lets its holder use %s on itself", (abilityId, moveId) => {
    const { engine, state } = build({ moveIds: [moveId], abilityId, currentHp: 100 }, {});

    cast(engine, moveId, 2);

    const player = state.pokemon.get("player");
    expect(player?.statStages[StatName.Attack]).toBe(0);
    expect(
      moveId === "charge" ? isAfflicted(player, StatusType.Charged) : player?.currentHp === 250,
    ).toBe(true);
  });
});
