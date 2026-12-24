import { describe, expect, it } from "vitest";
import { MockPokemon } from "../../testing/mock-pokemon";
import { trainerDamage } from "./adventure-battle-state";

describe("trainerDamage", () => {
  it("turns any damage on a trainer into a single hit", () => {
    const trainer = MockPokemon.fresh(MockPokemon.base, { isTrainer: true });
    expect(trainerDamage(trainer, 250)).toBe(1);
    expect(trainerDamage(trainer, 1)).toBe(1);
  });

  it("leaves no damage at zero, and damage on a Pokémon untouched", () => {
    const trainer = MockPokemon.fresh(MockPokemon.base, { isTrainer: true });
    expect(trainerDamage(trainer, 0)).toBe(0);
    expect(trainerDamage(MockPokemon.fresh(MockPokemon.base), 250)).toBe(250);
  });
});
