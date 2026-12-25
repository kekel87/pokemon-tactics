import { getCatalogMoves, loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { buildMoveTestEngine, MockPokemon } from "../testing";
import { ctTempoOfCost } from "./ct-costs";

describe("coût en temps au constructeur d'équipe", () => {
  it("est celui du combat, pour toutes les capacités du catalogue", () => {
    const catalog = getCatalogMoves();
    const { engine, state } = buildMoveTestEngine([
      MockPokemon.fresh(MockPokemon.base, { id: "caster", moveIds: catalog.map(({ id }) => id) }),
    ]);
    state.activePokemonId = "caster";
    const shown = catalog.map(({ id, costTempo }) => [id, costTempo]);
    const paid = catalog.map(({ id }) => [id, ctTempoOfCost(engine.previewMoveCtCost(id).base)]);

    expect(catalog).toHaveLength(loadData().moves.length);
    expect(shown).toEqual(paid);
    expect(shown).toContainEqual(["magnitude", ctTempoOfCost(600)]);
  });
});
