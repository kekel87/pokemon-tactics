import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { AuraKind } from "../enums/aura-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { FieldTerrain } from "../enums/field-terrain";
import { HeldItemId } from "../enums/held-item-id";
import { MoveBlockReason } from "../enums/move-block-reason";
import { PlayerId } from "../enums/player-id";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { endTurnsUntil, eventTypes, FOE_TILE, playMove, setupMove, volatile } from "../testing";
import type { BattleState } from "../types/battle-state";
import { applyStatStage } from "./apply-stat-stage";
import { AURA_DEFAULT_DURATION } from "./aura-system";
import { getFieldTerrainAt, postFieldTerrain } from "./field-terrain-system";

function monOf(state: BattleState, id: string) {
  const mon = state.pokemon.get(id);
  if (mon === undefined) {
    throw new Error(`${id} is not on the board`);
  }
  return mon;
}

/** `playMove` on a board touched up first. */
function playOn(
  moveId: string,
  options: Parameters<typeof setupMove>[1],
  prepare: (state: BattleState) => void,
) {
  const { engine, state } = setupMove(moveId, options);
  prepare(state);
  const forecast = engine.previewMove("caster", moveId, "foe", FOE_TILE)?.damage ?? null;
  const strike = () => {
    const before = monOf(state, "foe").currentHp;
    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId,
      targetPosition: FOE_TILE,
    });
    expect(result.success).toBe(true);
    return { events: result.events, dealt: before - monOf(state, "foe").currentHp };
  };
  return { engine, state, forecast, strike, ...strike() };
}

const dealtBy = (moveId: string, options: Parameters<typeof setupMove>[1] = {}) => {
  const { foe } = playMove(moveId, options);
  return foe.maxHp - foe.currentHp;
};

/** The foe stands on a field it posted itself. */
const onFoeField = (kind: FieldTerrain) => (state: BattleState) => {
  postFieldTerrain(state, monOf(state, "foe"), kind);
};

const screenOn = (casterId: string, kind: AuraKind) => (state: BattleState) => {
  state.auras.push({
    casterPokemonId: casterId,
    kind,
    remainingRounds: AURA_DEFAULT_DURATION,
    postedAtAction: 0,
  });
};

describe("effets propres laissés de côté (plan 327, lot B)", () => {
  beforeEach(() => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Exécu-Son (throat-chop)", () => {
    it("ferme les capacités sonores de la cible jusqu'au début de son deuxième tour, comme Anti-Soin", () => {
      const battle = playMove("throat-chop", { foe: { moveIds: ["hyper-voice", "tackle"] } });
      const blockOf = () => battle.engine.moveBlockReason("foe", "hyper-voice");
      expect(blockOf()).toBe(MoveBlockReason.SoundBlock);
      expect(battle.engine.moveBlockReason("foe", "tackle")).not.toBe(MoveBlockReason.SoundBlock);
      endTurnsUntil(battle, "foe");
      expect(blockOf()).toBe(MoveBlockReason.SoundBlock);
      endTurnsUntil(battle, "caster");
      endTurnsUntil(battle, "foe");
      expect(blockOf()).not.toBe(MoveBlockReason.SoundBlock);
    });

    it("n'atteint pas un porteur d'Écran Poudre, ni une cible derrière son Clone", () => {
      for (const foe of [{ abilityId: "shield-dust" }, { substituteHp: 200 }]) {
        const { foe: struck } = playMove("throat-chop", { foe });
        expect(struck.volatileStatuses.map(({ type }) => type)).not.toContain(
          StatusType.SoundBlocked,
        );
      }
    });

    it("refuse la capacité sonore envoyée malgré tout", () => {
      const { engine } = setupMove("hyper-voice", {
        caster: volatile(StatusType.SoundBlocked, 2),
      });
      const result = engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId: "hyper-voice",
        targetPosition: FOE_TILE,
      });
      expect(result.success).toBe(false);
    });
  });

  describe("Psycho-Croc et Taurogne", () => {
    it.each(["psychic-fangs", "raging-bull"])("%s passe l'écran de sa cible et le brise", (id) => {
      const plain = dealtBy(id);
      const { dealt, forecast, state, events } = playOn(id, {}, screenOn("foe", AuraKind.Reflect));
      expect(dealt).toBe(plain);
      expect(forecast?.max).toBeGreaterThanOrEqual(dealt);
      expect(state.auras).toHaveLength(0);
      expect(eventTypes(events)).toContain(BattleEventType.AuraBroken);
    });

    it("Psycho-Croc sans effet laisse l'écran debout", () => {
      const { state } = playOn(
        "psychic-fangs",
        { foe: { definitionId: "umbreon" } },
        screenOn("foe", AuraKind.Reflect),
      );
      expect(state.auras).toHaveLength(1);
    });
  });

  describe("Cryo-Pirouette et Métalliroue", () => {
    it.each(["ice-spinner", "steel-roller"])("%s efface le champ sous sa cible", (id) => {
      const { dealt, state, events } = playOn(id, {}, onFoeField(FieldTerrain.Grassy));
      expect(dealt).toBeGreaterThan(0);
      expect(getFieldTerrainAt(state, FOE_TILE)).toBeNull();
      expect(eventTypes(events)).toContain(BattleEventType.FieldTerrainExpired);
    });

    it("Métalliroue échoue hors d'un champ, et la prévision le dit", () => {
      const { foe, events, forecast } = playMove("steel-roller");
      expect(foe.currentHp).toBe(foe.maxHp);
      expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
      expect(forecast?.max).toBe(0);
    });

    it("Cryo-Pirouette frappe aussi hors d'un champ", () => {
      expect(dealtBy("ice-spinner")).toBeGreaterThan(0);
    });
  });

  describe("Esprit Frappeur (poltergeist)", () => {
    const foe = { definitionId: "gastly" };

    it("frappe une cible qui tient un objet, et le montre", () => {
      const played = playMove("poltergeist", {
        foe: { ...foe, heldItemId: HeldItemId.Leftovers },
      });
      expect(played.foe.currentHp).toBeLessThan(played.foe.maxHp);
      expect(played.foe.revealedItem).toBe(true);
      expect(played.foe.heldItemId).toBe(HeldItemId.Leftovers);
    });

    it("échoue contre une cible sans objet, sans que la prévision vende la mèche", () => {
      const played = playMove("poltergeist", { foe });
      expect(played.foe.currentHp).toBe(played.foe.maxHp);
      expect(eventTypes(played.events)).toContain(BattleEventType.MoveFailed);
      expect(played.forecast?.max).toBeGreaterThan(0);
      expect(playMove("poltergeist", { foe: { ...foe, revealedItem: true } }).forecast?.max).toBe(
        0,
      );
    });
  });

  describe("puissances qui dépendent de ce qui précède", () => {
    it("Cent Rancunes double si une statistique du lanceur vient de baisser", () => {
      const plain = dealtBy("lash-out");
      const { dealt, state, engine, strike } = playOn("lash-out", {}, (board) => {
        applyStatStage(monOf(board, "caster"), StatName.Speed, -1);
      });
      expect(dealt / plain).toBeCloseTo(2, 1);
      endTurnsUntil({ engine, state }, "caster");
      expect(strike().dealt).toBe(plain);
    });

    it("une hausse ne réveille pas Cent Rancunes", () => {
      const { dealt } = playOn("lash-out", {}, (board) => {
        applyStatStage(monOf(board, "caster"), StatName.Speed, 1);
      });
      expect(dealt).toBe(dealtBy("lash-out"));
    });

    it("Indignition double après une capacité ratée", () => {
      const plain = dealtBy("temper-flare");
      expect(dealtBy("temper-flare", { caster: { lastMoveFailed: true } }) / plain).toBeCloseTo(
        2,
        1,
      );
    });

    it("Taillade double à chaque réussite, plafonne à 160 et repart de zéro après un échec", () => {
      const caster = (metronomeStreak: number, lastMoveFailed = false) => ({
        caster: { lastUsedMoveId: "fury-cutter", metronomeStreak, lastMoveFailed },
        foe: { maxHp: 4000, currentHp: 4000 },
      });
      const first = dealtBy("fury-cutter", { foe: { maxHp: 4000, currentHp: 4000 } });
      const second = dealtBy("fury-cutter", caster(0));
      const third = dealtBy("fury-cutter", caster(1));
      expect(second / first).toBeCloseTo(2, 0);
      expect(third / second).toBeCloseTo(2, 0);
      expect(dealtBy("fury-cutter", caster(5))).toBe(third);
      expect(dealtBy("fury-cutter", caster(3, true))).toBe(first);
    });

    it("Taillade s'emballe en combat, la prévision suit", () => {
      const { engine, state, dealt, strike } = playOn("fury-cutter", {}, () => undefined);
      endTurnsUntil({ engine, state }, "caster");
      const forecast = engine.previewMove("caster", "fury-cutter", "foe", FOE_TILE)?.damage;
      const second = strike().dealt;
      expect(second).toBeGreaterThan(dealt * 1.7);
      expect(forecast?.min).toBeLessThanOrEqual(second);
      expect(forecast?.max).toBeGreaterThanOrEqual(second);
    });
  });

  describe("Dard Mortel (fell-stinger)", () => {
    it("monte l'Attaque de trois crans sur un K.O. seulement", () => {
      const spared = playMove("fell-stinger");
      expect(spared.caster.statStages[StatName.Attack]).toBe(0);
      const bystander = { ally: { playerId: PlayerId.Player2, position: { x: 5, y: 5 } } };
      const felled = playMove("fell-stinger", { foe: { currentHp: 1 }, ...bystander });
      expect(felled.foe.currentHp).toBe(0);
      expect(felled.caster.statStages[StatName.Attack]).toBe(3);
    });

    it("Contestation retourne le gain", () => {
      const { caster } = playMove("fell-stinger", {
        caster: { abilityId: "contrary" },
        foe: { currentHp: 1 },
        ally: { playerId: PlayerId.Player2, position: { x: 5, y: 5 } },
      });
      expect(caster.statStages[StatName.Attack]).toBe(-3);
    });
  });

  it("Volt Assaut coûte la moitié des PV à qui rate", () => {
    const hit = playMove("supercell-slam");
    expect(hit.caster.currentHp).toBe(hit.caster.maxHp);
    const grounded = playMove("supercell-slam", { foe: { definitionId: "sandshrew" } });
    expect(grounded.caster.currentHp).toBe(grounded.caster.maxHp / 2);
  });
});
