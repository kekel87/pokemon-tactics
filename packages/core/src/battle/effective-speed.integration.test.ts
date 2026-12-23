import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { Direction } from "../enums/direction";
import { FieldTerrain } from "../enums/field-terrain";
import { HeldItemId } from "../enums/held-item-id";
import { StatusType } from "../enums/status-type";
import { Weather } from "../enums/weather";
import { setupMove } from "../testing";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { postDistortion } from "./distortion-system";
import { postFieldTerrain } from "./field-terrain-system";

/** Enough for the gentle CT curve to show: twice the Speed is about one turn in eight more. */
const TURNS = 60;

interface Scene {
  caster?: Partial<PokemonInstance>;
  foe?: Partial<PokemonInstance>;
  weather?: Weather;
  prepare?: (state: BattleState) => void;
}

/** The caster and the foe share the same base Speed of 50. */
function setup({ caster = {}, foe = {}, weather = Weather.None, prepare }: Scene) {
  const { engine, state } = setupMove("tackle", { caster, foe });
  state.weather = weather;
  state.weatherTurnsRemaining = 100;
  prepare?.(state);
  return { engine, state };
}

/** How many of the next TURNS turns the timeline gives to the caster. */
const forecastTurns = (scene: Scene) =>
  setup(scene)
    .engine.predictCtTimeline(TURNS)
    .filter(({ pokemonId }) => pokemonId === "caster").length;

/** How many of TURNS turns, each one just ended, the caster really gets. */
function playedTurns(scene: Scene): number {
  const { engine, state } = setup(scene);
  let turns = 0;
  for (let turn = 0; turn < TURNS; turn++) {
    const active = state.pokemon.get(state.activePokemonId);
    if (!active) {
      throw new Error("nobody's turn");
    }
    turns += active.id === "caster" ? 1 : 0;
    engine.submitAction(active.playerId, {
      kind: ActionKind.EndTurn,
      pokemonId: active.id,
      direction: Direction.South,
    });
  }
  return turns;
}

const speed = (scene: Scene) => setup(scene).engine.getEffectiveSpeed("caster");
const withStatus = (type: StatusType) => ({ statusEffects: [{ type, remainingTurns: null }] });

const WEATHER_RUNNERS = [
  ["swift-swim", Weather.Rain, Weather.Sun],
  ["chlorophyll", Weather.Sun, Weather.Rain],
  ["sand-rush", Weather.Sandstorm, Weather.Rain],
  ["slush-rush", Weather.Snow, Weather.Rain],
] as const;

describe("the Speed behind the turn order", () => {
  it.each(WEATHER_RUNNERS)("%s doubles it under its weather only", (abilityId, own, other) => {
    const caster = { abilityId };
    expect(speed({ caster, weather: own })).toBe(100);
    expect(speed({ caster, weather: other })).toBe(50);
    expect(speed({ caster })).toBe(50);
    expect(forecastTurns({ caster, weather: own })).toBeGreaterThan(forecastTurns({ caster }));
    expect(playedTurns({ caster, weather: own })).toBeGreaterThan(playedTurns({ caster }));
  });

  it("Surf Caudal doubles it on Champ Électrifié only", () => {
    const caster = { abilityId: "surge-surfer" };
    const on = (terrain: FieldTerrain) => (state: BattleState) => {
      const holder = state.pokemon.get("caster");
      if (holder) {
        postFieldTerrain(state, holder, terrain);
      }
    };

    expect(speed({ caster, prepare: on(FieldTerrain.Electric) })).toBe(100);
    expect(speed({ caster, prepare: on(FieldTerrain.Grassy) })).toBe(50);
    expect(speed({ prepare: on(FieldTerrain.Electric) })).toBe(50);
    expect(
      speed({
        caster: { ...caster, ...withStatus(StatusType.Paralyzed) },
        prepare: on(FieldTerrain.Electric),
      }),
    ).toBe(50);
  });

  it.each(["cloud-nine", "air-lock"])("%s across the board cancels the weather", (abilityId) => {
    const caster = { abilityId: "swift-swim" };
    expect(speed({ caster, foe: { abilityId }, weather: Weather.Rain })).toBe(50);
    expect(speed({ caster, foe: { abilityId, currentHp: 0 }, weather: Weather.Rain })).toBe(100);
  });

  it("Gaz Inhibiteur puts the runner back to its own Speed", () => {
    const caster = { abilityId: "swift-swim" };
    const foe = { abilityId: "neutralizing-gas" };
    expect(speed({ caster, foe, weather: Weather.Rain })).toBe(50);
  });

  it("paralysis halves it, another status leaves it alone", () => {
    const paralyzed = withStatus(StatusType.Paralyzed);
    expect(speed({ caster: paralyzed })).toBe(25);
    expect(speed({ caster: withStatus(StatusType.Burned) })).toBe(50);
    expect(forecastTurns({ caster: paralyzed })).toBeLessThan(forecastTurns({}));
    expect(playedTurns({ caster: paralyzed })).toBeLessThan(playedTurns({}));
  });

  it("Pied Véloce gains from any major status, paralysis included", () => {
    const abilityId = "quick-feet";
    expect(speed({ caster: { abilityId } })).toBe(50);
    expect(speed({ caster: { abilityId, ...withStatus(StatusType.Burned) } })).toBe(75);
    expect(speed({ caster: { abilityId, ...withStatus(StatusType.Paralyzed) } })).toBe(75);
  });

  it("Début Calme halves it for five turns", () => {
    const abilityId = "slow-start";
    expect(speed({ caster: { abilityId } })).toBe(25);
    expect(speed({ caster: { abilityId, abilityTurnCounter: 4 } })).toBe(25);
    expect(speed({ caster: { abilityId, abilityTurnCounter: 5 } })).toBe(50);
  });

  it("Paléosynthèse counts before the curve when Speed is the best stat", () => {
    const stats = { hp: 100, attack: 50, defense: 50, spAttack: 50, spDefense: 50, speed: 80 };
    const caster = { abilityId: "protosynthesis", combatStats: stats };
    expect(speed({ caster, weather: Weather.Sun })).toBe(75);
    expect(speed({ caster, foe: { abilityId: "cloud-nine" }, weather: Weather.Sun })).toBe(50);
    expect(speed({ caster: { ...caster, heldItemId: HeldItemId.BoosterEnergy } })).toBe(75);
  });

  it("Distorsion turns the boost and the paralysis around", () => {
    const prepare = (state: BattleState) => {
      const caster = state.pokemon.get("caster");
      if (caster) {
        postDistortion(state, caster);
      }
    };
    const inZone = (caster: Partial<PokemonInstance>, weather: Weather = Weather.None) =>
      forecastTurns({ caster, weather, prepare });

    expect(inZone({})).toBe(TURNS / 2);
    expect(inZone({ abilityId: "swift-swim" }, Weather.Rain)).toBe(TURNS / 2 - 2);
    expect(inZone(withStatus(StatusType.Paralyzed))).toBe(TURNS / 2 + 1);
  });
});
