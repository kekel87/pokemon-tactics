import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { DefensiveKind } from "../../enums/defensive-kind";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
import { StatusType } from "../../enums/status-type";
import {
  CASTER_TILE,
  endTurnsUntil,
  type PlayedMove,
  playMove,
  selectableMoves,
} from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const at = CASTER_TILE;

function canWalk({ engine }: PlayedMove, playerId: PlayerId): boolean {
  return engine.getLegalActions(playerId).some((action) => action.kind === ActionKind.Move);
}

describe("Verrou Enchanté (fairy-lock)", () => {
  it("keeps everyone where they stand for their next turn, its user too, then lets go", () => {
    const battle = playMove("fairy-lock", { at, foe: { moveIds: ["tackle"] } });

    endTurnsUntil(battle, "foe");
    expect(canWalk(battle, PlayerId.Player2)).toBe(false);
    expect(selectableMoves(battle, PlayerId.Player2)).toContain("tackle");
    endTurnsUntil(battle, "caster");
    expect(canWalk(battle, PlayerId.Player1)).toBe(false);

    endTurnsUntil(battle, "foe");
    expect(canWalk(battle, PlayerId.Player2)).toBe(true);
    endTurnsUntil(battle, "caster");
    expect(canWalk(battle, PlayerId.Player1)).toBe(true);
  });

  it("reaches its own camp and goes through Vigilance and a Clone", () => {
    const activeDefense = { kind: DefensiveKind.CraftyShield, appliedAtAction: 0 };
    const { foe, ally } = playMove("fairy-lock", {
      at,
      foe: { activeDefense, substituteHp: 100 },
      ally: {},
    });

    for (const pokemon of [foe, ally()]) {
      expect(pokemon.volatileStatuses[0]).toMatchObject({
        type: StatusType.Trapped,
        remainingTurns: 1,
      });
    }
  });

  it("does not hold a Ghost, nor its user if it is one", () => {
    const typeOverride = [PokemonType.Ghost];
    const { caster, foe } = playMove("fairy-lock", {
      at,
      caster: { typeOverride },
      foe: { typeOverride },
    });

    expect(foe.volatileStatuses).toEqual([]);
    expect(caster.volatileStatuses).toEqual([]);
  });

  it("holds a target pushed away, as does Myria-Vagues within its reach", () => {
    for (const trap of [
      { type: StatusType.Trapped, remainingTurns: 1 },
      { type: StatusType.Trapped, remainingTurns: -1, sourceId: "caster", linkRadius: 2 },
    ]) {
      const { foe } = playMove("dragon-tail", { foe: { volatileStatuses: [trap] } });

      expect(foe.position).toEqual({ x: 4, y: 2 });
      expect(foe.volatileStatuses).toContainEqual(trap);
    }
  });

  it("lets go of a target pushed out of the grip of Étreinte", () => {
    const { foe } = playMove("dragon-tail", {
      foe: {
        volatileStatuses: [
          {
            type: StatusType.Trapped,
            remainingTurns: 4,
            sourceId: "caster",
            damagePerTurn: 1 / 8,
          },
        ],
      },
    });
    expect(foe.volatileStatuses).toEqual([]);
  });
});
