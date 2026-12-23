import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { HeldItemId } from "../../enums/held-item-id";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { StatusType } from "../../enums/status-type";
import { endActiveTurn, endTurnsUntil, type PlayedMove, playMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** The foe two tiles away, out of the smallest range of the blast. */
const FAR_TILE = { x: 4, y: 2 };

function syrup(options: Parameters<typeof playMove>[1] = {}): PlayedMove {
  return playMove("syrup-bomb", {
    ...options,
    at: FAR_TILE,
    foe: { position: FAR_TILE, ...options.foe },
  });
}
const isCovered = (pokemon: PokemonInstance): boolean =>
  pokemon.volatileStatuses.some(({ type }) => type === StatusType.SyrupCovered);
const speedOf = (pokemon: PokemonInstance): number => pokemon.statStages[StatName.Speed];
/** Up to the end of the foe's next turn. */
function endFoeTurn(battle: PlayedMove): void {
  if (battle.state.activePokemonId !== "foe") {
    endTurnsUntil(battle, "foe");
  }
  endActiveTurn(battle.engine, battle.foe.orientation);
}

describe("Bombe au Sirop (syrup-bomb)", () => {
  it("covers the target, whose Speed drops at the end of its three next turns only", () => {
    const battle = syrup();
    expect(battle.events).toContainEqual({
      type: BattleEventType.StatusApplied,
      targetId: "foe",
      status: StatusType.SyrupCovered,
    });
    expect(speedOf(battle.foe)).toBe(0);
    for (const stage of [-1, -2, -3]) {
      expect(isCovered(battle.foe)).toBe(true);
      endFoeTurn(battle);
      expect(speedOf(battle.foe)).toBe(stage);
    }
    expect(isCovered(battle.foe)).toBe(false);
    endFoeTurn(battle);
    expect(speedOf(battle.foe)).toBe(-3);
  });

  it("covers everybody in the blast", () => {
    const battle = syrup({
      ally: { playerId: PlayerId.Player2, position: { x: 4, y: 3 } },
    });
    expect(isCovered(battle.ally())).toBe(true);
  });

  it("neither stacks nor starts over", () => {
    const battle = syrup({
      foe: {
        volatileStatuses: [
          { type: StatusType.SyrupCovered, remainingTurns: 1, sourceId: "caster" },
        ],
      },
    });
    expect(battle.foe.volatileStatuses).toHaveLength(1);
    expect(battle.foe.volatileStatuses[0]?.remainingTurns).toBe(1);
  });

  it("dries up when its user faints", () => {
    const battle = playMove("memento", {
      ally: {},
      foe: {
        volatileStatuses: [
          { type: StatusType.SyrupCovered, remainingTurns: 2, sourceId: "caster" },
        ],
      },
    });
    expect(battle.caster.currentHp).toBe(0);
    expect(isCovered(battle.foe)).toBe(false);
    expect(battle.events).toContainEqual({
      type: BattleEventType.StatusRemoved,
      targetId: "foe",
      status: StatusType.SyrupCovered,
    });
  });

  it("is kept off by Abri, a Clone, Écran Poudre, Cape Obscure and Pare-Balles", () => {
    for (const foe of [
      { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
      { substituteHp: 300 },
      { abilityId: "shield-dust" },
      { heldItemId: HeldItemId.CovertCloak },
      { abilityId: "bulletproof" },
    ]) {
      expect(isCovered(syrup({ foe }).foe), JSON.stringify(foe)).toBe(false);
    }
  });

  it("is a drop by a foe: Corps Sain stops it, Acharné answers it, Garde Magik does nothing", () => {
    const after = (abilityId: string): PokemonInstance => {
      const battle = syrup({ foe: { abilityId } });
      endFoeTurn(battle);
      return battle.foe;
    };
    expect(speedOf(after("clear-body"))).toBe(0);
    expect(after("defiant").statStages[StatName.Attack]).toBe(2);
    expect(speedOf(after("magic-guard"))).toBe(-1);
  });
});
