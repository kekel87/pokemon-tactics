import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefensiveKind } from "../../enums/defensive-kind";
import { StatName } from "../../enums/stat-name";
import {
  damageTo,
  foreseenDamage,
  MockPokemon,
  playMove,
  selectableMoves,
  setupMove,
} from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const hoopa = { definitionId: "hoopa-unbound" };

describe("Furie Dimension (hyperspace-fury)", () => {
  it("lowers its user's Defense", () => {
    const battle = playMove("hyperspace-fury", { caster: hoopa });
    expect(foreseenDamage(battle)).toBeGreaterThan(0);
    expect(battle.caster.statStages[StatName.Defense]).toBe(-1);
  });

  it("goes through Abri, which it breaks, and past a Clone", () => {
    const activeDefense = { kind: DefensiveKind.Protect, appliedAtAction: 0 };
    const guarded = playMove("hyperspace-fury", { caster: hoopa, foe: { activeDefense } });
    expect(damageTo(guarded.events, "foe")).toBeGreaterThan(0);
    expect(guarded.foe.activeDefense).toBeNull();

    const behindClone = playMove("hyperspace-fury", { caster: hoopa, foe: { substituteHp: 100 } });
    expect(behindClone.foe.substituteHp).toBe(100);
    expect(behindClone.foe.currentHp).toBeLessThan(400);
  });

  it("never misses", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.999);
    const foe = { statStages: { ...MockPokemon.base.statStages, [StatName.Evasion]: 6 } };
    expect(
      damageTo(playMove("hyperspace-fury", { caster: hoopa, foe }).events, "foe"),
    ).toBeGreaterThan(0);
  });

  it("belongs to Hoopa Déchaîné, Hoopa Enchaîné can't use it", () => {
    const movesOf = (definitionId: string) =>
      selectableMoves(setupMove("hyperspace-fury", { caster: { definitionId } }));
    expect(movesOf("hoopa-unbound")).toEqual(new Set(["hyperspace-fury"]));
    expect(movesOf("hoopa")).toEqual(new Set());
  });
});
