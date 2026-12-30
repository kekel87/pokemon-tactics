import { type BattleEvent, BattleEventType, PlayerId } from "@pokemon-tactic/core";
import { MockBattle, MockPokemon } from "@pokemon-tactic/core/testing";
import type { CombatPokemonHandle } from "@pokemon-tactic/render-ports";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { trainerReactions } from "./trainer-reactions";

function trainer() {
  const played: string[] = [];
  const handle = {
    playOnce: (animation: string) => played.push(animation),
    animationDurationMs: () => 500,
    setKnockedOut: () => played.push("knees"),
  } as unknown as CombatPokemonHandle;
  return { handle, played };
}

function camps() {
  const red = trainer();
  const scout = trainer();
  const camper = trainer();
  const state = MockBattle.stateFrom([
    { ...MockPokemon.base, id: "mine", playerId: PlayerId.Player1 },
    { ...MockPokemon.base, id: "theirs", playerId: PlayerId.Player2 },
  ]);
  const reactions = trainerReactions(
    state,
    new Map([
      [PlayerId.Player1, [red.handle]],
      [PlayerId.Player2, [scout.handle, camper.handle]],
    ]),
  );
  return { red: red.played, scout: scout.played, camper: camper.played, reactions };
}

describe("trainer reactions", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("orders its own camp's attacks and shows its vexation at its own KOs", () => {
    const { red, scout, reactions } = camps();
    reactions.observe({ type: BattleEventType.MoveStarted, attackerId: "mine" } as BattleEvent);
    reactions.observe({ type: BattleEventType.PokemonKo, pokemonId: "theirs" } as BattleEvent);
    expect(red).toEqual(["Command"]);
    expect(scout).toEqual(["Hurt"]);
  });

  it("lets only the trainer who sent the Pokémon react, when known", () => {
    const amy = trainer();
    const mimi = trainer();
    const state = MockBattle.stateFrom([
      { ...MockPokemon.base, id: "hers", playerId: PlayerId.Player2 },
    ]);
    const reactions = trainerReactions(
      state,
      new Map([[PlayerId.Player2, [amy.handle, mimi.handle]]]),
      (pokemonId) => (pokemonId === "hers" ? mimi.handle : undefined),
    );
    reactions.observe({ type: BattleEventType.PokemonKo, pokemonId: "hers" } as BattleEvent);
    expect(amy.played).toEqual([]);
    expect(mimi.played).toEqual(["Hurt"]);
  });

  it("every winner celebrates until the scene goes away, the loser falls to its knees", () => {
    const { red, scout, camper, reactions } = camps();
    reactions.observe({
      type: BattleEventType.BattleEnded,
      winnerId: PlayerId.Player2,
    } as BattleEvent);
    vi.advanceTimersByTime(2000);
    expect(red).toEqual(["knees"]);
    expect(scout).toEqual(["Celebrate", "Celebrate"]);
    reactions.dispose();
    vi.advanceTimersByTime(10_000);
    expect(camper).toEqual(["Celebrate", "Celebrate"]);
  });
});
