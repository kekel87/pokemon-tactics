import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { eventTypes, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Massue Liane (ivy-cudgel)", () => {
  it("lands a critical hit one time in eight", () => {
    const critsAt = (roll: number) => {
      vi.spyOn(Math, "random").mockReturnValue(roll);
      return eventTypes(playMove("ivy-cudgel").events).includes(BattleEventType.CriticalHit);
    };
    expect(critsAt(0.12)).toBe(true);
    expect(critsAt(0.13)).toBe(false);
  });

  it("reaches a foe two tiles away", () => {
    const at = { x: 4, y: 2 };
    expect(playMove("ivy-cudgel", { at, foe: { position: at } }).foe.currentHp).toBeLessThan(400);
  });
});
