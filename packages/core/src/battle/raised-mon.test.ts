import { describe, expect, it } from "vitest";
import { ALLY_TILE, FOE_TILE, setupMove } from "../testing";

const DOWN = { currentHp: 0 };

describe("BattleEngine.previewRaisedMon", () => {
  it("names the ally Second Souffle brings back, and its HP", () => {
    const { engine } = setupMove("revival-blessing", { ally: DOWN });
    const raised = engine.previewRaisedMon("caster", "revival-blessing", ALLY_TILE);

    expect(raised).toMatchObject({ pokemon: { id: "ally" }, hp: 200, isRevived: true });
  });

  it("tells a full heal from a comeback for Vœu Soin", () => {
    const { engine } = setupMove("healing-wish", { ally: { currentHp: 10 } });
    const raised = engine.previewRaisedMon("caster", "healing-wish", ALLY_TILE);

    expect(raised).toMatchObject({ pokemon: { id: "ally" }, hp: 400, isRevived: false });
  });

  it.each([
    ["a standing ally for Second Souffle", "revival-blessing", ALLY_TILE],
    ["a foe for Second Souffle", "revival-blessing", FOE_TILE],
    ["an empty tile", "healing-wish", { x: 0, y: 0 }],
    ["any other move", "tackle", FOE_TILE],
  ])("is null for %s", (_case, moveId, tile) => {
    const { engine } = setupMove(moveId, { ally: {} });

    expect(engine.previewRaisedMon("caster", moveId, tile)).toBeNull();
  });
});
