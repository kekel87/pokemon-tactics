import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusType } from "../../enums/status-type";
import { foreseenDamage, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Vapeur Féérique (strange-steam)", () => {
  it("spreads to everyone next to its user", () => {
    const battle = playMove("strange-steam", { at: { x: 2, y: 2 }, ally: {} });
    expect(foreseenDamage(battle)).toBeGreaterThan(0);
    expect(battle.ally().currentHp).toBeLessThan(400);
  });

  it("confuses one time in five", () => {
    const confusedAt = (roll: number) => {
      vi.spyOn(Math, "random").mockReturnValue(roll);
      return playMove("strange-steam", { at: { x: 2, y: 2 } }).foe.volatileStatuses.some(
        ({ type }) => type === StatusType.Confused,
      );
    };
    expect(confusedAt(0.19)).toBe(true);
    expect(confusedAt(0.21)).toBe(false);
  });
});
