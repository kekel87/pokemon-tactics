import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusType } from "../../enums/status-type";
import { foreseenDamage, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Fureur Ardente (fiery-wrath)", () => {
  it("reaches everyone within two tiles", () => {
    const battle = playMove("fiery-wrath", {
      at: { x: 2, y: 2 },
      ally: { position: { x: 2, y: 4 } },
    });
    expect(foreseenDamage(battle)).toBeGreaterThan(0);
    expect(battle.ally().currentHp).toBeLessThan(400);
  });

  it("frightens one time in five", () => {
    const frightenedAt = (roll: number) => {
      vi.spyOn(Math, "random").mockReturnValue(roll);
      return playMove("fiery-wrath", { at: { x: 2, y: 2 } }).foe.volatileStatuses.some(
        ({ type }) => type === StatusType.Flinch,
      );
    };
    expect(frightenedAt(0.19)).toBe(true);
    expect(frightenedAt(0.21)).toBe(false);
  });
});
