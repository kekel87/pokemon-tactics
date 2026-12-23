import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusType } from "../../enums/status-type";
import { foreseenDamage, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Bise Glaciaire (mountain-gale)", () => {
  it("reaches three tiles away", () => {
    const at = { x: 5, y: 2 };
    expect(
      foreseenDamage(playMove("mountain-gale", { at, foe: { position: at } })),
    ).toBeGreaterThan(0);
  });

  it("frightens three times out of ten", () => {
    const frightenedAt = (roll: number) => {
      vi.spyOn(Math, "random").mockReturnValue(roll);
      return playMove("mountain-gale").foe.volatileStatuses.some(
        ({ type }) => type === StatusType.Flinch,
      );
    };
    expect(frightenedAt(0.29)).toBe(true);
    expect(frightenedAt(0.31)).toBe(false);
  });
});
