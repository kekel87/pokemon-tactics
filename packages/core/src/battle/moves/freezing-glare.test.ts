import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusType } from "../../enums/status-type";
import { foreseenDamage, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Regard Glaçant (freezing-glare)", () => {
  it("goes through a line of four tiles", () => {
    const battle = playMove("freezing-glare", { ally: { position: { x: 5, y: 2 } } });
    expect(foreseenDamage(battle)).toBeGreaterThan(0);
    expect(battle.ally().currentHp).toBeLessThan(400);
  });

  it("freezes one time in ten", () => {
    expect(playMove("freezing-glare").foe.statusEffects).toEqual([]);
    vi.spyOn(Math, "random").mockReturnValue(0.09);
    expect(playMove("freezing-glare").foe.statusEffects[0]?.type).toBe(StatusType.Frozen);
  });
});
