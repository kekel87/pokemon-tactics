import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
import { StatusType } from "../../enums/status-type";
import { damageTo, endTurnsUntil, type PlayedMove, playMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const isHeld = (pokemon: PokemonInstance): boolean =>
  pokemon.volatileStatuses.some(({ type }) => type === StatusType.Trapped);

function canWalk({ engine }: PlayedMove, playerId: PlayerId): boolean {
  return engine.getLegalActions(playerId).some((action) => action.kind === ActionKind.Move);
}

describe("Croque Fort (jaw-lock)", () => {
  it("wounds the foe, and neither of them can walk away", () => {
    const battle = playMove("jaw-lock");

    expect(damageTo(battle.events, "foe")).toBeGreaterThan(0);
    expect(canWalk(battle, PlayerId.Player1)).toBe(false);
    endTurnsUntil(battle, "foe");
    expect(canWalk(battle, PlayerId.Player2)).toBe(false);
  });

  it("lets go of both once one of them is pushed away", () => {
    const battle = playMove("jaw-lock", { foe: { moveIds: ["dragon-tail"] } });
    endTurnsUntil(battle, "foe");
    battle.engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.UseMove,
      pokemonId: "foe",
      moveId: "dragon-tail",
      targetPosition: battle.caster.position,
    });

    expect(battle.caster.position).not.toEqual({ x: 2, y: 2 });
    expect(isHeld(battle.caster)).toBe(false);
    expect(isHeld(battle.foe)).toBe(false);
  });

  it("does not hold its user to a foe it knocks out, nor to a Clone", () => {
    for (const foe of [{ currentHp: 1 }, { substituteHp: 400 }]) {
      const played = playMove("jaw-lock", { foe });
      expect(isHeld(played.caster)).toBe(false);
      expect(isHeld(played.foe)).toBe(false);
    }
  });

  it("does not hold a Ghost, on either side", () => {
    const ghost = { typeOverride: [PokemonType.Ghost] };
    const fromGhost = playMove("jaw-lock", { caster: ghost });
    expect(isHeld(fromGhost.caster)).toBe(false);
    expect(isHeld(fromGhost.foe)).toBe(true);
    expect(isHeld(playMove("jaw-lock", { foe: ghost }).foe)).toBe(false);
  });
});
