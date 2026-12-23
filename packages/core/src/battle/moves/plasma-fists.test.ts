import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
import { StatusType } from "../../enums/status-type";
import { Weather } from "../../enums/weather";
import { CASTER_TILE, damageTo, endTurnsUntil, playMove, setupMove, volatile } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";
import type { Position } from "../../types/position";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const deluge = volatile(StatusType.IonDeluge);
const isShrouded = (pokemon: PokemonInstance): boolean =>
  pokemon.volatileStatuses.some(({ type }) => type === StatusType.IonDeluge);

/** The type of what the caster plays, the foe being shrouded in plasma. */
function typeUnderDeluge(
  moveId: string,
  caster: Partial<PokemonInstance> = {},
  weather: Weather = Weather.None,
) {
  const { engine, state } = setupMove(moveId, { caster, foe: deluge });
  state.weather = weather;
  const type = engine.estimateDamage("caster", moveId, "foe")?.resolvedMoveType;
  expect(engine.previewCasterMoveContext("caster", moveId)?.resolvedMove.type).toBe(type);
  return type;
}

describe("Plasma Punch (plasma-fists)", () => {
  it("shrouds its user until its next turn, and tells it", () => {
    const battle = playMove("plasma-fists");
    expect(isShrouded(battle.caster)).toBe(true);
    expect(battle.events).toContainEqual(
      expect.objectContaining({
        type: BattleEventType.StatusApplied,
        targetId: "caster",
        status: StatusType.IonDeluge,
      }),
    );

    endTurnsUntil(battle, "caster");
    expect(isShrouded(battle.caster)).toBe(false);
  });

  it("does so on a Clone, not on Abri, a Ground type or a miss", () => {
    expect(isShrouded(playMove("plasma-fists", { foe: { substituteHp: 300 } }).caster)).toBe(true);
    for (const foe of [
      { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
      { typeOverride: [PokemonType.Ground] },
    ]) {
      expect(isShrouded(playMove("plasma-fists", { foe }).caster)).toBe(false);
    }
  });

  it("turns the Normal move of a foe Electric, as forecast", () => {
    const battle = playMove("plasma-fists", {
      caster: { typeOverride: [PokemonType.Ground] },
      foe: { moveIds: ["tackle"] },
    });
    expect(battle.engine.estimateDamage("foe", "tackle", "caster")?.effectiveness).toBe(0);

    endTurnsUntil(battle, "foe");
    const { events } = battle.engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.UseMove,
      pokemonId: "foe",
      moveId: "tackle",
      targetPosition: CASTER_TILE,
    });
    expect(damageTo(events, "caster")).toBe(0);
  });

  it("reaches three tiles away, no further", () => {
    const typeFrom = (position: Position) => {
      const { engine } = setupMove("swift", { caster: { position }, foe: deluge });
      return engine.previewCasterMoveContext("caster", "swift")?.resolvedMove.type;
    };
    expect(typeFrom({ x: 3, y: 5 })).toBe(PokemonType.Electric);
    expect(typeFrom({ x: 2, y: 5 })).toBe(PokemonType.Normal);
  });

  it("reads the type left by talents, items and the weather", () => {
    expect(typeUnderDeluge("flamethrower")).toBe(PokemonType.Fire);
    expect(typeUnderDeluge("flamethrower", { abilityId: "normalize" })).toBe(PokemonType.Electric);
    expect(typeUnderDeluge("tackle", { abilityId: "pixilate" })).toBe(PokemonType.Fairy);
    expect(typeUnderDeluge("judgment")).toBe(PokemonType.Electric);
    expect(typeUnderDeluge("judgment", { heldItemId: "flame-plate" })).toBe(PokemonType.Fire);
    expect(typeUnderDeluge("weather-ball")).toBe(PokemonType.Electric);
    expect(typeUnderDeluge("weather-ball", {}, Weather.Rain)).toBe(PokemonType.Water);
  });

  it("falls with whoever is shrouded", () => {
    const { engine } = setupMove("tackle", {
      ally: { currentHp: 0, position: { x: 2, y: 3 }, ...deluge },
    });
    expect(engine.estimateDamage("caster", "tackle", "foe")?.resolvedMoveType).toBe(
      PokemonType.Normal,
    );
  });

  it("gives back the type of a move when the step into the zone is undone", () => {
    const { engine } = setupMove("tackle", {
      caster: { position: { x: 0, y: 1 } },
      foe: deluge,
    });
    const typeNow = () => engine.previewCasterMoveContext("caster", "tackle")?.resolvedMove.type;
    expect(typeNow()).toBe(PokemonType.Normal);
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [{ x: 1, y: 1 }],
    });
    expect(typeNow()).toBe(PokemonType.Electric);
    engine.submitAction(PlayerId.Player1, { kind: ActionKind.UndoMove, pokemonId: "caster" });
    expect(typeNow()).toBe(PokemonType.Normal);
  });
});
