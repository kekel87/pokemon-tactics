import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FieldGlobalKind } from "../../enums/field-global-kind";
import { PokemonType } from "../../enums/pokemon-type";
import { damageTo, playMove, selectableMoves, setupMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const forecastOn = (foe: Partial<PokemonInstance>) =>
  setupMove("flying-press", { foe }).engine.estimateDamage("caster", "flying-press", "foe");

describe("Flying Press (flying-press)", () => {
  it.each<[PokemonType[], number]>([
    [[PokemonType.Normal], 2],
    [[PokemonType.Grass], 2],
    [[PokemonType.Fighting], 2],
    [[PokemonType.Rock], 1],
    [[PokemonType.Electric], 0.5],
    [[PokemonType.Ghost], 0],
  ])("strikes %s as Fighting and Flying at once", (typeOverride, effectiveness) => {
    expect(forecastOn({ typeOverride })?.effectiveness).toBe(effectiveness);
  });

  it("wounds as forecast, twice as hard whoever used Lilliput, and never misses it", () => {
    const evasive = { statStages: { ...playMove("flying-press").foe.statStages, evasion: 6 } };
    const plain = forecastOn({});
    const foe = { ...evasive, usedMinimize: true };
    const crushed = forecastOn(foe);
    expect(crushed?.max).toBe((plain?.max ?? 0) * 2);

    const damage = damageTo(playMove("flying-press", { foe }).events, "foe");
    expect(damage).toBeGreaterThanOrEqual(crushed?.min ?? Number.POSITIVE_INFINITY);
    expect(damage).toBeLessThanOrEqual(crushed?.max ?? 0);
  });

  it("can't be used under Gravité", () => {
    const { engine, state } = setupMove("flying-press");
    expect(selectableMoves({ engine })).toContain("flying-press");

    state.fieldGlobalZones = [
      {
        kind: FieldGlobalKind.Gravity,
        casterId: "foe",
        tiles: [{ x: 2, y: 2 }],
        anchor: { x: 2, y: 2 },
        remainingTurns: 5,
      },
    ];
    expect(selectableMoves({ engine })).not.toContain("flying-press");
  });
});
