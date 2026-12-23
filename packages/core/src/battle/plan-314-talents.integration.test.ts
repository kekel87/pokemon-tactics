import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { FieldTerrain } from "../enums/field-terrain";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import {
  endTurnsUntil,
  foreseenDamage,
  MockPokemon,
  playMove,
  selectableMoves,
  setupMove,
} from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import { postEntryHazard } from "./entry-hazard-system";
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
  const strike = (moveId: string, foe: Partial<PokemonInstance>) =>
    foreseenDamage(playMove(moveId, { caster: { abilityId: "galvanize" }, foe }));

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

describe("what Osmose may take", () => {
  const heirOf = (abilityId: string) =>
    playMove("shadow-claw", {
      // The first blow would only break Fantômasque and Tête de Gel.
      foe: { currentHp: 1, abilityId, disguiseBroken: true, iceFaceBroken: true },
      ally: {
        playerId: PlayerId.Player2,
        position: { x: 4, y: 2 },
        abilityId: "power-of-alchemy",
      },
    }).ally().abilityIdOverride;

  it("leaves the talents the games refuse", () => {
    for (const abilityId of ["disguise", "ice-face", "hunger-switch", "wonder-guard", "trace"]) {
      expect([abilityId, heirOf(abilityId)]).toEqual([abilityId, undefined]);
    }
  });

  it("takes Dégobage", () => {
    expect(heirOf("gulp-missile")).toBe("gulp-missile");
  });

  it("puts an aura to work at once, even when its former holder dies of poison", () => {
    const battle = playMove("splash", {
      at: { x: 2, y: 2 },
      foe: {
        position: { x: 4, y: 3 },
        abilityId: "intimidate",
        currentHp: 1,
        statusEffects: [{ type: StatusType.Poisoned, remainingTurns: null }],
      },
      ally: {
        playerId: PlayerId.Player2,
        position: { x: 3, y: 2 },
        abilityId: "power-of-alchemy",
      },
    });
    expect(battle.caster.statStages[StatName.Attack]).toBe(0);
    for (let turn = 0; turn < 4 && battle.foe.currentHp > 0; turn++) {
      const active = battle.state.pokemon.get(battle.state.activePokemonId) as PokemonInstance;
      battle.engine.submitAction(active.playerId as PlayerId, {
        kind: ActionKind.EndTurn,
        pokemonId: active.id,
        direction: active.orientation,
      });
    }
    expect(battle.foe.currentHp).toBe(0);
    expect(battle.ally().abilityIdOverride).toBe("intimidate");
    expect(battle.caster.statStages[StatName.Attack]).toBe(-1);
  });
});

describe("Voile Pastel (pastel-veil)", () => {
  const poisoned = { statusEffects: [{ type: StatusType.Poisoned, remainingTurns: null }] };
  const veiled = { playerId: PlayerId.Player2, position: { x: 4, y: 2 }, abilityId: "pastel-veil" };

  it("keeps poison off its holder and the allies within two tiles", () => {
    expect(playMove("toxic", { foe: { abilityId: "pastel-veil" } }).foe.statusEffects).toEqual([]);
    const { foe, events } = playMove("toxic", { ally: veiled });
    expect(foe.statusEffects).toEqual([]);
    expect(activationsOf(events, "pastel-veil")).toHaveLength(1);
  });

  it("covers nobody further away, nor the other camp, nor against Brise Moule", () => {
    const far = playMove("toxic", { ally: { ...veiled, position: { x: 5, y: 3 } } });
    expect(far.foe.statusEffects).toHaveLength(1);
    const across = playMove("toxic", { caster: { abilityId: "pastel-veil" } });
    expect(across.foe.statusEffects).toHaveLength(1);
    const pierced = playMove("toxic", {
      caster: { abilityId: "mold-breaker" },
      foe: { abilityId: "pastel-veil" },
    });
    expect(pierced.events).toContainEqual(
      expect.objectContaining({ type: BattleEventType.StatusApplied }),
    );
  });

  it("cures the poison already there at the start of the battle", () => {
    const { state } = setupMove("splash", {
      caster: { abilityId: "pastel-veil", ...poisoned },
      ally: poisoned,
      foe: poisoned,
    });
    expect(state.pokemon.get("caster")?.statusEffects).toEqual([]);
    expect(state.pokemon.get("ally")?.statusEffects).toEqual([]);
    expect(state.pokemon.get("foe")?.statusEffects).toHaveLength(1);
  });

  it("leaves other statuses alone", () => {
    const { foe } = playMove("thunder-wave", { foe: { abilityId: "pastel-veil" } });
    expect(foe.statusEffects[0]?.type).toBe(StatusType.Paralyzed);
  });

  it("holds on Pics Toxik, like Vaccin", () => {
    const stepOnSpikes = (abilityId: string) => {
      const { engine, state } = setupMove("splash", { caster: { abilityId } });
      postEntryHazard(state, EntryHazardKind.ToxicSpikes, { x: 2, y: 1 });
      const result = engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.Move,
        pokemonId: "caster",
        path: [{ x: 2, y: 1 }],
      });
      expect(result.success).toBe(true);
      return state.pokemon.get("caster")?.statusEffects.length;
    };
    expect(stepOnSpikes("run-away")).toBe(1);
    expect(stepOnSpikes("pastel-veil")).toBe(0);
    expect(stepOnSpikes("immunity")).toBe(0);
  });
});

describe("Tir Vif (quick-draw)", () => {
  /** The CT the holder has left over its foe once its turn is paid. */
  function turnWith(moveId: string, roll: number) {
    const battle = playMove(moveId, { caster: { abilityId: "quick-draw" } });
    vi.spyOn(Math, "random").mockReturnValue(roll);
    const { events } = battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.EndTurn,
      pokemonId: "caster",
      direction: Direction.East,
    });
    const snapshot = battle.state.ctSnapshot ?? {};
    return {
      gap: (snapshot.caster ?? 0) - (snapshot.foe ?? 0),
      announced: activationsOf(events, "quick-draw").length,
    };
  }

  it("halves the cost of a turn of attack three times out of ten", () => {
    const lucky = turnWith("tackle", 0.29);
    const unlucky = turnWith("tackle", 0.31);
    expect(lucky.gap).toBeGreaterThan(unlucky.gap);
    expect([lucky.announced, unlucky.announced]).toEqual([1, 0]);
  });

  it("never draws for a status move", () => {
    expect(turnWith("growl", 0).announced).toBe(0);
  });
});

describe("Breuvage Suspect (curious-medicine)", () => {
  it("clears the stat stages of the allies around as the battle starts, and only theirs", () => {
    const raised = () => ({
      statStages: { ...MockPokemon.base.statStages, [StatName.Attack]: 2 },
    });
    const { engine, state } = setupMove("splash", {
      caster: { abilityId: "curious-medicine", ...raised() },
      ally: raised(),
      foe: raised(),
    });
    const attackOf = (id: string) => state.pokemon.get(id)?.statStages[StatName.Attack];
    expect([attackOf("caster"), attackOf("ally"), attackOf("foe")]).toEqual([2, 0, 2]);
    expect(activationsOf(engine.consumeStartupEvents(), "curious-medicine")).toHaveLength(1);
  });

  it("says nothing when there is nothing to clear", () => {
    const { engine } = setupMove("splash", { caster: { abilityId: "curious-medicine" }, ally: {} });
    expect(activationsOf(engine.consumeStartupEvents(), "curious-medicine")).toHaveLength(0);
  });
});

describe("Entêtement (gorilla-tactics)", () => {
  const stubborn = { abilityId: "gorilla-tactics", moveIds: ["tackle", "ember", "foul-play"] };

  it("strikes half as hard again at physical moves only, as foreseen", () => {
    const combatStats = { ...MockPokemon.base.combatStats, attack: 400, spAttack: 400 };
    const foe = { currentHp: 4000, maxHp: 4000, combatStats };
    const dealt = (moveId: string, abilityId: string) =>
      foreseenDamage(playMove(moveId, { caster: { ...stubborn, abilityId, combatStats }, foe }));
    const gain = (moveId: string) => dealt(moveId, "gorilla-tactics") / dealt(moveId, "run-away");
    expect(gain("tackle")).toBeCloseTo(1.5, 1);
    expect(gain("foul-play")).toBeCloseTo(1.5, 1);
    expect(gain("ember")).toBe(1);
  });

  it("leaves only the first move used", () => {
    const battle = playMove("tackle", { caster: stubborn });
    endTurnsUntil(battle, "caster");
    expect(selectableMoves(battle)).toEqual(new Set(["tackle"]));
  });
});

describe("Œil Révélateur (minds-eye)", () => {
  const seer = { abilityId: "minds-eye" };
  const ghost = { typeOverride: [PokemonType.Ghost] };

  it("reaches Ghosts with Normal and Fighting moves, as foreseen", () => {
    expect(foreseenDamage(playMove("tackle", { caster: seer, foe: ghost }))).toBeGreaterThan(0);
    expect(foreseenDamage(playMove("karate-chop", { caster: seer, foe: ghost }))).toBeGreaterThan(
      0,
    );
  });

  it("pays no heed to evasion, up or down", () => {
    const accuracyAgainst = (evasion: number) =>
      setupMove("stone-edge", {
        caster: seer,
        foe: { statStages: { ...MockPokemon.base.statStages, [StatName.Evasion]: evasion } },
      }).engine.previewMove("caster", "stone-edge", "foe")?.accuracy;
    expect(accuracyAgainst(6)).toBe(80);
    expect(accuracyAgainst(-6)).toBe(80);
  });

  it("keeps its Accuracy, but not its Attack", () => {
    const { foe, events } = playMove("sand-attack", { foe: seer });
    expect(foe.statStages[StatName.Accuracy]).toBe(0);
    expect(activationsOf(events, "minds-eye")).toHaveLength(1);
    expect(playMove("growl", { foe: seer }).foe.statStages[StatName.Attack]).toBe(-1);
  });
});
