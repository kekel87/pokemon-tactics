import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatName } from "../../enums/stat-name";
import { StatusType } from "../../enums/status-type";
import { ALLY_TILE, CASTER_TILE, playMove, volatile } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Saisie (snatch)", () => {
  const waiting = () => volatile(StatusType.Snatching, 1);

  it("steals an enemy's support move, once", () => {
    const { caster, foe } = playMove("swords-dance", { foe: waiting(), at: CASTER_TILE });

    expect(caster.statStages[StatName.Attack]).toBe(0);
    expect(foe.statStages[StatName.Attack]).toBe(2);
    expect(foe.volatileStatuses).toEqual([]);
  });

  it("leaves an ally's move alone, as well as one cast too far", () => {
    const beside = playMove("swords-dance", { ally: waiting(), at: CASTER_TILE });
    expect(beside.caster.statStages[StatName.Attack]).toBe(2);

    const far = playMove("swords-dance", {
      foe: { ...waiting(), position: { x: 5, y: 3 } },
      at: CASTER_TILE,
    });
    expect(far.caster.statStages[StatName.Attack]).toBe(2);
  });

  it("never steals a move that would knock the thief out", () => {
    const { foe } = playMove("lunar-dance", { foe: waiting(), ally: {}, at: ALLY_TILE });

    expect(foe.currentHp).toBe(400);
    expect(foe.volatileStatuses).toHaveLength(1);
  });

  it("isn't spent on Avale without any Stockage", () => {
    const { foe } = playMove("swallow", {
      foe: { ...waiting(), currentHp: 100, stockpileCount: 2 },
      at: CASTER_TILE,
    });

    expect(foe.currentHp).toBe(100);
    expect(foe.volatileStatuses).toHaveLength(1);
  });
});
