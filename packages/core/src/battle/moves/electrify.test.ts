import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { DefensiveKind } from "../../enums/defensive-kind";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
import { StatusType } from "../../enums/status-type";
import { Weather } from "../../enums/weather";
import { CASTER_TILE, damageTo, endTurnsUntil, playMove, setupMove, volatile } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const electrified = volatile(StatusType.Electrified, 1);
const isElectrified = (pokemon: PokemonInstance): boolean =>
  pokemon.volatileStatuses.some(({ type }) => type === StatusType.Electrified);

describe("Électrisation (electrify)", () => {
  it("turns the foe's moves Electric until the end of its next turn, as forecast", () => {
    const battle = playMove("electrify", {
      caster: { typeOverride: [PokemonType.Ground] },
      foe: { moveIds: ["tackle"] },
    });
    expect(isElectrified(battle.foe)).toBe(true);
    expect(battle.engine.estimateDamage("foe", "tackle", "caster")?.effectiveness).toBe(0);

    endTurnsUntil(battle, "foe");
    const { events } = battle.engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.UseMove,
      pokemonId: "foe",
      moveId: "tackle",
      targetPosition: CASTER_TILE,
    });
    expect(damageTo(events, "caster")).toBe(0);

    endTurnsUntil(battle, "caster");
    expect(isElectrified(battle.foe)).toBe(false);
  });

  it("has the last word over Normalise, whose bonus stays", () => {
    const estimate = (caster: Partial<PokemonInstance>) =>
      setupMove("flamethrower", { caster }).engine.estimateDamage("caster", "flamethrower", "foe");

    expect(estimate(electrified)?.resolvedMoveType).toBe(PokemonType.Electric);
    const both = estimate({ ...electrified, abilityId: "normalize" });
    expect(both?.resolvedMoveType).toBe(PokemonType.Electric);
    expect(both?.max).toBeGreaterThan((estimate(electrified)?.max ?? 0) * 1.1);

    const { engine } = setupMove("flamethrower", {
      caster: { ...electrified, abilityId: "normalize" },
    });
    expect(engine.previewCasterMoveContext("caster", "flamethrower")).toMatchObject({
      resolvedMove: { power: 108, type: PokemonType.Electric },
      causes: [{ kind: "ability", abilityId: "normalize" }],
    });
  });

  it.each([
    ["liquid-voice", "hyper-voice", PokemonType.Water],
    ["galvanize", "tackle", PokemonType.Electric],
    ["normalize", "flamethrower", PokemonType.Normal],
  ])(
    "has the last word over %s on %s, in the forecast and on the blow",
    (abilityId, moveId, own) => {
      const typeOf = (caster: Partial<PokemonInstance>) =>
        setupMove(moveId, { caster }).engine.estimateDamage("caster", moveId, "foe")
          ?.resolvedMoveType;
      const ground = { typeOverride: [PokemonType.Ground] };

      expect(typeOf({ abilityId })).toBe(own);
      expect(typeOf({ abilityId, ...electrified })).toBe(PokemonType.Electric);
      const { events } = playMove(moveId, { caster: { abilityId, ...electrified }, foe: ground });
      expect(damageTo(events, "foe")).toBe(0);
    },
  );

  it("has the last word over the weather on Ball'Météo", () => {
    const { engine, state } = setupMove("weather-ball", { caster: electrified });
    state.weather = Weather.Rain;
    expect(engine.estimateDamage("caster", "weather-ball", "foe")?.resolvedMoveType).toBe(
      PokemonType.Electric,
    );
  });

  it("tells it in the caster's own sheet", () => {
    const { engine } = setupMove("flamethrower", { caster: electrified });
    expect(engine.previewCasterMoveContext("caster", "flamethrower")?.resolvedMove.type).toBe(
      PokemonType.Electric,
    );
  });

  it("is stopped by a Clone and by Abri", () => {
    for (const foe of [
      { substituteHp: 100 },
      { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
    ]) {
      expect(isElectrified(playMove("electrify", { foe }).foe)).toBe(false);
    }
  });
});
