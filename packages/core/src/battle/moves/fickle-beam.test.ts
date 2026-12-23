import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { eventTypes, playMove, setupMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const MOVE = "fickle-beam";

function forecast(options: Parameters<typeof setupMove>[1] = {}) {
  const damage = setupMove(MOVE, options).engine.previewMove("caster", MOVE, "foe")?.damage;
  if (!damage) {
    throw new Error("no forecast");
  }
  return damage;
}

describe("Laser Hasard (fickle-beam)", () => {
  it("strikes plainly most of the time", () => {
    const { events, foe } = playMove(MOVE);
    expect(eventTypes(events)).not.toContain(BattleEventType.AllOutAttack);
    expect(foe.maxHp - foe.currentHp).toBeLessThan(forecast().max / 1.5);
  });

  it("doubles its power three times in ten, and says so before it lands", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.29);
    const { events, foe } = playMove(MOVE);
    const types = eventTypes(events);
    expect(types.indexOf(BattleEventType.AllOutAttack)).toBeGreaterThan(-1);
    expect(types.indexOf(BattleEventType.AllOutAttack)).toBeLessThan(
      types.indexOf(BattleEventType.DamageDealt),
    );
    expect(foe.maxHp - foe.currentHp).toBeGreaterThan(forecast().max / 1.5);
  });

  it.each([0.01, 0.29, 0.3, 0.99])("stays inside its forecast on a draw of %d", (draw) => {
    vi.spyOn(Math, "random").mockReturnValue(draw);
    const foe = { abilityId: "shell-armor" };
    const { min, max } = forecast({ foe });
    const battle = playMove(MOVE, { foe });
    const dealt = battle.foe.maxHp - battle.foe.currentHp;
    expect(dealt).toBeGreaterThanOrEqual(min);
    expect(dealt).toBeLessThanOrEqual(max);
  });

  it("weighs the average draw", () => {
    const { max, likely } = forecast();
    expect(likely).toBe(Math.floor(max * 0.65));
  });
});
