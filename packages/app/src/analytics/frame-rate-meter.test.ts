import { afterEach, describe, expect, it, vi } from "vitest";
import { startFrameRateMeter } from "./frame-rate-meter";

afterEach(() => vi.unstubAllGlobals());

/** Joue des images aux instants donnés (en ms) et rend le palier mesuré. */
function measure(times: readonly number[]): string | null {
  const callbacks: ((now: number) => void)[] = [];
  vi.stubGlobal("requestAnimationFrame", (callback: (now: number) => void) => {
    return callbacks.push(callback);
  });
  vi.stubGlobal("cancelAnimationFrame", () => undefined);
  const meter = startFrameRateMeter();
  for (const time of times) {
    callbacks.at(-1)?.(time);
  }
  return meter.stop();
}

function every(gapMs: number, durationMs: number, from = 0): number[] {
  return Array.from({ length: Math.floor(durationMs / gapMs) + 1 }, (_, i) => from + i * gapMs);
}

describe("startFrameRateMeter", () => {
  it.each([
    [1000 / 60, ">=50"],
    [25, "30-49"],
    [50, "15-29"],
    [100, "<15"],
  ])("une image toutes les %s ms donne %s", (gapMs, bucket) => {
    expect(measure(every(gapMs, 10_000))).toBe(bucket);
  });

  it("ne dit rien d'un combat regardé trop peu de temps", () => {
    expect(measure(every(20, 3000))).toBeNull();
  });

  it("🔴 ne prend pas un onglet caché pour une lenteur", () => {
    expect(measure([...every(16, 6000), ...every(16, 6000, 600_000)])).toBe(">=50");
  });
});
