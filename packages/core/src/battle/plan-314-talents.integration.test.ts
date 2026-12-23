import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { FieldTerrain } from "../enums/field-terrain";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { damageTo, endTurnsUntil, FOE_TILE, playMove, setupMove } from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import { postFieldTerrain } from "./field-terrain-system";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

function activationsOf(events: readonly BattleEvent[], abilityId: string): BattleEvent[] {
  return events.filter(
    (event) => event.type === BattleEventType.AbilityActivated && event.abilityId === abilityId,
  );
}

describe("Surf Caudal (surge-surfer)", () => {
  /** Turns the foe plays before the caster is back, on `terrain` or on bare ground. */
  function foeTurns(caster: Partial<PokemonInstance>, terrain?: FieldTerrain) {
    const battle = playMove("splash", { caster, at: { x: 2, y: 2 } });
    if (terrain !== undefined) {
      postFieldTerrain(battle.state, battle.caster, terrain);
    }
    let turns = 0;
    for (let lap = 0; lap < 4; lap++) {
      turns += endTurnsUntil(battle, "caster").length;
    }
    return turns;
  }

  it("plays more often on Champ Électrifié only, even off the ground", () => {
    const surfer = { abilityId: "surge-surfer" };
    const usual = foeTurns(surfer);
    expect(foeTurns(surfer, FieldTerrain.Electric)).toBeLessThan(usual);
    expect(foeTurns({ ...surfer, magnetRiseTurns: 20 }, FieldTerrain.Electric)).toBeLessThan(usual);
    expect(foeTurns(surfer, FieldTerrain.Grassy)).toBe(usual);
    expect(foeTurns({}, FieldTerrain.Electric)).toBe(usual);
  });
});

describe("Mèche Rebelle (tangling-hair)", () => {
  const foe = { abilityId: "tangling-hair" };

  it("slows whoever touches its holder", () => {
    const { caster, events } = playMove("tackle", { foe });
    expect(caster.statStages[StatName.Speed]).toBe(-1);
    expect(activationsOf(events, "tangling-hair")).toHaveLength(1);
  });

  it("leaves a distant attacker and Corps Sain alone", () => {
    expect(playMove("swift", { foe }).caster.statStages[StatName.Speed]).toBe(0);
    const { caster } = playMove("tackle", { caster: { abilityId: "clear-body" }, foe });
    expect(caster.statStages[StatName.Speed]).toBe(0);
  });
});

describe("Peau Électrique (galvanize)", () => {
  function strike(moveId: string, foe: Partial<PokemonInstance>) {
    const { engine } = setupMove(moveId, { caster: { abilityId: "galvanize" }, foe });
    const foreseen = engine.estimateDamage("caster", moveId, "foe", FOE_TILE);
    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId,
      targetPosition: FOE_TILE,
    });
    const dealt = damageTo(events, "foe");
    expect(dealt).toBeGreaterThanOrEqual(foreseen?.min ?? Number.POSITIVE_INFINITY);
    expect(dealt).toBeLessThanOrEqual(foreseen?.max ?? 0);
    return dealt;
  }

  it("electrifies Normal moves, as foreseen", () => {
    expect(strike("tackle", { typeOverride: [PokemonType.Ghost] })).toBeGreaterThan(0);
    expect(strike("tackle", { typeOverride: [PokemonType.Ground] })).toBe(0);
  });

  it("leaves the other types as they are", () => {
    expect(strike("ember", { typeOverride: [PokemonType.Ground] })).toBeGreaterThan(0);
  });
});

describe("Osmose (power-of-alchemy)", () => {
  /** The foe holds Osmose, and its teammate falls to the caster. */
  function fellTeammate(teammate: Partial<PokemonInstance>, holder: Partial<PokemonInstance> = {}) {
    const { events, ally } = playMove("tackle", {
      foe: { currentHp: 1, ...teammate },
      ally: {
        playerId: PlayerId.Player2,
        position: { x: 4, y: 2 },
        abilityId: "power-of-alchemy",
        ...holder,
      },
    });
    return { events, holder: ally() };
  }

  it("takes the talent of a teammate that faints nearby", () => {
    const { events, holder } = fellTeammate({ abilityId: "huge-power" });
    expect(holder.abilityIdOverride).toBe("huge-power");
    const types = events.map((event) => event.type);
    expect(types.indexOf(BattleEventType.AbilityChanged)).toBeGreaterThan(
      types.indexOf(BattleEventType.PokemonKo),
    );
  });

  it("takes the talent the teammate had when it fell", () => {
    const { holder } = fellTeammate({ abilityId: "huge-power", abilityIdOverride: "insomnia" });
    expect(holder.abilityIdOverride).toBe("insomnia");
  });

  it("takes nothing from afar, nor a talent that can't be handed over", () => {
    const far = fellTeammate({ abilityId: "huge-power" }, { position: { x: 5, y: 3 } });
    expect(far.holder.abilityIdOverride).toBeUndefined();
    for (const abilityId of ["wonder-guard", "trace", "power-of-alchemy"]) {
      expect(fellTeammate({ abilityId }).holder.abilityIdOverride).toBeUndefined();
    }
  });
});
