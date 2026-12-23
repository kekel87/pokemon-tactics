import { loadData } from "@pokemon-tactic/data";
import { expect, it } from "vitest";
import { surelyHitsTwice } from "./surely-hits-twice";

const MOVES = new Map(loadData().moves.map((move) => [move.id, move]));

it.each([
  ["double-kick", true],
  ["beat-up", true],
  ["fury-attack", true],
  ["triple-kick", false],
  ["tackle", false],
])("%s surely hits twice: %s", (moveId, expected) => {
  const move = MOVES.get(moveId);
  if (!move) {
    throw new Error(`unknown move ${moveId}`);
  }

  expect(surelyHitsTwice(move)).toBe(expected);
});
