import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { FieldGlobalKind } from "../enums/field-global-kind";
import { FieldTerrain } from "../enums/field-terrain";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { TerrainType } from "../enums/terrain-type";
import { Weather } from "../enums/weather";
import { CASTER_TILE, damageTo, endActiveTurn, FOE_TILE, MockBattle, setupMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("damage forecast from a tile the attacker could walk to", () => {
  it("counts the field zone of that tile, not of the current one", () => {
    const { engine, state } = setupMove("thunder-shock");
    const inZone = { x: 1, y: 2 };
    state.fieldTerrains = [
      {
        kind: FieldTerrain.Electric,
        casterId: "caster",
        tiles: [inZone],
        anchor: inZone,
        remainingTurns: 5,
      },
    ];
    const from = (tile: typeof inZone) =>
      engine.estimateDamage("caster", "thunder-shock", "foe", undefined, tile)?.max ?? 0;

    expect(from(inZone)).toBeGreaterThan(from(CASTER_TILE));
  });
});

describe("Don Floral (flower-gift)", () => {
  it("still boosts its holder in the forecast from a far tile", () => {
    const farTile = { x: 5, y: 2 };
    const maxFrom = (caster: Partial<PokemonInstance>) => {
      const { engine, state } = setupMove("seed-bomb", { caster });
      state.weather = Weather.Sun;
      state.weatherTurnsRemaining = 5;
      return engine.estimateDamage("caster", "seed-bomb", "foe", undefined, farTile)?.max ?? 0;
    };

    expect(maxFrom({ abilityId: "flower-gift" })).toBeGreaterThan(maxFrom({}) * 1.4);
  });
});

describe("a dash that ends next to a Don Floral ally", () => {
  it("has the boost in its forecast, as in the hit", () => {
    const far = { x: CASTER_TILE.x + 2, y: CASTER_TILE.y };
    const { engine, state } = setupMove("quick-attack", {
      foe: { position: far },
      ally: { abilityId: "flower-gift", position: { x: far.x, y: far.y + 1 } },
    });
    const plain = engine.estimateDamage("caster", "quick-attack", "foe", far);
    state.weather = Weather.Sun;
    state.weatherTurnsRemaining = 5;
    const forecast = engine.estimateDamage("caster", "quick-attack", "foe", far);
    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "quick-attack",
      targetPosition: far,
    });

    expect(forecast?.max).toBeGreaterThan((plain?.max ?? 0) * 1.4);
    expect(damageTo(events, "foe")).toBeGreaterThanOrEqual(forecast?.min ?? 0);
    expect(damageTo(events, "foe")).toBeLessThanOrEqual(forecast?.max ?? 0);
  });
});

describe("a dash in or out of a field zone", () => {
  const landing = { x: CASTER_TILE.x + 1, y: CASTER_TILE.y };
  const far = { x: CASTER_TILE.x + 2, y: CASTER_TILE.y };

  it.each([
    { zone: "its start", tile: CASTER_TILE, isBoosted: false },
    { zone: "its landing", tile: landing, isBoosted: true },
  ])("is forecast from where it lands: zone on $zone", ({ tile, isBoosted }) => {
    const { engine, state } = setupMove("wild-charge", { foe: { position: far } });
    const forecast = () => engine.estimateDamage("caster", "wild-charge", "foe", far);
    const plain = forecast()?.max ?? 0;
    state.fieldTerrains = [
      {
        kind: FieldTerrain.Electric,
        casterId: "caster",
        tiles: [tile],
        anchor: tile,
        remainingTurns: 5,
      },
    ];
    const announced = forecast();
    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "wild-charge",
      targetPosition: far,
    });

    expect((announced?.max ?? 0) > plain).toBe(isBoosted);
    expect(damageTo(events, "foe")).toBeGreaterThanOrEqual(announced?.min ?? 0);
    expect(damageTo(events, "foe")).toBeLessThanOrEqual(announced?.max ?? 0);
  });
});

describe("a dash that can't reach its foe", () => {
  it.each([
    ["off its axes", { x: 2, y: 1 }, 3],
    ["too far", { x: 5, y: 0 }, 4],
  ])("is judged from where it stands: %s", (_label, offset, zone) => {
    const start = { x: 0, y: CASTER_TILE.y };
    const foe = { position: { x: offset.x, y: start.y + offset.y } };
    const { engine, state } = setupMove("wild-charge", { caster: { position: start }, foe });
    const plain = engine.estimateDamage("caster", "wild-charge", "foe");
    const beyond = { x: zone, y: start.y };
    state.fieldTerrains = [
      {
        kind: FieldTerrain.Electric,
        casterId: "caster",
        tiles: [beyond],
        anchor: beyond,
        remainingTurns: 5,
      },
    ];

    expect(engine.estimateDamage("caster", "wild-charge", "foe")).toEqual(plain);
  });
});

describe("a dash onto an ally by a Garde Amie holder", () => {
  it("counts the holder's own aura where it lands", () => {
    const far = { x: CASTER_TILE.x + 3, y: CASTER_TILE.y };
    const board = (abilityId?: string) =>
      setupMove("take-down", {
        caster: { abilityId },
        foe: { position: { x: CASTER_TILE.x, y: CASTER_TILE.y + 2 } },
        ally: { position: far },
      });
    const plain = board().engine.estimateDamage("caster", "take-down", "ally", far)?.max ?? 0;
    const { engine } = board("friend-guard");
    const forecast = engine.estimateDamage("caster", "take-down", "ally", far);
    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "take-down",
      targetPosition: far,
    });

    expect(forecast?.max).toBeLessThan(plain);
    expect(damageTo(events, "ally")).toBeGreaterThanOrEqual(forecast?.min ?? 0);
    expect(damageTo(events, "ally")).toBeLessThanOrEqual(forecast?.max ?? 0);
  });
});

describe("the crit chance shown for a dash", () => {
  it.each([
    { zone: "its start", tile: CASTER_TILE, isSuppressed: false },
    { zone: "its landing", tile: { x: CASTER_TILE.x + 1, y: CASTER_TILE.y }, isSuppressed: true },
  ])("reads Zone Magique where it lands: zone on $zone", ({ tile, isSuppressed }) => {
    const far = { x: CASTER_TILE.x + 2, y: CASTER_TILE.y };
    const { engine, state } = setupMove("quick-attack", {
      caster: { heldItemId: HeldItemId.ScopeLens },
      foe: { position: far },
    });
    const chance = () => engine.previewMove("caster", "quick-attack", "foe", far)?.critChance ?? 0;
    const withLens = chance();
    state.fieldGlobalZones = [
      {
        kind: FieldGlobalKind.MagicRoom,
        casterId: "foe",
        tiles: [tile],
        anchor: tile,
        remainingTurns: 5,
      },
    ];

    expect(chance() < withLens).toBe(isSuppressed);
  });
});

describe("Ball'Météo (weather-ball) under sun", () => {
  it("hits a Ghost type, as announced", () => {
    const { engine, state } = setupMove("weather-ball", {
      foe: { typeOverride: [PokemonType.Ghost] },
    });
    state.weather = Weather.Sun;
    state.weatherTurnsRemaining = 5;
    const forecast = engine.estimateDamage("caster", "weather-ball", "foe");
    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "weather-ball",
      targetPosition: FOE_TILE,
    });

    expect(forecast?.min).toBeGreaterThan(0);
    expect(damageTo(events, "foe")).toBeGreaterThanOrEqual(forecast?.min ?? 0);
  });
});

describe("Protéen (protean)", () => {
  function useMoveUnderSun(moveId: string, caster: Partial<PokemonInstance>) {
    const { engine, state } = setupMove(moveId, { caster });
    state.weather = Weather.Sun;
    state.weatherTurnsRemaining = 5;
    const forecast = engine.estimateDamage("caster", moveId, "foe");
    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId,
      targetPosition: FOE_TILE,
    });
    return { forecast, dealt: damageTo(events, "foe"), caster: state.pokemon.get("caster") };
  }

  it("takes the weather's type with Ball'Météo", () => {
    const { caster } = useMoveUnderSun("weather-ball", { abilityId: "protean" });

    expect(caster?.typeOverride).toEqual([PokemonType.Fire]);
  });

  it.each(["weather-ball", "ember"])("has its same-type bonus in the forecast of %s", (moveId) => {
    const water = { typeOverride: [PokemonType.Water] };
    const { forecast, dealt } = useMoveUnderSun(moveId, { abilityId: "protean", ...water });
    const plain = useMoveUnderSun(moveId, water).forecast;

    expect(forecast?.max).toBeGreaterThan((plain?.max ?? 0) * 1.4);
    expect(dealt).toBeGreaterThanOrEqual(forecast?.min ?? Number.POSITIVE_INFINITY);
    expect(dealt).toBeLessThanOrEqual(forecast?.max ?? 0);
  });
});

describe("Météo (forecast) when the weather runs out", () => {
  it("drops the weather's type at the end of that very turn", () => {
    const { engine, state } = setupMove("tackle", { foe: { abilityId: "forecast" } });
    state.weather = Weather.Rain;
    state.weatherTurnsRemaining = 1;
    state.weatherSetterPokemonId = "caster";
    const foe = state.pokemon.get("foe");
    if (foe) {
      foe.typeOverride = [PokemonType.Water];
    }
    endActiveTurn(engine);

    expect(state.weather).toBe(Weather.None);
    expect(foe?.typeOverride).not.toEqual([PokemonType.Water]);
  });
  it("drops it too when the weather's setter sleeps through its turn", () => {
    const { engine, state } = setupMove("tackle", {
      caster: { abilityId: "forecast", typeOverride: [PokemonType.Water] },
      foe: { statusEffects: [{ type: StatusType.Asleep, remainingTurns: 3 }] },
    });
    state.weather = Weather.Rain;
    state.weatherTurnsRemaining = 1;
    state.weatherSetterPokemonId = "foe";
    endActiveTurn(engine);

    expect(state.weather).toBe(Weather.None);
    expect(state.pokemon.get("caster")?.typeOverride).not.toEqual([PokemonType.Water]);
  });
});

describe("a frozen mon that thaws itself with its move", () => {
  it.each<[string, Partial<PokemonInstance>]>([
    ["no talent", {}],
    ["Cran", { abilityId: "guts" }],
  ])("is forecast thawed, as the hit lands, with %s", (_talent, caster) => {
    const { engine, state } = setupMove("flame-wheel", {
      caster: { ...caster, statusEffects: [{ type: StatusType.Frozen, remainingTurns: null }] },
    });
    const forecast = engine.estimateDamage("caster", "flame-wheel", "foe");
    expect(state.pokemon.get("caster")?.statusEffects).toHaveLength(1);

    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "flame-wheel",
      targetPosition: FOE_TILE,
    });

    expect(damageTo(events, "foe")).toBeGreaterThanOrEqual(forecast?.min ?? 0);
    expect(damageTo(events, "foe")).toBeLessThanOrEqual(forecast?.max ?? 0);
  });
});

describe("Glaciation from a mon Protéen is about to turn to Ice", () => {
  it("shows the odds the move is rolled against", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.25);
    const { engine, state } = setupMove("sheer-cold", {
      caster: { abilityId: "protean", typeOverride: [PokemonType.Water] },
    });
    const forecast = engine.previewMove("caster", "sheer-cold", "foe");
    const caster = state.pokemon.get("caster");
    const foe = state.pokemon.get("foe");
    if (!caster || !foe) {
      throw new Error("missing mon");
    }
    const hitChance = engine.hitChance(caster, "sheer-cold", foe);

    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "sheer-cold",
      targetPosition: FOE_TILE,
    });

    expect(state.pokemon.get("foe")?.currentHp).toBe(0);
    expect(forecast?.accuracy).toBe(30);
    expect(hitChance).toBe(0.3);
  });
});

describe("a Flying type Protéen brings to the ground", () => {
  it.each([
    ["the tile", "ember", TerrainType.Magma, undefined],
    ["the field", "thunder-shock", TerrainType.Normal, FieldTerrain.Electric],
  ])("is forecast with the bonus of %s, as the hit lands", (_label, moveId, terrain, kind) => {
    const board = (hasBonus: boolean) => {
      const battle = setupMove(moveId, {
        caster: { abilityId: "protean", typeOverride: [PokemonType.Flying] },
      });
      if (hasBonus) {
        MockBattle.setTile(battle.state, CASTER_TILE.x, CASTER_TILE.y, { terrain });
        battle.state.fieldTerrains =
          kind === undefined
            ? []
            : [
                {
                  kind,
                  casterId: "caster",
                  tiles: [CASTER_TILE],
                  anchor: CASTER_TILE,
                  remainingTurns: 5,
                },
              ];
      }
      return battle;
    };
    const plain = board(false).engine.estimateDamage("caster", moveId, "foe");
    const { engine, state } = board(true);
    const forecast = engine.estimateDamage("caster", moveId, "foe");
    expect(state.pokemon.get("caster")?.typeOverride).toEqual([PokemonType.Flying]);

    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId,
      targetPosition: FOE_TILE,
    });

    expect(forecast?.max).toBeGreaterThan(plain?.max ?? 0);
    expect(damageTo(events, "foe")).toBeGreaterThanOrEqual(forecast?.min ?? 0);
    expect(damageTo(events, "foe")).toBeLessThanOrEqual(forecast?.max ?? 0);
  });
});
