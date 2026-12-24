import { describe, expect, it } from "vitest";
import { occupantAt } from "../ai/threat-detection";
import { PlayerId } from "../enums/player-id";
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

  it.each(["healing-wish", "revival-blessing"])(
    "leaves a captured Pokémon where it is for %s, and raises the one knocked out on its tile",
    (moveId) => {
      const { engine, state } = setupMove(moveId, { ally: DOWN });
      state.adventure = {
        bags: {},
        wildPlayerIds: [PlayerId.Player1],
        trainerKoCountdown: {},
        capturedIds: ["ally"],
        healedIds: [],
      };
      expect(engine.previewRaisedMon("caster", moveId, ALLY_TILE)).toBeNull();
      expect(occupantAt(state, ALLY_TILE)).toBeUndefined();

      const ally = state.pokemon.get("ally");
      if (ally === undefined) {
        throw new Error("the ally is missing");
      }
      state.pokemon.set("fallen", { ...ally, id: "fallen" });

      expect(engine.previewRaisedMon("caster", moveId, ALLY_TILE)?.pokemon.id).toBe("fallen");
      expect(occupantAt(state, ALLY_TILE)?.id).toBe("fallen");
    },
  );
});
