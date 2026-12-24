import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { Direction } from "../enums/direction";
import { FieldGlobalKind } from "../enums/field-global-kind";
import { HeldItemId } from "../enums/held-item-id";
import { MoveBlockReason } from "../enums/move-block-reason";
import { PlayerId } from "../enums/player-id";
import { StatusType } from "../enums/status-type";
import { Weather } from "../enums/weather";
import { CASTER_TILE, FOE_TILE, playMove, selectableMoves, setupMove, volatile } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const bound = (type: StatusType, moveId: string) => ({
  volatileStatuses: [{ type, remainingTurns: 3, moveId }],
});
const suffering = (type: StatusType) => ({ statusEffects: [{ type, remainingTurns: 3 }] });

describe("BattleEngine.moveBlockReason", () => {
  it.each<[MoveBlockReason, string, Partial<PokemonInstance>, Partial<PokemonInstance>?]>([
    [MoveBlockReason.Frozen, "tackle", suffering(StatusType.Frozen)],
    [MoveBlockReason.Asleep, "tackle", suffering(StatusType.Asleep)],
    [MoveBlockReason.NotAsleep, "snore", {}],
    [MoveBlockReason.Taunt, "thunder-wave", volatile(StatusType.Taunted)],
    [
      MoveBlockReason.Torment,
      "tackle",
      { ...volatile(StatusType.Tormented), previousTurnMoveId: "tackle" },
    ],
    [MoveBlockReason.Repeat, "gigaton-hammer", { previousTurnMoveId: "gigaton-hammer" }],
    [MoveBlockReason.Disable, "tackle", bound(StatusType.Disabled, "tackle")],
    [MoveBlockReason.Encore, "tackle", bound(StatusType.Encored, "ember")],
    [MoveBlockReason.HeldItem, "thunder-wave", { heldItemId: HeldItemId.AssaultVest }],
    [
      MoveBlockReason.Imprison,
      "tackle",
      {},
      { moveIds: ["tackle"], ...volatile(StatusType.Imprisoning) },
    ],
    [MoveBlockReason.HealBlock, "recover", volatile(StatusType.HealBlocked)],
    [MoveBlockReason.Grudge, "tackle", { grudgeLockedMoveIds: ["tackle"] }],
    [
      MoveBlockReason.ChoiceLock,
      "tackle",
      { heldItemId: HeldItemId.ChoiceBand, lockedMoveId: "ember" },
    ],
    [MoveBlockReason.LockIn, "tackle", { lockInMoveId: "outrage" }],
    [MoveBlockReason.FirstActionOnly, "fake-out", { lastActedAtAction: 1 }],
    [MoveBlockReason.OtherMovesFirst, "last-resort", { moveIds: ["last-resort", "tackle"] }],
    [MoveBlockReason.Spent, "revival-blessing", { hasRevivedAlly: true }],
    [MoveBlockReason.Spent, "no-retreat", { hasMadeLastStand: true }],
    [MoveBlockReason.NoBerry, "stuff-cheeks", {}],
    [MoveBlockReason.NoEatenBerry, "belch", {}],
    [MoveBlockReason.NothingToFling, "fling", {}],
    [MoveBlockReason.WrongSpecies, "dark-void", {}],
    [MoveBlockReason.WrongWeather, "aurora-veil", {}],
  ])("%s bars %s, and the move can't be picked", (reason, moveId, caster, foe) => {
    const battle = setupMove(moveId, { caster, foe });

    expect(battle.engine.moveBlockReason("caster", moveId)).toBe(reason);
    expect(selectableMoves(battle)).not.toContain(moveId);
  });

  it("is null for a move that only lacks a target", () => {
    const battle = setupMove("revival-blessing", { ally: {} });

    expect(battle.engine.moveBlockReason("caster", "revival-blessing")).toBeNull();
    expect(selectableMoves(battle)).not.toContain("revival-blessing");
  });

  it("is null once the conditions are met", () => {
    const battle = setupMove("aurora-veil", { weather: Weather.Snow });

    expect(battle.engine.moveBlockReason("caster", "aurora-veil")).toBeNull();
    expect(selectableMoves(battle)).toContain("aurora-veil");
  });

  it("is null once the mon has acted: it has nothing left to pick", () => {
    const { engine } = playMove("fake-out");

    expect(engine.moveBlockReason("caster", "fake-out")).toBeNull();
  });

  it("bars a jump under Gravité", () => {
    const battle = setupMove("fly");
    battle.state.fieldGlobalZones.push({
      kind: FieldGlobalKind.Gravity,
      anchor: CASTER_TILE,
      tiles: [CASTER_TILE, FOE_TILE],
      remainingTurns: 5,
      casterId: "foe",
    });

    expect(battle.engine.moveBlockReason("caster", "fly")).toBe(MoveBlockReason.Gravity);
    expect(selectableMoves(battle)).not.toContain("fly");
  });

  it("bars a dash to a mon stuck by its paralysis", () => {
    const battle = setupMove("quick-attack", { foe: suffering(StatusType.Paralyzed) });
    const foe = battle.state.pokemon.get("foe");
    Object.assign(foe ?? {}, { moveIds: ["quick-attack"] });
    vi.spyOn(Math, "random").mockReturnValue(0);
    battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.EndTurn,
      pokemonId: "caster",
      direction: Direction.East,
    });

    expect(battle.engine.moveBlockReason("foe", "quick-attack")).toBe(MoveBlockReason.Paralyzed);
  });
});
