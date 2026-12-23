import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { CASTER_TILE, damageTo, endTurnsUntil, playMove, setupMove } from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";

const HOME = { x: 5, y: 5 };
const flying: Partial<PokemonInstance> = { typeOverride: [PokemonType.Flying] };

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Point de Mire (ring-target)", () => {
  const damage = (moveId: string, foe: Partial<PokemonInstance>) =>
    damageTo(playMove(moveId, { foe }).events, "foe");
  const heldItemId = HeldItemId.RingTarget;

  it.each([
    ["earthquake", PokemonType.Flying],
    ["tackle", PokemonType.Ghost],
    ["thunderbolt", PokemonType.Ground],
  ])("lets %s through a type that stops it", (moveId, type) => {
    expect(damage(moveId, { typeOverride: [type] })).toBe(0);
    expect(damage(moveId, { typeOverride: [type], heldItemId })).toBeGreaterThan(0);
  });

  it("leaves the immunity of an ability alone", () => {
    expect(damage("earthquake", { abilityId: "levitate", heldItemId })).toBe(0);
  });

  it("shows in the damage forecast", () => {
    const forecast = (foe: Partial<PokemonInstance>) =>
      setupMove("earthquake", { foe }).engine.estimateDamage("caster", "earthquake", "foe")?.max;
    expect(forecast(flying)).toBe(0);
    expect(forecast({ ...flying, heldItemId })).toBeGreaterThan(0);
  });

  it("is known to the check the AI makes before a Ground move", () => {
    const isImmune = (foe: Partial<PokemonInstance>) =>
      setupMove("earthquake", { foe }).engine.isImmuneToGround("foe");
    expect(isImmune(flying)).toBe(true);
    expect(isImmune({ ...flying, heldItemId })).toBe(false);
    expect(isImmune({ abilityId: "levitate", heldItemId })).toBe(true);
  });
});

describe("Sac Fuite (eject-pack)", () => {
  const holder = { heldItemId: HeldItemId.EjectPack, spawnPosition: HOME };

  it("sends home a holder whose stat a foe lowers", () => {
    const { foe } = playMove("growl", { foe: holder });
    expect(foe.position).toEqual(HOME);
    expect(foe.heldItemId).toBeUndefined();
    expect(foe.statStages.attack).toBe(-1);
  });

  it("answers the drops the holder inflicts on itself", () => {
    const { caster, foe } = playMove("close-combat", { caster: holder });
    expect(foe.currentHp).toBeLessThan(foe.maxHp);
    expect(caster.position).toEqual(HOME);
    expect(caster.heldItemId).toBeUndefined();
  });

  it("stays in hand without a free tile, or without a drop", () => {
    const nowhere = playMove("growl", { foe: { heldItemId: HeldItemId.EjectPack } });
    expect(nowhere.foe.heldItemId).toBe(HeldItemId.EjectPack);
    expect(playMove("tackle", { foe: holder }).foe.heldItemId).toBe(HeldItemId.EjectPack);
  });

  it("ignores rewritten stages (Buée Noire)", () => {
    const raised = { ...holder, statStages: { ...setupStages(), attack: 2 } };
    const { foe } = playMove("haze", { at: CASTER_TILE, foe: raised });
    expect(foe.statStages.attack).toBe(0);
    expect(foe.heldItemId).toBe(HeldItemId.EjectPack);
  });

  it("flees Intimidation, and the step that brought it can't be undone", () => {
    const { engine, state } = setupMove("tackle", {
      caster: { abilityId: "intimidate", position: { x: 0, y: 2 } },
      foe: holder,
    });
    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [
        { x: 1, y: 2 },
        { x: 2, y: 2 },
      ],
    });
    expect(result.success).toBe(true);
    const foe = state.pokemon.get("foe");
    expect(foe?.position).toEqual(HOME);
    expect(foe?.heldItemId).toBeUndefined();
    expect(foe?.statStages.attack).toBe(0);
    expect(
      engine.getLegalActions(PlayerId.Player1).some(({ kind }) => kind === ActionKind.UndoMove),
    ).toBe(false);
  });
});

function setupStages(): PokemonInstance["statStages"] {
  const caster = setupMove("tackle").state.pokemon.get("caster");
  if (!caster) {
    throw new Error("no caster");
  }
  return { ...caster.statStages };
}

describe("a step taken back", () => {
  it("tells the Attack given back to the foe it had intimidated", () => {
    const { engine } = setupMove("tackle", {
      caster: { abilityId: "intimidate", position: { x: 0, y: 2 } },
    });
    const path = [
      { x: 1, y: 2 },
      { x: 2, y: 2 },
    ];
    const attackChanges = (events: readonly BattleEvent[]) =>
      events.flatMap((event) =>
        event.type === BattleEventType.StatChanged ? [[event.targetId, event.stages]] : [],
      );
    const step = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path,
    });
    expect(attackChanges(step.events)).toEqual([["foe", -1]]);
    const undo = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UndoMove,
      pokemonId: "caster",
    });
    expect(attackChanges(undo.events)).toEqual([["foe", 1]]);
  });
});

describe("Chariot Distordu (room-service)", () => {
  const heldItemId = HeldItemId.RoomService;

  it("slows every holder in the zone once", () => {
    const { foe } = playMove("trick-room", { at: CASTER_TILE, foe: { heldItemId } });
    expect(foe.statStages.speed).toBe(-1);
    expect(foe.heldItemId).toBeUndefined();
  });

  it("waits outside of the zone", () => {
    const { foe } = playMove("trick-room", {
      at: CASTER_TILE,
      foe: { heldItemId, position: HOME },
    });
    expect(foe.statStages.speed).toBe(0);
    expect(foe.heldItemId).toBe(heldItemId);
  });

  it("speeds a Contestation holder up", () => {
    const { foe } = playMove("trick-room", {
      at: CASTER_TILE,
      foe: { heldItemId, abilityId: "contrary" },
    });
    expect(foe.statStages.speed).toBe(1);
  });
});

describe("Garde-Talent (ability-shield)", () => {
  const heldItemId = HeldItemId.AbilityShield;

  it.each(["gastro-acid", "worry-seed", "skill-swap", "entrainment"])(
    "stops %s from touching the ability",
    (moveId) => {
      const play = (item?: HeldItemId) =>
        playMove(moveId, {
          caster: { abilityId: "guts" },
          foe: { abilityId: "static", heldItemId: item },
        });
      const changed = (events: ReturnType<typeof play>["events"]) =>
        events.filter(({ type }) => type === BattleEventType.AbilityChanged);
      expect(changed(play().events).length).toBeGreaterThan(0);
      expect(changed(play(heldItemId).events)).toHaveLength(0);
    },
  );

  it("keeps Lévitation in front of Brise Moule", () => {
    const damage = (item?: HeldItemId) =>
      damageTo(
        playMove("earthquake", {
          caster: { abilityId: "mold-breaker" },
          foe: { abilityId: "levitate", heldItemId: item },
        }).events,
        "foe",
      );
    expect(damage()).toBeGreaterThan(0);
    expect(damage(heldItemId)).toBe(0);
  });

  it("ignores Gaz Inhibiteur", () => {
    const suppressed = (item?: HeldItemId) =>
      playMove("tackle", {
        caster: { abilityId: "neutralizing-gas" },
        foe: { abilityId: "static", heldItemId: item },
      }).foe.abilitySuppressedByGas === true;
    expect(suppressed()).toBe(true);
    expect(suppressed(heldItemId)).toBe(false);
  });

  it("keeps Calque from becoming another ability", () => {
    const copied = (item?: HeldItemId) =>
      setupMove("tackle", {
        caster: { abilityId: "trace", heldItemId: item },
        foe: { abilityId: "static" },
      }).state.pokemon.get("caster")?.abilityId;
    expect(copied()).toBe("static");
    expect(copied(heldItemId)).toBe("trace");
  });

  it.each(["mummy", "lingering-aroma", "wandering-spirit"])(
    "holds against the touch of %s",
    (abilityId) => {
      const { caster, foe } = playMove("tackle", {
        caster: { abilityId: "guts", heldItemId },
        foe: { abilityId },
      });
      expect(caster.abilityIdOverride).toBeUndefined();
      expect(foe.abilityIdOverride).toBeUndefined();
    },
  );
});

describe("Feuille Copieuse (mirror-herb)", () => {
  const heldItemId = HeldItemId.MirrorHerb;

  it("copies the boost of a foe nearby, once", () => {
    const { foe } = playMove("swords-dance", { at: CASTER_TILE, foe: { heldItemId } });
    expect(foe.statStages.attack).toBe(2);
    expect(foe.heldItemId).toBeUndefined();
  });

  it("copies nothing from afar, nor from an ally", () => {
    const { foe, ally } = playMove("swords-dance", {
      at: CASTER_TILE,
      foe: { heldItemId, position: HOME },
      ally: { heldItemId },
    });
    expect(foe.heldItemId).toBe(heldItemId);
    expect(ally().heldItemId).toBe(heldItemId);
    expect(ally().statStages.attack).toBe(0);
  });

  it("stays in hand when there is nothing left to gain", () => {
    const { foe } = playMove("swords-dance", {
      at: CASTER_TILE,
      foe: { heldItemId, statStages: { ...setupStages(), attack: 6 } },
    });
    expect(foe.heldItemId).toBe(heldItemId);
  });

  it("does not copy a copy", () => {
    const { caster, foe } = playMove("swords-dance", {
      at: CASTER_TILE,
      caster: { heldItemId },
      foe: { heldItemId },
    });
    expect(foe.statStages.attack).toBe(2);
    expect(caster.statStages.attack).toBe(2);
    expect(caster.heldItemId).toBe(heldItemId);
  });
});

describe("Bracelet Macho and the Power items", () => {
  /** How many times the caster plays between two turns of the foe. */
  const turnsInBetween = (item?: HeldItemId) => {
    const battle = playMove("tackle", { foe: { heldItemId: item } });
    endTurnsUntil(battle, "foe");
    return endTurnsUntil(battle, "foe").length;
  };

  it.each([
    HeldItemId.MachoBrace,
    HeldItemId.PowerWeight,
    HeldItemId.PowerBracer,
    HeldItemId.PowerBelt,
    HeldItemId.PowerLens,
    HeldItemId.PowerBand,
    HeldItemId.PowerAnklet,
  ])("%s halves the Speed without grounding its holder", (item) => {
    expect(turnsInBetween(item)).toBeGreaterThan(turnsInBetween());
    expect(
      damageTo(playMove("earthquake", { foe: { ...flying, heldItemId: item } }).events, "foe"),
    ).toBe(0);
  });
});
