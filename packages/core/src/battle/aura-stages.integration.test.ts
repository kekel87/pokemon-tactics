import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { PlayerId } from "../enums/player-id";
import { StatName } from "../enums/stat-name";
import { ALLY_TILE, CASTER_TILE, endTurnsUntil, playMove } from "../testing/play-move";
import type { PokemonInstance } from "../types/pokemon-instance";

/** Attack of the caster once it has played `moveId` under Intimidation and the foe has walked away. */
function attackOnceAlone(moveId: string, caster: Partial<PokemonInstance> = {}) {
  const battle = playMove(moveId, {
    caster,
    foe: { abilityId: "intimidate" },
    at: moveId === "haze" ? CASTER_TILE : undefined,
  });
  const underAura = battle.caster.statStages[StatName.Attack];
  endTurnsUntil(battle, "foe");
  const move = battle.engine.submitAction(PlayerId.Player2, {
    kind: ActionKind.Move,
    pokemonId: "foe",
    path: [{ x: 4, y: 2 }],
  });
  expect(move.success).toBe(true);
  return [underAura, battle.caster.statStages[StatName.Attack]];
}

describe("Intimidation gives back only what is still taken", () => {
  it("gives the stage back when nothing touched it", () => {
    expect(attackOnceAlone("tackle")).toEqual([-1, 0]);
  });

  it.each(["haze", "transform"])("gives nothing back after %s", (moveId) => {
    expect(attackOnceAlone(moveId)).toEqual([0, 0]);
  });

  it("does not take away the answer of Acharné once Buée Noire wiped it", () => {
    expect(attackOnceAlone("haze", { abilityId: "defiant" })).toEqual([0, 0]);
  });

  it("does not strike twice a mon healed by Vœu Soin", () => {
    const battle = playMove("healing-wish", {
      ally: { currentHp: 10 },
      foe: { abilityId: "intimidate" },
      at: ALLY_TILE,
    });
    expect(battle.ally().statStages[StatName.Attack]).toBe(-1);
  });
});
