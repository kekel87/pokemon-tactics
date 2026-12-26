import { PlayerId } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import { AiTeamMemory } from "./AiTeamMemory";
import { createBattle } from "./BattleSetup";

describe("AiTeamMemory", () => {
  const { state } = createBattle();
  const active = state.pokemon.get(state.activePokemonId)?.playerId ?? PlayerId.Player1;
  const other = active === PlayerId.Player1 ? PlayerId.Player2 : PlayerId.Player1;

  it("counts a position once, however many times it is shown", () => {
    const memory = new AiTeamMemory(active);
    memory.observe(state, 3);
    memory.observe(state, 3);
    expect(memory.repetition).toBe(0);

    memory.observe(state, 5);
    expect(memory.repetition).toBe(1);
  });

  it("leaves the other side's turns out", () => {
    const memory = new AiTeamMemory(other);
    memory.observe(state, 3);
    memory.observe(state, 5);
    expect(memory.repetition).toBe(0);
  });
});
