import { describe, expect, it } from "vitest";
import { PlayerId } from "../enums/player-id";
import { MockMove, MockPokemon } from "../testing";
import { findDampInTargets } from "./damp-system";

const plainTarget = MockPokemon.fresh(MockPokemon.base, {
  id: "plain",
  playerId: PlayerId.Player2,
});
const dampTarget = MockPokemon.fresh(MockPokemon.base, {
  id: "damp",
  playerId: PlayerId.Player2,
  abilityId: "damp",
});

const attacker = MockPokemon.fresh(MockPokemon.base, { id: "attacker" });
const explosion = MockMove.fresh(MockMove.physical, { id: "explosion", isExplosion: true });

describe("findDampInTargets — Moiteur (damp), relational", () => {
  it("returns undefined when no target carries Moiteur", () => {
    expect(findDampInTargets(attacker, [plainTarget], explosion)).toBeUndefined();
  });

  it("returns the Moiteur holder when it is among the targets", () => {
    expect(findDampInTargets(attacker, [plainTarget, dampTarget], explosion)?.id).toBe("damp");
  });

  it("returns undefined when the only Moiteur target is KO", () => {
    const koDamp = MockPokemon.fresh(MockPokemon.base, {
      id: "damp",
      playerId: PlayerId.Player2,
      abilityId: "damp",
      currentHp: 0,
    });
    expect(findDampInTargets(attacker, [plainTarget, koDamp], explosion)).toBeUndefined();
  });

  it("returns undefined for an empty target list", () => {
    expect(findDampInTargets(attacker, [], explosion)).toBeUndefined();
  });
});
