import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { Direction } from "../enums/direction";
import { PlayerId } from "../enums/player-id";
import { FOE_TILE, playMove, setupMove } from "../testing";

const EAST_OF_FOE = { x: FOE_TILE.x + 2, y: FOE_TILE.y };
const SOUTH_OF_FOE = { x: FOE_TILE.x, y: FOE_TILE.y + 2 };
const HP = 400;

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** Bomb-Beurk thrown right on the foe, who faces `orientation`. */
function blastDamage(from: { x: number; y: number }, orientation: Direction): number {
  return (
    HP - playMove("sludge-bomb", { caster: { position: from }, foe: { orientation } }).foe.currentHp
  );
}

it.each([
  [EAST_OF_FOE, Direction.East, Direction.West],
  [SOUTH_OF_FOE, Direction.South, Direction.North],
])(
  "a blast on a mon hurts it less facing the thrower than from behind (%o)",
  (from, face, back) => {
    const flank = face === Direction.East ? Direction.North : Direction.East;

    expect(blastDamage(from, face)).toBeLessThan(blastDamage(from, flank));
    expect(blastDamage(from, flank)).toBeLessThan(blastDamage(from, back));
  },
);

it("announces the damage of a blast seen from the thrower", () => {
  const options = { caster: { position: EAST_OF_FOE }, foe: { orientation: Direction.East } };
  const { engine } = setupMove("sludge-bomb", options);
  const forecast = engine.estimateDamage("caster", "sludge-bomb", "foe", FOE_TILE);
  const dealt = blastDamage(EAST_OF_FOE, Direction.East);

  expect(dealt).toBeGreaterThanOrEqual(forecast?.min ?? Number.POSITIVE_INFINITY);
  expect(dealt).toBeLessThanOrEqual(forecast?.max ?? 0);
});

it("a blast set off by a wall comes from the thrower for the mon in front of it", () => {
  const behindWall = { x: FOE_TILE.x + 2, y: FOE_TILE.y };
  const thrown = (orientation: Direction): number => {
    const { engine, state } = setupMove("sludge-bomb", {
      caster: { position: { x: 1, y: FOE_TILE.y } },
      foe: { orientation },
    });
    const wall = state.grid[FOE_TILE.y]?.[FOE_TILE.x + 1];
    if (!wall) {
      throw new Error("the board is too small");
    }
    wall.height = 3;
    const { success } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "sludge-bomb",
      targetPosition: behindWall,
    });
    expect(success).toBe(true);
    return HP - (state.pokemon.get("foe")?.currentHp ?? HP);
  };

  expect(thrown(Direction.West)).toBeGreaterThan(0);
  expect(thrown(Direction.West)).toBeLessThan(thrown(Direction.East));
});
