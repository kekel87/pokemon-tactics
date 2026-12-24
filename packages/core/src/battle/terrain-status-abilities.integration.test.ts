import { expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { PlayerId } from "../enums/player-id";
import { StatusType } from "../enums/status-type";
import { TerrainType } from "../enums/terrain-type";
import { Weather } from "../enums/weather";
import { CASTER_TILE, endActiveTurn, eventTypes, MockBattle, setupMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

function endTurnOn(
  terrain: TerrainType,
  caster: Partial<PokemonInstance>,
  weather: Weather = Weather.None,
) {
  const { engine, state } = setupMove("tackle", { caster });
  MockBattle.setTile(state, CASTER_TILE.x, CASTER_TILE.y, { terrain });
  state.weather = weather;
  state.weatherTurnsRemaining = weather === Weather.None ? 0 : 5;
  endActiveTurn(engine);
  const statuses = state.pokemon.get("caster")?.statusEffects.map(({ type }) => type);
  return { statuses, caster: state.pokemon.get("caster") };
}

it.each([
  ["Vaccin", "immunity", TerrainType.Swamp, StatusType.Poisoned],
  ["Ignifu-Voile", "water-veil", TerrainType.Magma, StatusType.Burned],
])("%s protects from the status of the ground", (_name, abilityId, terrain, status) => {
  expect(endTurnOn(terrain, {}).statuses).toEqual([status]);

  const { statuses, caster } = endTurnOn(terrain, { abilityId });
  expect(statuses).toEqual([]);
  expect(caster?.revealedAbility).toBe(true);
});

it("leaves the other status of the ground through", () => {
  expect(endTurnOn(TerrainType.Magma, { abilityId: "immunity" }).statuses).toEqual([
    StatusType.Burned,
  ]);
});

it("protects with Feuille Garde under the sun only", () => {
  const caster = { abilityId: "leaf-guard" };

  expect(endTurnOn(TerrainType.Swamp, caster, Weather.Sun).statuses).toEqual([]);
  expect(endTurnOn(TerrainType.Swamp, caster).statuses).toEqual([StatusType.Poisoned]);
});

it("still burns the feet of an Ignifu-Voile holder: only the burn is stopped", () => {
  const { caster } = endTurnOn(TerrainType.Magma, { abilityId: "water-veil" });

  expect(caster?.currentHp).toBeLessThan(caster?.maxHp ?? 0);
});

it("lets Ignifu-Voile walk across magma unburned", () => {
  const cross = (abilityId?: string) => {
    const { engine, state } = setupMove("tackle", { caster: { abilityId } });
    const magma = { x: CASTER_TILE.x, y: CASTER_TILE.y - 1 };
    MockBattle.setTile(state, magma.x, magma.y, { terrain: TerrainType.Magma });
    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [magma, { x: magma.x, y: magma.y - 1 }],
    });
    return { events: eventTypes(events), statuses: state.pokemon.get("caster")?.statusEffects };
  };

  expect(cross().statuses).toHaveLength(1);
  expect(cross("water-veil").statuses).toHaveLength(0);
  expect(cross("water-veil").events).toContain(BattleEventType.AbilityActivated);
});

it.each([
  ["Ignifu-Voile", "water-veil", TerrainType.Magma, Weather.None],
  ["Feuille Garde", "leaf-guard", TerrainType.Magma, Weather.Sun],
  ["Vaccin", "immunity", TerrainType.Swamp, Weather.None],
  ["Feuille Garde", "leaf-guard", TerrainType.Swamp, Weather.Sun],
])(
  "announces %s once for one stop on the ground (%s, %s)",
  (_name, abilityId, terrain, weather) => {
    const { engine, state } = setupMove("tackle", { caster: { abilityId } });
    const stop = { x: CASTER_TILE.x, y: CASTER_TILE.y - 1 };
    MockBattle.setTile(state, stop.x, stop.y, { terrain });
    state.weather = weather;
    state.weatherTurnsRemaining = weather === Weather.None ? 0 : 5;
    const announced: string[] = [];
    engine.on(BattleEventType.AbilityActivated, (event) => {
      if (event.type === BattleEventType.AbilityActivated) {
        announced.push(event.abilityId);
      }
    });

    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [stop],
    });
    endActiveTurn(engine);

    expect(announced).toEqual([abilityId]);
    expect(state.pokemon.get("caster")?.statusEffects).toEqual([]);
  },
);
