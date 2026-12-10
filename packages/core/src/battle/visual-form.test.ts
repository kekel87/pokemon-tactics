import { describe, expect, it } from "vitest";
import { BattleEventType } from "../enums/battle-event-type";
import { MockPokemon } from "../testing";
import { setVisualForm } from "./visual-form";

describe("setVisualForm", () => {
  it("sets the form and emits FormChanged with it", () => {
    const cherrim = MockPokemon.fresh(MockPokemon.base, { id: "c", definitionId: "cherrim" });

    const events = setVisualForm(cherrim, "cherrim-sunshine");

    expect(cherrim.formId).toBe("cherrim-sunshine");
    expect(events).toEqual([
      { type: BattleEventType.FormChanged, pokemonId: "c", formId: "cherrim-sunshine" },
    ]);
  });

  it("goes back to the definition's look with undefined", () => {
    const cherrim = MockPokemon.fresh(MockPokemon.base, {
      id: "c",
      definitionId: "cherrim",
      formId: "cherrim-sunshine",
    });

    const events = setVisualForm(cherrim, undefined);

    expect(cherrim.formId).toBeUndefined();
    expect(events).toEqual([
      { type: BattleEventType.FormChanged, pokemonId: "c", formId: "cherrim" },
    ]);
  });

  it("emits nothing when the form does not change", () => {
    const cherrim = MockPokemon.fresh(MockPokemon.base, { id: "c", definitionId: "cherrim" });

    expect(setVisualForm(cherrim, undefined)).toEqual([]);
  });
});
