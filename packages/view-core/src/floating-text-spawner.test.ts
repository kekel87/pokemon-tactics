import { BattleEventType } from "@pokemon-tactic/core";
import { MockBattle, MockPokemon } from "@pokemon-tactic/core/testing";
import { describe, expect, it, vi } from "vitest";
import type { FloatingTextContext } from "./floating-text-content";
import { createFloatingTextSpawner } from "./floating-text-spawner";

const context: FloatingTextContext = {
  getPokemonName: (id) => id,
  getAbilityName: () => null,
  getItemName: () => null,
  getCurrentHp: () => 10,
  translate: (key) => key,
  getLanguage: () => "fr",
};

function setup() {
  const ally = MockPokemon.fresh(MockBattle.player1Fast, { id: "ally", position: { x: 2, y: 3 } });
  const state = MockBattle.stateFrom([ally]);
  const sink = { spawnFloatingText: vi.fn(), spawnFloatingIcon: vi.fn() };
  const spawn = createFloatingTextSpawner(sink, state, context, (itemId) => `icon:${itemId}`);
  return { sink, spawn };
}

describe("createFloatingTextSpawner", () => {
  it("floats the item's icon over the Pokémon a trainer heals", () => {
    const { sink, spawn } = setup();
    spawn({
      type: BattleEventType.AdventureItemUsed,
      userId: "trainer",
      targetId: "ally",
      targetPosition: { x: 2, y: 3 },
      itemId: "potion",
      hpRestored: 20,
    });
    expect(sink.spawnFloatingIcon).toHaveBeenCalledWith({ x: 2, y: 3 }, "icon:potion", {
      delayMs: 0,
    });
    expect(sink.spawnFloatingText).toHaveBeenCalledOnce();
  });

  it("floats the icon of an item lost on an empty tile, with no text", () => {
    const { sink, spawn } = setup();
    spawn({
      type: BattleEventType.AdventureItemUsed,
      userId: "trainer",
      targetPosition: { x: 4, y: 4 },
      itemId: "potion",
      hpRestored: 0,
    });
    expect(sink.spawnFloatingIcon).toHaveBeenCalledWith({ x: 4, y: 4 }, "icon:potion", {
      delayMs: 0,
    });
    expect(sink.spawnFloatingText).not.toHaveBeenCalled();
  });

  it("floats no icon for other events", () => {
    const { sink, spawn } = setup();
    spawn({ type: BattleEventType.PokemonKo, pokemonId: "ally", countdownStart: 0 });
    expect(sink.spawnFloatingIcon).not.toHaveBeenCalled();
  });
});
