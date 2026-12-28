import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, MockPokemon } from "../../testing";
import { SemiInvulnerableState } from "../../types/semi-invulnerable-state";

describe("mirror-move", () => {
  const user = () =>
    MockPokemon.fresh(MockPokemon.pidgey, {
      playerId: PlayerId.Player1,
      position: { x: 1, y: 1 },
      moveIds: ["mirror-move"],
    });

  it("copies the selected target's last used move (identity revealed)", () => {
    const foe = MockPokemon.fresh(MockPokemon.bulbasaur, {
      id: "foe-1",
      playerId: PlayerId.Player2,
      position: { x: 2, y: 1 },
      lastUsedMoveId: "razor-leaf",
    });
    const { engine } = buildMoveTestEngine([user(), foe], { random: () => 0 });

    const result = engine.prepareCalledMove("pidgey-1", "mirror-move", "foe-1");

    expect("failed" in result).toBe(false);
    if ("failed" in result) {
      return;
    }
    expect(result.reveal).toBe(true);
    expect(result.calledMoveId).toBe("razor-leaf");
  });

  it("fails when the target has not used a move yet", () => {
    const foe = MockPokemon.fresh(MockPokemon.bulbasaur, {
      id: "foe-1",
      playerId: PlayerId.Player2,
      position: { x: 2, y: 1 },
    });
    const { engine } = buildMoveTestEngine([user(), foe], { random: () => 0 });

    const result = engine.prepareCalledMove("pidgey-1", "mirror-move", "foe-1");

    expect("failed" in result).toBe(true);
  });

  it.each(["metronome", "mirror-move"])("fails on %s, which only calls another move", (last) => {
    const foe = MockPokemon.fresh(MockPokemon.bulbasaur, {
      id: "foe-1",
      playerId: PlayerId.Player2,
      position: { x: 2, y: 1 },
      lastUsedMoveId: last,
    });
    const { engine } = buildMoveTestEngine([user(), foe], { random: () => 0 });

    expect(engine.prepareCalledMove("pidgey-1", "mirror-move", "foe-1")).toEqual({ failed: true });

    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "pidgey-1",
      moveId: "mirror-move",
      targetPosition: { x: 2, y: 1 },
    });
    expect(events.map(({ type }) => type)).toContain(BattleEventType.MoveCopyFailed);
  });

  it("foretells a copied two-turn move, which strikes at once, in vain on a foe out of reach", () => {
    const foe = MockPokemon.fresh(MockPokemon.bulbasaur, {
      id: "foe-1",
      playerId: PlayerId.Player2,
      position: { x: 2, y: 1 },
      lastUsedMoveId: "razor-wind",
      semiInvulnerableState: SemiInvulnerableState.Burrowing,
    });
    const { engine } = buildMoveTestEngine([user(), foe], { random: () => 0 });

    engine.prepareCalledMove("pidgey-1", "mirror-move", "foe-1");

    expect(engine.previewMove("pidgey-1", "mirror-move", "foe-1")?.isInVain).toBe(true);
  });
});
