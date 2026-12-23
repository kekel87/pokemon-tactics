import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { DefensiveKind } from "../enums/defensive-kind";
import { Direction } from "../enums/direction";
import { PlayerId } from "../enums/player-id";
import { CASTER_TILE, FOE_TILE, setupMove } from "../testing";

function strike(moveId: string, foeFacing: Direction, kind: DefensiveKind = DefensiveKind.Protect) {
  const { engine, state } = setupMove(moveId, { foe: { orientation: foeFacing } });
  const foe = state.pokemon.get("foe");
  if (!foe) {
    throw new Error("no foe on the board");
  }
  foe.activeDefense = { kind, appliedAtAction: 0 };
  const isWasted = engine.isMoveWastedOn("caster", moveId, "foe", true);
  const targetPosition = engine
    .getLegalActions(PlayerId.Player1)
    .flatMap((action) => (action.kind === ActionKind.UseMove ? [action.targetPosition] : []))
    .find((tile) => tile.x === FOE_TILE.x && tile.y === FOE_TILE.y);
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId,
    targetPosition: targetPosition ?? CASTER_TILE,
  });
  const blocks = result.events.filter((event) => event.type === BattleEventType.DefenseTriggered);
  return { foe, isWasted, blocks: blocks.length };
}

describe("Abri against a whole move", () => {
  beforeEach(() => {
    vi.spyOn(Math, "random").mockReturnValue(0);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([DefensiveKind.Protect, DefensiveKind.Detect, DefensiveKind.SpikyShield])(
    "stops a status move from the front (%s)",
    (kind) => {
      const { foe, blocks, isWasted } = strike("thunder-wave", Direction.West, kind);
      expect(foe.statusEffects).toHaveLength(0);
      expect(blocks).toBe(1);
      expect(isWasted).toBe(true);
    },
  );

  it("lets a status move through from behind", () => {
    const { foe, blocks, isWasted } = strike("thunder-wave", Direction.East);
    expect(foe.statusEffects).toHaveLength(1);
    expect(blocks).toBe(0);
    expect(isWasted).toBe(false);
  });

  it("stops the push of a blow along with its damage, and says so once", () => {
    const { foe, blocks } = strike("dragon-tail", Direction.West);
    expect(foe.position).toEqual(FOE_TILE);
    expect(foe.currentHp).toBe(foe.maxHp);
    expect(blocks).toBe(1);
  });

  it("stops the ailment a blow carries", () => {
    const { foe } = strike("nuzzle", Direction.West);
    expect(foe.statusEffects).toHaveLength(0);
  });

  it("stops a drop in stats", () => {
    const { foe } = strike("growl", Direction.West);
    expect(foe.statStages.attack).toBe(0);
  });

  it("never stopped a move that slips past Abri", () => {
    const { blocks, isWasted } = strike("mean-look", Direction.West);
    expect(blocks).toBe(0);
    expect(isWasted).toBe(false);
  });
});
