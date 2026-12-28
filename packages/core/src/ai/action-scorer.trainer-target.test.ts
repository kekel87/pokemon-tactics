import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { PlayerId } from "../enums/player-id";
import { buildMoveRegistry } from "../testing/build-move-registry";
import { buildMoveTestEngine } from "../testing/build-move-test-engine";
import { MockPokemon } from "../testing/mock-pokemon";
import type { AiProfile } from "../types/ai-profile";
import { scoreAction } from "./action-scorer";
import { EASY_PROFILE, HARD_PROFILE, MEDIUM_PROFILE } from "./ai-profiles";

function scoresOf(profile: AiProfile, moveId = "tackle", trainerSide: PlayerId = PlayerId.Player1) {
  const caster = MockPokemon.fresh(MockPokemon.base, {
    id: "caster",
    playerId: PlayerId.Player2,
    position: { x: 2, y: 2 },
    moveIds: [moveId],
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player1,
    position: { x: 2, y: 1 },
  });
  const trainer = MockPokemon.fresh(MockPokemon.base, {
    id: "trainer",
    playerId: trainerSide,
    isTrainer: true,
    moveIds: [],
    position: { x: 2, y: 3 },
  });
  const { engine, state } = buildMoveTestEngine([caster, foe, trainer], {
    activePokemonId: caster.id,
  });
  const score = (target: typeof foe) =>
    scoreAction(
      {
        kind: ActionKind.UseMove,
        pokemonId: caster.id,
        moveId,
        targetPosition: target.position,
      },
      state,
      buildMoveRegistry(),
      engine,
      profile,
    );
  return { onFoe: score(foe), onTrainer: score(trainer), engine };
}

describe("a trainer is a lesser target than a Pokemon (plan 255)", () => {
  it("is not taken for a knock-out by a profile that reads damage", () => {
    const { onFoe, onTrainer } = scoresOf(HARD_PROFILE);
    expect(onTrainer).toBeLessThan(onFoe);
  });

  it("is not taken for a knock-out by a profile that guesses damage from power", () => {
    const { onFoe, onTrainer } = scoresOf(EASY_PROFILE);
    expect(onTrainer).toBeLessThan(onFoe);
  });

  it("is never aimed at by a move that only brings a status or a stat change", () => {
    for (const moveId of ["lovely-kiss", "taunt", "roar"]) {
      expect(scoresOf(MEDIUM_PROFILE, moveId).onTrainer, moveId).toBeLessThan(0);
    }
    expect(scoresOf(MEDIUM_PROFILE, "lovely-kiss").onFoe).toBeGreaterThan(0);
  });

  it("gets no healing move from its own Pokemon", () => {
    for (const moveId of ["heal-pulse", "purify"]) {
      const { onTrainer } = scoresOf(MEDIUM_PROFILE, moveId, PlayerId.Player2);
      expect(onTrainer, moveId).toBeLessThan(0);
    }
  });

  it("reads one hit in the damage estimate", () => {
    const { engine } = scoresOf(HARD_PROFILE);
    expect(engine.estimateDamage("caster", "tackle", "trainer")).toMatchObject({ min: 1, max: 1 });
  });
});
