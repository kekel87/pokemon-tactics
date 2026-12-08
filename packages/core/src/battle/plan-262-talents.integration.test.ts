import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { buildItemTestEngine, damageTo, MockPokemon } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

function bystander(
  id: string,
  playerId: PlayerId,
  position: { x: number; y: number },
  abilityId: string,
): PokemonInstance {
  return MockPokemon.fresh(MockPokemon.base, { id, playerId, position, abilityId });
}

function attack(
  playerOverrides: Partial<PokemonInstance>,
  foeOverrides: Partial<PokemonInstance>,
  moveId: string,
  extra: PokemonInstance[] = [],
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
      ...foeOverrides,
    }),
    ...extra,
  ]);
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "player",
    moveId,
    targetPosition: { x: 3, y: 2 },
  });
  vi.restoreAllMocks();
  return { result, state, damage: damageTo(result.events, "foe") };
}

function damageWith(abilityId: string, moveId: string): number {
  return attack({ abilityId }, {}, moveId).damage;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe.each([
  ["tough-claws", "tackle", "ember", 1.3],
  ["mega-launcher", "water-pulse", "ember", 1.5],
  ["strong-jaw", "bite", "tackle", 1.5],
])("%s", (abilityId, boostedMove, otherMove, multiplier) => {
  it(`boosts ${boostedMove} ×${multiplier}`, () => {
    expect(damageWith(abilityId, boostedMove)).toBeCloseTo(
      damageWith("run-away", boostedMove) * multiplier,
      -0.5,
    );
  });

  it(`leaves ${otherMove} alone`, () => {
    expect(damageWith(abilityId, otherMove)).toBe(damageWith("run-away", otherMove));
  });
});

describe("Toison Épaisse (fur-coat)", () => {
  it("halves physical damage taken, not special", () => {
    const furCoat = { abilityId: "fur-coat" };
    expect(attack({}, furCoat, "tackle").damage).toBeCloseTo(
      attack({}, {}, "tackle").damage * 0.5,
      -0.5,
    );
    expect(attack({}, furCoat, "ember").damage).toBe(attack({}, {}, "ember").damage);
  });
});

describe("Peau Gelée (refrigerate)", () => {
  it("turns Charge Ice-type: it now hits a Ghost", () => {
    const ghost = { typeOverride: [PokemonType.Ghost] };
    expect(attack({ abilityId: "run-away" }, ghost, "tackle").damage).toBe(0);
    expect(attack({ abilityId: "refrigerate" }, ghost, "tackle").damage).toBeGreaterThan(0);
  });
});

describe("Magicien (magician)", () => {
  it("steals the item of the Pokémon it damages", () => {
    const { state } = attack(
      { abilityId: "magician" },
      { heldItemId: HeldItemId.Leftovers },
      "ember",
    );

    expect(state.pokemon.get("player")?.heldItemId).toBe(HeldItemId.Leftovers);
    expect(state.pokemon.get("foe")?.heldItemId).toBeUndefined();
  });

  it("keeps its own item when it already holds one", () => {
    const { state } = attack(
      { abilityId: "magician", heldItemId: HeldItemId.OranBerry },
      { heldItemId: HeldItemId.Leftovers },
      "ember",
    );

    expect(state.pokemon.get("foe")?.heldItemId).toBe(HeldItemId.Leftovers);
  });
});

describe("Bajoues (cheek-pouch)", () => {
  it("heals a third of max HP on top of the berry it eats", () => {
    const hurt = { maxHp: 300, currentHp: 30 };
    const berry = { heldItemId: HeldItemId.OranBerry };
    const plain = attack({ ...hurt, abilityId: "run-away" }, berry, "bug-bite").state;
    const pouch = attack({ ...hurt, abilityId: "cheek-pouch" }, berry, "bug-bite").state;

    expect(
      (pouch.pokemon.get("player")?.currentHp ?? 0) - (plain.pokemon.get("player")?.currentHp ?? 0),
    ).toBe(100);
  });
});

describe("Aura Féérique, Aura Ténébreuse, Aura Inversée", () => {
  const farAway = { x: 0, y: 5 };

  it("Aura Féérique boosts every Fairy move ×4/3, wherever its holder stands", () => {
    const aura = [bystander("aura", PlayerId.Player2, farAway, "fairy-aura")];
    expect(attack({}, {}, "fairy-wind", aura).damage).toBeCloseTo(
      attack({}, {}, "fairy-wind").damage * (4 / 3),
      -0.5,
    );
  });

  it("Aura Ténébreuse boosts Dark moves, not Fairy ones", () => {
    const aura = [bystander("aura", PlayerId.Player1, farAway, "dark-aura")];
    expect(attack({}, {}, "bite", aura).damage).toBeCloseTo(
      attack({}, {}, "bite").damage * (4 / 3),
      -0.5,
    );
    expect(attack({}, {}, "fairy-wind", aura).damage).toBe(attack({}, {}, "fairy-wind").damage);
  });

  it("Aura Inversée turns the aura into ×3/4", () => {
    const auras = [
      bystander("aura", PlayerId.Player1, farAway, "fairy-aura"),
      bystander("breaker", PlayerId.Player2, { x: 5, y: 5 }, "aura-break"),
    ];
    expect(attack({}, {}, "fairy-wind", auras).damage).toBeCloseTo(
      attack({}, {}, "fairy-wind").damage * (3 / 4),
      -0.5,
    );
  });
});

describe("Gluco-Voile (sweet-veil)", () => {
  it("keeps an ally within two tiles awake", () => {
    const veil = [bystander("veil", PlayerId.Player2, { x: 3, y: 4 }, "sweet-veil")];
    const { state, result } = attack({}, {}, "spore", veil);

    expect(state.pokemon.get("foe")?.statusEffects.some((s) => s.type === StatusType.Asleep)).toBe(
      false,
    );
    expect(
      result.events.some(
        (event) =>
          event.type === BattleEventType.AbilityActivated && event.abilityId === "sweet-veil",
      ),
    ).toBe(true);
  });

  it("does not reach an ally three tiles away", () => {
    const veil = [bystander("veil", PlayerId.Player2, { x: 3, y: 5 }, "sweet-veil")];
    const { state } = attack({}, {}, "spore", veil);

    expect(state.pokemon.get("foe")?.statusEffects.some((s) => s.type === StatusType.Asleep)).toBe(
      true,
    );
  });
});

describe("Flora-Voile (flower-veil)", () => {
  const veil = [bystander("veil", PlayerId.Player2, { x: 3, y: 4 }, "flower-veil")];

  it("shields a Grass-type ally from an opponent's stat drop", () => {
    const { state } = attack({}, { typeOverride: [PokemonType.Grass] }, "growl", veil);

    expect(state.pokemon.get("foe")?.statStages.attack).toBe(0);
  });

  it("does not shield an ally of another type", () => {
    const { state } = attack({}, {}, "growl", veil);

    expect(state.pokemon.get("foe")?.statStages.attack).toBe(-1);
  });
});
