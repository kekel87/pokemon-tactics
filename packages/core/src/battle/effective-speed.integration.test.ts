import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { Direction } from "../enums/direction";
import { FieldTerrain } from "../enums/field-terrain";
import { HeldItemId } from "../enums/held-item-id";
import { StatusType } from "../enums/status-type";
import { Weather } from "../enums/weather";
import { MockPokemon, setupMove } from "../testing";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { SPEED_BOOST_TEMPO } from "./ct-costs";
import { postDistortion } from "./distortion-system";
import { postFieldTerrain } from "./field-terrain-system";

const TURNS = 60;

interface Scene {
  caster?: Partial<PokemonInstance>;
  foe?: Partial<PokemonInstance>;
  weather?: Weather;
  prepare?: (state: BattleState) => void;
}

/** The caster and the foe share the same base Speed of 50, which is also what the caster shows. */
function setup({ caster = {}, foe = {}, weather = Weather.None, prepare }: Scene) {
  const { engine, state } = setupMove("tackle", {
    caster: { combatStats: { ...MockPokemon.base.combatStats, speed: 50 }, ...caster },
    foe,
  });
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

/** The Speed the panel shows, against 50 for the bare caster, then what it weighs in the turn order. */
function speedAndTempo(scene: Scene): [number, number] {
  const { engine, state } = setup(scene);
  const caster = state.pokemon.get("caster");
  if (!caster) {
    throw new Error("no caster");
  }
  return [engine.getDisplaySpeed(caster), engine.getTurnOrderSpeed(caster).tempo];
}

const PLAIN: [number, number] = [50, 1];
const DOUBLED: [number, number] = [100, SPEED_BOOST_TEMPO];
const RAISED_BY_HALF: [number, number] = [75, SPEED_BOOST_TEMPO];
const HALVED: [number, number] = [25, 1 / SPEED_BOOST_TEMPO];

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
    expect(speedAndTempo({ caster, weather: own })).toEqual(DOUBLED);
    expect(speedAndTempo({ caster, weather: other })).toEqual(PLAIN);
    expect(speedAndTempo({ caster })).toEqual(PLAIN);
    expect(forecastTurns({ caster, weather: own })).toBeGreaterThan(forecastTurns({ caster }));
    // Nobody falls to the sand before the count is over.
    const foe = { abilityId: "overcoat" };
    expect(playedTurns({ caster, foe, weather: own })).toBeGreaterThan(
      playedTurns({ caster, foe }),
    );
  });

  it("Surf Caudal doubles it on Champ Électrifié only", () => {
    const caster = { abilityId: "surge-surfer" };
    const on = (terrain: FieldTerrain) => (state: BattleState) => {
      const holder = state.pokemon.get("caster");
      if (holder) {
        postFieldTerrain(state, holder, terrain);
      }
    };

    expect(speedAndTempo({ caster, prepare: on(FieldTerrain.Electric) })).toEqual(DOUBLED);
    expect(speedAndTempo({ caster, prepare: on(FieldTerrain.Grassy) })).toEqual(PLAIN);
    expect(speedAndTempo({ prepare: on(FieldTerrain.Electric) })).toEqual(PLAIN);
    expect(
      speedAndTempo({
        caster: { ...caster, ...withStatus(StatusType.Paralyzed) },
        prepare: on(FieldTerrain.Electric),
      }),
    ).toEqual(PLAIN);
  });

  it.each(["cloud-nine", "air-lock"])("%s across the board cancels the weather", (abilityId) => {
    const caster = { abilityId: "swift-swim" };
    expect(speedAndTempo({ caster, foe: { abilityId }, weather: Weather.Rain })).toEqual(PLAIN);
    expect(
      speedAndTempo({ caster, foe: { abilityId, currentHp: 0 }, weather: Weather.Rain }),
    ).toEqual(DOUBLED);
  });

  it("Gaz Inhibiteur puts the runner back to its own Speed", () => {
    const caster = { abilityId: "swift-swim" };
    const foe = { abilityId: "neutralizing-gas" };
    expect(speedAndTempo({ caster, foe, weather: Weather.Rain })).toEqual(PLAIN);
  });

  it("paralysis halves it, another status leaves it alone", () => {
    const paralyzed = withStatus(StatusType.Paralyzed);
    expect(speedAndTempo({ caster: paralyzed })).toEqual(HALVED);
    expect(speedAndTempo({ caster: withStatus(StatusType.Burned) })).toEqual(PLAIN);
    expect(forecastTurns({ caster: paralyzed })).toBeLessThan(forecastTurns({}));
    expect(playedTurns({ caster: paralyzed })).toBeLessThan(playedTurns({}));
  });

  it("Pied Véloce gains from any major status, paralysis included", () => {
    const abilityId = "quick-feet";
    expect(speedAndTempo({ caster: { abilityId } })).toEqual(PLAIN);
    expect(speedAndTempo({ caster: { abilityId, ...withStatus(StatusType.Burned) } })).toEqual(
      RAISED_BY_HALF,
    );
    expect(speedAndTempo({ caster: { abilityId, ...withStatus(StatusType.Paralyzed) } })).toEqual(
      RAISED_BY_HALF,
    );
  });

  it("Début Calme halves it for five turns", () => {
    const abilityId = "slow-start";
    expect(speedAndTempo({ caster: { abilityId } })).toEqual(HALVED);
    expect(speedAndTempo({ caster: { abilityId, abilityTurnCounter: 4 } })).toEqual(HALVED);
    expect(speedAndTempo({ caster: { abilityId, abilityTurnCounter: 5 } })).toEqual(PLAIN);
  });

  it("Paléosynthèse counts when Speed is the best stat", () => {
    const stats = { hp: 100, attack: 40, defense: 40, spAttack: 40, spDefense: 40, speed: 50 };
    const caster = { abilityId: "protosynthesis", combatStats: stats };
    expect(speedAndTempo({ caster, weather: Weather.Sun })).toEqual(RAISED_BY_HALF);
    expect(
      speedAndTempo({ caster, foe: { abilityId: "cloud-nine" }, weather: Weather.Sun }),
    ).toEqual(PLAIN);
    expect(speedAndTempo({ caster: { ...caster, heldItemId: HeldItemId.BoosterEnergy } })).toEqual(
      RAISED_BY_HALF,
    );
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
    expect(inZone({ abilityId: "swift-swim" }, Weather.Rain)).toBe(TURNS * 0.4);
    expect(inZone(withStatus(StatusType.Paralyzed))).toBe(TURNS * 0.6);
    expect(inZone({ unburdenActive: true })).toBe(TURNS * 0.4);
  });

  it("gives three turns for two to the raised, two for three to the slowed", () => {
    const three = TURNS * 0.6;
    const two = TURNS * 0.4;
    const rain = { weather: Weather.Rain };
    const paralyzed = withStatus(StatusType.Paralyzed);
    // Which of the two starts decides of a turn at the end of the count.
    const about = (turns: number) => [turns, turns + 1];
    for (const count of [forecastTurns, playedTurns]) {
      expect(about(three)).toContain(count({ caster: { abilityId: "swift-swim" }, ...rain }));
      expect(about(three)).toContain(count({ caster: { abilityId: "quick-feet", ...paralyzed } }));
      expect(about(three)).toContain(count({ caster: { unburdenActive: true } }));
      expect(about(two)).toContain(count({ caster: paralyzed }));
      const both = { abilityId: "swift-swim", ...paralyzed };
      expect(about(TURNS / 2)).toContain(count({ caster: both, ...rain }));
    }
  });
});
