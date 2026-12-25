import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { AuraKind } from "../enums/aura-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { FieldTerrain } from "../enums/field-terrain";
import { PlayerId } from "../enums/player-id";
import { StatName } from "../enums/stat-name";
import {
  ALLY_TILE,
  CASTER_TILE,
  endTurnsUntil,
  eventTypes,
  FOE_TILE,
  playMove,
  setupMove,
} from "../testing";
import { applyStatStage } from "./apply-stat-stage";
import { AURA_DEFAULT_DURATION } from "./aura-system";
import { getFieldTerrainAt, postFieldTerrain } from "./field-terrain-system";

const roll = (value: number) => vi.spyOn(Math, "random").mockReturnValue(value);

/** Everybody on a bigger health bar, so that no blow is capped by it. */
const sturdy = { maxHp: 4000, currentHp: 4000 };
const lossOf = (mon: { maxHp: number; currentHp: number }) => mon.maxHp - mon.currentHp;

describe("dégâts fixes, Ampleur et soutien (plan 327, lot C)", () => {
  beforeEach(() => {
    roll(0.5);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe.each([
    ["seismic-toss", FOE_TILE, "gastly"],
    ["night-shade", CASTER_TILE, "snorlax"],
  ])("%s", (moveId, at, immune) => {
    it.each([1, 37, 100])("prend autant de PV que le lanceur a de niveaux (%i)", (level) => {
      const { foe, forecast } = playMove(moveId, { at, caster: { level }, foe: sturdy });
      expect(lossOf(foe)).toBe(level);
      expect([forecast?.min, forecast?.max]).toEqual([level, level]);
    });

    it("ignore la résistance, les crans et les critiques", () => {
      roll(0);
      const { foe, events } = playMove(moveId, {
        at,
        caster: { level: 50 },
        foe: { ...sturdy, definitionId: moveId === "seismic-toss" ? "alakazam" : "umbreon" },
      });
      expect(lossOf(foe)).toBe(50);
      expect(eventTypes(events)).not.toContain(BattleEventType.CriticalHit);
    });

    it("ne fait rien à un type immunisé, et la prévision le dit", () => {
      const { foe, forecast } = playMove(moveId, { at, foe: { definitionId: immune } });
      expect(lossOf(foe)).toBe(0);
      expect([forecast?.max, forecast?.effectiveness]).toEqual([0, 0]);
    });

    it("use le Clone, pas son porteur", () => {
      const { foe } = playMove(moveId, { at, caster: { level: 30 }, foe: { substituteHp: 100 } });
      expect(lossOf(foe)).toBe(0);
      expect(foe.substituteHp).toBe(70);
    });
  });

  describe("Ampleur (magnitude)", () => {
    const shake = (value: number, options: Parameters<typeof playMove>[1] = {}) => {
      roll(value);
      return playMove("magnitude", { at: CASTER_TILE, foe: sturdy, ...options });
    };
    const levelOf = (events: ReturnType<typeof shake>["events"]) =>
      events.flatMap((event) =>
        event.type === BattleEventType.MagnitudeDrawn ? [event.level] : [],
      );

    it.each([
      [0.01, 4],
      [0.1, 5],
      [0.3, 6],
      [0.5, 7],
      [0.8, 8],
      [0.9, 9],
      [0.99, 10],
    ])("le tirage %d donne Ampleur %i", (value, level) => {
      expect(levelOf(shake(value).events)).toEqual([level]);
    });

    it("tire une fois pour toutes ses cibles, dans la fourchette annoncée", () => {
      for (const value of [0.01, 0.5, 0.99]) {
        const { foe, events, forecast } = shake(value, { ally: sturdy });
        expect(levelOf(events)).toHaveLength(1);
        expect(lossOf(foe)).toBeGreaterThanOrEqual(forecast?.min ?? Number.POSITIVE_INFINITY);
      }
      const strong = shake(0.99);
      expect(lossOf(strong.foe)).toBeLessThanOrEqual((strong.forecast?.max ?? 0) * 1.5);
      expect(lossOf(strong.foe)).toBeGreaterThan(lossOf(shake(0.01).foe) * 5);
    });

    it("se tait quand il n'y a personne à secouer", () => {
      expect(levelOf(shake(0.5, { foe: { position: { x: 5, y: 5 } } }).events)).toEqual([]);
    });
  });

  describe("Anti-Brume (defog)", () => {
    function blow(foePosition = FOE_TILE) {
      const { engine, state } = setupMove("defog", {
        foe: { position: foePosition },
        ally: {},
      });
      const caster = state.pokemon.get("caster");
      if (caster === undefined) {
        throw new Error("no caster");
      }
      for (const [casterPokemonId, kind] of [
        ["foe", AuraKind.Reflect],
        ["foe", AuraKind.Safeguard],
        ["ally", AuraKind.LightScreen],
      ] as const) {
        state.auras.push({
          casterPokemonId,
          kind,
          remainingRounds: AURA_DEFAULT_DURATION,
          postedAtAction: 0,
        });
      }
      postFieldTerrain(state, caster, FieldTerrain.Misty);
      const { events } = engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId: "defog",
        targetPosition: CASTER_TILE,
      });
      return { state, events };
    }

    it("dissipe les protections des adversaires proches, garde celles des siens, efface le champ", () => {
      const { state, events } = blow();
      expect(state.auras.map(({ casterPokemonId }) => casterPokemonId)).toEqual(["ally"]);
      expect(eventTypes(events).filter((type) => type === BattleEventType.AuraBroken)).toHaveLength(
        2,
      );
      expect(getFieldTerrainAt(state, CASTER_TILE)).toBeNull();
    });

    it("n'atteint pas un adversaire à plus de deux cases", () => {
      expect(blow({ x: 5, y: 2 }).state.auras).toHaveLength(3);
    });
  });

  describe("soins renforcés", () => {
    const heal = (moveId: string, abilityId?: string, field?: FieldTerrain) => {
      const { engine, state } = setupMove(moveId, {
        caster: abilityId === undefined ? {} : { abilityId },
        ally: { currentHp: 1 },
      });
      const ally = state.pokemon.get("ally");
      if (ally === undefined) {
        throw new Error("no ally");
      }
      if (field !== undefined) {
        postFieldTerrain(state, ally, field);
      }
      engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId,
        targetPosition: ALLY_TILE,
      });
      return ally.currentHp - 1;
    };

    it("Vibra Soin rend 3/4 des PV avec Méga Blaster, la moitié sinon", () => {
      expect(heal("heal-pulse")).toBe(200);
      expect(heal("heal-pulse", "mega-launcher")).toBe(300);
      expect(heal("floral-healing", "mega-launcher")).toBe(200);
    });

    it("Soin Floral rend 2/3 des PV sur Champ Herbu seulement", () => {
      expect(heal("floral-healing")).toBe(200);
      expect(heal("floral-healing", undefined, FieldTerrain.Grassy)).toBe(266);
      expect(heal("floral-healing", undefined, FieldTerrain.Misty)).toBe(200);
    });
  });

  it("une baisse subie pendant le tour adverse compte encore pour Cent Rancunes", () => {
    const battle = setupMove("lash-out");
    endTurnsUntil(battle, "foe");
    const caster = battle.state.pokemon.get("caster");
    if (caster === undefined) {
      throw new Error("no caster");
    }
    applyStatStage(caster, StatName.Attack, -1);
    endTurnsUntil(battle, "caster");
    expect(caster.hasFreshStatDrop).toBe(true);
  });
});
