import { getResolvedAtlas } from "@pokemon-tactic/view-core";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { restingSprite } from "./resting-sprite";

vi.mock("@pokemon-tactic/view-core", () => ({ hasSprite: () => true, getResolvedAtlas: vi.fn() }));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("reports a sprite that fails to load, and tries again later rather than at every frame", async () => {
  const report = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const failure = new Error("Sprite not loaded");
  const load = vi.mocked(getResolvedAtlas).mockImplementation(() => {
    throw failure;
  });

  expect(restingSprite("pidgey")).toBeNull();
  await vi.advanceTimersByTimeAsync(100);
  expect(restingSprite("pidgey")).toBeNull();
  expect(load).toHaveBeenCalledOnce();
  expect(report).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("pidgey"), failure);

  await vi.advanceTimersByTimeAsync(10_000);
  restingSprite("pidgey");
  expect(load).toHaveBeenCalledTimes(2);
});
