import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { Weather } from "../enums/weather";
import { buildItemTestEngine, MockPokemon } from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";

const NEAR_FOE = { x: 3, y: 2 };
const FAR_FOE = { x: 4, y: 2 };
const MAX_HP = 300;
const KNOCK_OFF_BOOST = 1.5;
const ARCEUS_LOCKS = [HeldItemId.FlamePlate, HeldItemId.SplashPlate];
const GIRATINA_LOCKS = [HeldItemId.GriseousOrb];

function player(overrides: Partial<PokemonInstance>): PokemonInstance {
  return MockPokemon.fresh(MockPokemon.base, {
    id: "player",
    playerId: PlayerId.Player1,
    position: { x: 2, y: 2 },
    orientation: Direction.East,
    derivedStats: { movement: 4, jump: 1, initiative: 100 },
    typeOverride: [PokemonType.Normal],
    ...overrides,
  });
}

function foe(overrides: Partial<PokemonInstance>): PokemonInstance {
  return MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: NEAR_FOE,
    currentHp: MAX_HP,
    maxHp: MAX_HP,
    derivedStats: { movement: 4, jump: 1, initiative: 10 },
    typeOverride: [PokemonType.Normal],
    ...overrides,
  });
}

function useMove(
  playerOverrides: Partial<PokemonInstance>,
  foeOverrides: Partial<PokemonInstance>,
  moveId: string,
) {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  const target = foeOverrides.position ?? NEAR_FOE;
  const { engine, state } = buildItemTestEngine([
    player({ moveIds: [moveId], ...playerOverrides }),
    foe(foeOverrides),
  ]);
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "player",
    moveId,
    targetPosition: target,
  });
  return { result, state, engine };
}

function damageTo(events: BattleEvent[], targetId: string): number {
  return events
    .filter((event) => event.type === BattleEventType.DamageDealt && event.targetId === targetId)
    .reduce(
      (total, event) => total + (event.type === BattleEventType.DamageDealt ? event.amount : 0),
      0,
    );
}

function hasEvent(events: BattleEvent[], type: BattleEventType): boolean {
  return events.some((event) => event.type === type);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("locked held item (Plate on Arceus, Griseous Orb on Giratina)", () => {
  const lockedFoe = {
    definitionId: "giratina-origin",
    heldItemId: HeldItemId.GriseousOrb,
    lockedHeldItemIds: GIRATINA_LOCKS,
  };

  it("Sabotage hits without removing the orb and without its ×1.5", () => {
    const locked = useMove({}, lockedFoe, "knock-off");
    vi.restoreAllMocks();
    const removable = useMove({}, { heldItemId: HeldItemId.GriseousOrb }, "knock-off");

    expect(locked.result.success).toBe(true);
    expect(locked.state.pokemon.get("foe")?.heldItemId).toBe(HeldItemId.GriseousOrb);
    expect(hasEvent(locked.result.events, BattleEventType.ItemKnockedOff)).toBe(false);
    const lockedDamage = damageTo(locked.result.events, "foe");
    const boostedDamage = damageTo(removable.result.events, "foe");
    expect(lockedDamage).toBeGreaterThan(0);
    expect(boostedDamage).toBeGreaterThanOrEqual(Math.floor(lockedDamage * KNOCK_OFF_BOOST) - 1);
    expect(removable.state.pokemon.get("foe")?.heldItemId).toBeUndefined();
  });

  it.each(["thief", "covet"])("%s hits but steals nothing", (moveId) => {
    const { result, state } = useMove({}, lockedFoe, moveId);

    expect(damageTo(result.events, "foe")).toBeGreaterThan(0);
    expect(state.pokemon.get("foe")?.heldItemId).toBe(HeldItemId.GriseousOrb);
    expect(state.pokemon.get("player")?.heldItemId).toBeUndefined();
  });

  it.each(["trick", "switcheroo"])("%s fails against the holder of a locked item", (moveId) => {
    const { result, state } = useMove({ heldItemId: HeldItemId.Leftovers }, lockedFoe, moveId);

    expect(hasEvent(result.events, BattleEventType.ItemMoveFailed)).toBe(true);
    expect(state.pokemon.get("foe")?.heldItemId).toBe(HeldItemId.GriseousOrb);
    expect(state.pokemon.get("player")?.heldItemId).toBe(HeldItemId.Leftovers);
  });

  it("Tour de Magie can't hand a Plate to Arceus either", () => {
    const { result, state } = useMove(
      { heldItemId: HeldItemId.FlamePlate },
      { definitionId: "arceus", lockedHeldItemIds: ARCEUS_LOCKS },
      "trick",
    );

    expect(hasEvent(result.events, BattleEventType.ItemMoveFailed)).toBe(true);
    expect(state.pokemon.get("foe")?.heldItemId).toBeUndefined();
  });

  it("Tour de Magie still swaps an ordinary item with Arceus", () => {
    const { state } = useMove(
      { heldItemId: HeldItemId.Leftovers },
      { definitionId: "arceus", heldItemId: HeldItemId.LifeOrb, lockedHeldItemIds: ARCEUS_LOCKS },
      "trick",
    );

    expect(state.pokemon.get("foe")?.heldItemId).toBe(HeldItemId.Leftovers);
  });

  it("Dégommage is not offered to Arceus holding its Plate", () => {
    const { engine } = buildItemTestEngine([
      player({
        definitionId: "arceus-fire",
        heldItemId: HeldItemId.FlamePlate,
        lockedHeldItemIds: ARCEUS_LOCKS,
        moveIds: ["fling"],
      }),
      foe({}),
    ]);

    const flingOffered = engine
      .getLegalActions(PlayerId.Player1)
      .some((action) => action.kind === ActionKind.UseMove && action.moveId === "fling");
    expect(flingOffered).toBe(false);
  });
});

describe("Jugement (judgment)", () => {
  it("takes the held Plate's type: Fire hits a Ghost", () => {
    const { result } = useMove(
      { heldItemId: HeldItemId.FlamePlate },
      { position: FAR_FOE, typeOverride: [PokemonType.Ghost] },
      "judgment",
    );

    expect(damageTo(result.events, "foe")).toBeGreaterThan(0);
  });

  it("stays Normal without a Plate: a Ghost is immune", () => {
    const { result } = useMove(
      {},
      { position: FAR_FOE, typeOverride: [PokemonType.Ghost] },
      "judgment",
    );

    expect(damageTo(result.events, "foe")).toBe(0);
  });
});

describe("visual forms (FormChanged)", () => {
  function formChanges(events: BattleEvent[]): string[] {
    return events.flatMap((event) =>
      event.type === BattleEventType.FormChanged ? [event.formId] : [],
    );
  }

  // The aura passes (engine start, then after the player's action) read the weather posed here.
  function tackleUnder(weather: Weather, foeOverrides: Partial<PokemonInstance>) {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = buildItemTestEngine([
      player({ moveIds: ["tackle"] }),
      foe({ position: { x: 5, y: 5 }, ...foeOverrides }),
    ]);
    state.weather = weather;
    state.weatherTurnsRemaining = 9;
    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "player",
      moveId: "tackle",
      targetPosition: { x: 3, y: 2 },
    });
    return {
      events: [...engine.consumeStartupEvents(), ...result.events],
      foe: state.pokemon.get("foe"),
    };
  }

  it("Ceriflor turns Forme Ensoleillée under Sun", () => {
    const { events, foe: cherrim } = tackleUnder(Weather.Sun, {
      definitionId: "cherrim",
      abilityId: "flower-gift",
    });

    expect(formChanges(events)).toEqual(["cherrim-sunshine"]);
    expect(cherrim?.formId).toBe("cherrim-sunshine");
  });

  it("Ceriflor goes back to its base look once the Sun is gone", () => {
    const { events, foe: cherrim } = tackleUnder(Weather.None, {
      definitionId: "cherrim",
      abilityId: "flower-gift",
      formId: "cherrim-sunshine",
    });

    expect(formChanges(events)).toEqual(["cherrim"]);
    expect(cherrim?.formId).toBeUndefined();
  });

  it("a non-Ceriflor holder of Don Floral keeps its look", () => {
    const { events, foe: holder } = tackleUnder(Weather.Sun, {
      definitionId: "bulbasaur",
      abilityId: "flower-gift",
    });

    expect(formChanges(events)).toEqual([]);
    expect(holder?.formId).toBeUndefined();
  });

  it("Morphéo shows its weather form alongside the type change", () => {
    const { events, foe: castform } = tackleUnder(Weather.Rain, {
      definitionId: "castform",
      abilityId: "forecast",
    });

    expect(formChanges(events)).toEqual(["castform-rainy"]);
    expect(castform?.typeOverride).toEqual([PokemonType.Water]);
  });
});
