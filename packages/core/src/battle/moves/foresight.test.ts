import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PokemonType } from "../../enums/pokemon-type";
import { StatName } from "../../enums/stat-name";
import { StatusType } from "../../enums/status-type";
import { damageTo, playMove, volatile, ZERO_STAT_STAGES } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Clairvoyance (foresight)", () => {
  it("opens a Ghost to Normal moves", () => {
    const ghost = { typeOverride: [PokemonType.Ghost] };
    expect(damageTo(playMove("tackle", { foe: ghost }).events, "foe")).toBe(0);
    const { events } = playMove("tackle", {
      foe: { ...ghost, ...volatile(StatusType.Identified) },
    });
    expect(damageTo(events, "foe")).toBeGreaterThan(0);
  });

  it("ignores raised evasion", () => {
    const statStages = { ...ZERO_STAT_STAGES, [StatName.Evasion]: 6 };
    vi.spyOn(Math, "random").mockReturnValue(0.9);
    expect(damageTo(playMove("tackle", { foe: { statStages } }).events, "foe")).toBe(0);
    const { events } = playMove("tackle", {
      foe: { statStages, ...volatile(StatusType.Identified) },
    });
    expect(damageTo(events, "foe")).toBeGreaterThan(0);
  });

  it("shows in the forecast", () => {
    const { engine } = playMove("tackle", {
      foe: { typeOverride: [PokemonType.Ghost], ...volatile(StatusType.Identified) },
    });

    expect(engine.estimateDamage("caster", "tackle", "foe")?.effectiveness).toBe(1);
  });

  it("opens a Ghost to Tout ou Rien", () => {
    const { events } = playMove("final-gambit", {
      foe: { typeOverride: [PokemonType.Ghost], ...volatile(StatusType.Identified) },
    });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
  });
});
