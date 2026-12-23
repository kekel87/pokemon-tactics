import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EntryHazardKind } from "../../enums/entry-hazard-kind";
import { PlayerId } from "../../enums/player-id";
import { FOE_TILE, foreseenDamage, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const spikes = { kind: EntryHazardKind.Spikes, tile: FOE_TILE, layers: 1 };

describe("Vagues à Lames (ceaseless-edge)", () => {
  it("leaves Picots under the foe it hits, without hurting it twice", () => {
    const battle = playMove("ceaseless-edge");
    expect(battle.foe.currentHp).toBe(400 - foreseenDamage(battle));
    expect(battle.state.entryHazards).toEqual([spikes]);
  });

  it("leaves some under each foe of the arc", () => {
    const beside = { x: 3, y: 3 };
    const { state } = playMove("ceaseless-edge", {
      ally: { playerId: PlayerId.Player2, position: beside },
    });
    expect(state.entryHazards.map(({ tile }) => tile)).toEqual(
      expect.arrayContaining([FOE_TILE, beside]),
    );
  });

  it("leaves nothing on a miss, nor with Sans Limite, nor when its user falls", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.95);
    expect(playMove("ceaseless-edge").state.entryHazards).toEqual([]);
    vi.spyOn(Math, "random").mockReturnValue(0.3);
    const sheer = playMove("ceaseless-edge", { caster: { abilityId: "sheer-force" } });
    expect(sheer.state.entryHazards).toEqual([]);
    const fallen = playMove("ceaseless-edge", {
      caster: { currentHp: 5 },
      foe: { abilityId: "rough-skin" },
    });
    expect(fallen.state.entryHazards).toEqual([]);
  });

  it("is a cutting move", () => {
    const usual = foreseenDamage(playMove("ceaseless-edge"));
    const sharp = foreseenDamage(
      playMove("ceaseless-edge", { caster: { abilityId: "sharpness" } }),
    );
    expect(sharp).toBeGreaterThan(usual);
  });
});
