import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { describe, expect, it } from "vitest";
import { BABYLON_MEGA_BURST_MS, BABYLON_MEGA_REVEAL_MS } from "./babylon-constants";
import { layoutMegaReveal, layoutMegaShell } from "./babylon-mega-evolution-effect";
import type { LayoutContext } from "./babylon-move-effect-layouts";

const CONTEXT: LayoutContext = {
  worldAt: ({ x, y }) => new Vector3(x, 0.5, y),
  groundAt: ({ x, y }) => new Vector3(x, 0, y),
  screenAngle: () => 0,
  screenOffset: (right, up) => new Vector3(right, up, 0),
};
const TILE = { x: 2, y: 2 };

describe("Mega Evolution effect", () => {
  it("keeps the shell shut without a gap, from its closing to the burst", () => {
    const shell = layoutMegaShell(CONTEXT, TILE, 1.5).filter(({ strip }) => strip === "mega-shell");
    let shutUntil = shell[0]?.startMs ?? 0;
    for (const { startMs, lifeMs } of shell) {
      expect(startMs).toBe(shutUntil);
      shutUntil = startMs + lifeMs;
    }
    expect(shutUntil).toBe(BABYLON_MEGA_BURST_MS);
  });

  it("has nothing left of the gathering light once the shell bursts", () => {
    const ends = layoutMegaShell(CONTEXT, TILE, 1.5).map(({ startMs, lifeMs }) => startMs + lifeMs);
    expect(Math.max(...ends)).toBeLessThanOrEqual(BABYLON_MEGA_BURST_MS);
  });

  it("puts the sign out before the Mega cries", () => {
    const ends = layoutMegaReveal(CONTEXT, TILE, 1.5).map(
      ({ startMs, lifeMs }) => startMs + lifeMs,
    );
    expect(Math.max(...ends)).toBeLessThanOrEqual(BABYLON_MEGA_REVEAL_MS);
  });

  it("closes a bigger shell on a bigger Pokémon", () => {
    const scaleFor = (height: number): number =>
      layoutMegaShell(CONTEXT, TILE, height).find(({ strip }) => strip === "mega-shell")?.scale ??
      0;
    expect(scaleFor(3)).toBeGreaterThan(scaleFor(1.5));
  });
});
