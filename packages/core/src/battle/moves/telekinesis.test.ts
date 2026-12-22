import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusType } from "../../enums/status-type";
import { buildMoveRegistry, damageTo, endTurnsUntil, playMove, volatile } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Lévikinésie (telekinesis)", () => {
  it("lifts the target out of reach of Ground moves", () => {
    const lifted = volatile(StatusType.Telekinesis, 3);
    const onGround = playMove("earth-power");
    const inTheAir = playMove("earth-power", { foe: lifted });

    expect(damageTo(onGround.events, "foe")).toBeGreaterThan(0);
    expect(damageTo(inTheAir.events, "foe")).toBe(0);
    expect(inTheAir.engine.estimateDamage("caster", "earth-power", "foe")?.max).toBe(0);
  });

  it("makes every other move sure to hit", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const { events } = playMove("thunder", { foe: volatile(StatusType.Telekinesis, 3) });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
  });

  it("can't lift a target held to the ground", () => {
    const { foe } = playMove("telekinesis", { foe: { smackedDown: true } });

    expect(foe.volatileStatuses).toEqual([]);
  });

  it("wears off after three turns of the target", () => {
    const battle = playMove("telekinesis");
    expect(battle.foe.volatileStatuses).toHaveLength(1);
    for (let turn = 0; turn < 4; turn++) {
      endTurnsUntil(battle, "foe");
    }
    expect(battle.foe.volatileStatuses).toEqual([]);
  });

  it("is announced as immune to Abîme", () => {
    const lifted = volatile(StatusType.Telekinesis, 3);
    const { engine, caster, foe } = playMove("tackle", {
      caster: { moveIds: ["tackle", "fissure"] },
      foe: lifted,
    });
    const fissure = buildMoveRegistry().get("fissure");

    expect(fissure && engine.ohkoImmunityAgainst(caster, fissure, foe)).toBe("type");
  });
});
