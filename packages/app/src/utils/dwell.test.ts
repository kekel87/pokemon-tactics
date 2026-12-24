import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDwell } from "./dwell";

const DELAY_MS = 150;

describe("createDwell", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("acts once the pointer has stayed for the delay, not before", () => {
    const action = vi.fn();
    createDwell(DELAY_MS).start(action);

    vi.advanceTimersByTime(DELAY_MS - 1);
    expect(action).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(action).toHaveBeenCalledTimes(1);
  });

  it("does nothing for a cell left before the delay", () => {
    const action = vi.fn();
    const dwell = createDwell(DELAY_MS);
    dwell.start(action);

    vi.advanceTimersByTime(DELAY_MS - 1);
    dwell.cancel();
    vi.advanceTimersByTime(DELAY_MS);

    expect(action).not.toHaveBeenCalled();
  });

  it("acts only for the last cell of a crossing", () => {
    const crossed = vi.fn();
    const reached = vi.fn();
    const dwell = createDwell(DELAY_MS);
    dwell.start(crossed);
    vi.advanceTimersByTime(DELAY_MS - 1);
    dwell.start(reached);
    vi.advanceTimersByTime(DELAY_MS);

    expect(crossed).not.toHaveBeenCalled();
    expect(reached).toHaveBeenCalledTimes(1);
  });
});
