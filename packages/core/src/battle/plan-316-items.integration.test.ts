import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import {
  CASTER_TILE,
  damageTo,
  endActiveTurn,
  endTurnsUntil,
  FOE_TILE,
  MockPokemon,
  playMove,
  setupMove,
} from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveAbilityId } from "./effective-ability";

const NEUTRAL = MockPokemon.base.statStages;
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

  it("exposes a Dark type to Prescience", () => {
    const hpAfterStrike = (item?: HeldItemId) => {
      const battle = playMove("future-sight", {
        foe: { typeOverride: [PokemonType.Dark], heldItemId: item },
      });
      for (let turn = 0; turn < 4; turn++) {
        endTurnsUntil(battle, "caster");
      }
      expect(battle.state.pendingStrikes).toHaveLength(0);
      return battle.foe.currentHp;
    };
    expect(hpAfterStrike()).toBe(400);
    expect(hpAfterStrike(heldItemId)).toBeLessThan(400);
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
    const raised = { ...holder, statStages: { ...NEUTRAL, attack: 2 } };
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
    const copied = (item?: HeldItemId) => {
      const { state } = setupMove("tackle", {
        caster: { abilityId: "trace", heldItemId: item },
        foe: { abilityId: "static" },
      });
      const caster = state.pokemon.get("caster");
      return caster && effectiveAbilityId(caster);
    };
    expect(copied()).toBe("static");
    expect(copied(heldItemId)).toBe("trace");
  });

  it.each(["mummy", "lingering-aroma", "wandering-spirit"])(
    "holds against the touch of %s",
    (abilityId) => {
      const touch = (item?: HeldItemId) => {
        const { caster, foe } = playMove("tackle", {
          caster: { abilityId: "guts", heldItemId: item },
          foe: { abilityId },
        });
        return [effectiveAbilityId(caster), effectiveAbilityId(foe)];
      };
      expect(touch()[0]).toBe(abilityId);
      expect(touch(heldItemId)).toEqual(["guts", abilityId]);
    },
  );

  it("stops Échange from its user's side too", () => {
    const { caster, foe } = playMove("skill-swap", {
      caster: { abilityId: "guts", heldItemId },
      foe: { abilityId: "static" },
    });
    expect([effectiveAbilityId(caster), effectiveAbilityId(foe)]).toEqual(["guts", "static"]);
  });

  it("does nothing inside a Zone Magique", () => {
    const suppressed = (zoneMove: string) => {
      const battle = playMove(zoneMove, {
        at: CASTER_TILE,
        caster: { moveIds: [zoneMove, "gastro-acid"] },
        foe: { abilityId: "static", heldItemId },
      });
      endTurnsUntil(battle, "caster");
      const { success } = battle.engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId: "gastro-acid",
        targetPosition: FOE_TILE,
      });
      expect(success).toBe(true);
      return battle.foe.abilitySuppressed === true;
    };
    expect(suppressed("swords-dance")).toBe(false);
    expect(suppressed("magic-room")).toBe(true);
  });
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
      foe: { heldItemId, statStages: { ...NEUTRAL, attack: 6 } },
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

describe("what the reactions to stat changes must see, or not", () => {
  const herb = { heldItemId: HeldItemId.MirrorHerb };
  const pack = { heldItemId: HeldItemId.EjectPack, spawnPosition: HOME };

  it("copies no Attack given back by the end of Intimidation", () => {
    const { caster, ally } = playMove("tackle", {
      caster: {
        statStages: { ...NEUTRAL, attack: -1 },
        volatileStatuses: [
          {
            type: StatusType.Intimidated,
            remainingTurns: -1,
            sourceId: "foe",
            statChangeApplied: true,
            appliedStages: -1,
            retaliation: [],
          },
        ],
      },
      foe: { abilityId: "intimidate", currentHp: 1 },
      ally: { ...herb, playerId: PlayerId.Player2 },
    });
    expect(caster.statStages.attack).toBe(0);
    expect(ally().heldItemId).toBe(HeldItemId.MirrorHerb);
    expect(ally().statStages.attack).toBe(0);
  });

  /** An intimidating caster steps next to `foe`, two tiles away from an ally that copies. */
  const intimidate = (foe: Partial<PokemonInstance>, copier: Partial<PokemonInstance>) => {
    const { engine, state } = setupMove("tackle", {
      caster: { abilityId: "intimidate", position: { x: 1, y: 2 } },
      foe,
      ally: { position: { x: 3, y: 4 }, ...copier },
    });
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [{ x: 2, y: 2 }],
    });
    return { foe: state.pokemon.get("foe"), ally: state.pokemon.get("ally") };
  };

  it.each([
    ["Feuille Copieuse", herb],
    ["Opportuniste", { abilityId: "opportunist" }],
  ])("copies with %s the Speed that Orbe Frousse gives", (_name, copier) => {
    const { foe, ally } = intimidate({ heldItemId: HeldItemId.AdrenalineOrb }, copier);
    expect(foe?.statStages).toMatchObject({ attack: -1, speed: 1 });
    expect(ally?.statStages).toMatchObject({ attack: 0, speed: 1 });
  });

  it("copies no Attack that Intimidation lends through Contestation", () => {
    const { foe, ally } = intimidate({ abilityId: "contrary" }, herb);
    expect(foe?.statStages.attack).toBe(1);
    expect(ally?.statStages.attack).toBe(0);
  });

  it("copies no reset by Herbe Blanche", () => {
    const { caster, foe } = playMove("close-combat", {
      caster: { heldItemId: HeldItemId.WhiteHerb },
      foe: herb,
    });
    expect(caster.heldItemId).toBeUndefined();
    expect(foe.heldItemId).toBe(HeldItemId.MirrorHerb);
  });

  it("copies Exuviation before its user leaves with Sac Fuite", () => {
    const { caster, foe } = playMove("shell-smash", { at: CASTER_TILE, caster: pack, foe: herb });
    expect(caster.position).toEqual(HOME);
    expect(foe.statStages).toMatchObject({ attack: 2, spAttack: 2, speed: 2, defense: 0 });
  });

  it.each([undefined, HeldItemId.PowerHerb])(
    "copies the Defense of Coud'Krâne's charge (%s)",
    (heldItemId) => {
      const { foe } = playMove("skull-bash", { caster: { heldItemId }, foe: herb });
      expect(foe.statStages.defense).toBe(1);
    },
  );

  it("copies Assurance Échec after a miss", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const { caster, foe } = playMove("thunder", {
      caster: { heldItemId: HeldItemId.BlunderPolicy },
      foe: herb,
    });
    expect(caster.statStages.speed).toBe(2);
    expect(foe.statStages.speed).toBe(2);
  });

  it("copies the Speed that Chariot Distordu gives a Contestation holder", () => {
    const { foe } = playMove("trick-room", {
      at: CASTER_TILE,
      caster: { heldItemId: HeldItemId.RoomService, abilityId: "contrary" },
      foe: herb,
    });
    expect(foe.statStages.speed).toBe(1);
  });

  function retreat(caster: Partial<PokemonInstance>, foe: Partial<PokemonInstance>) {
    const to = { x: 1, y: 2 };
    const { engine, state } = setupMove("u-turn", { caster, foe });
    state.entryHazards.push({
      kind: EntryHazardKind.StickyWeb,
      layers: 1,
      tile: to,
    });
    const { success, events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "u-turn",
      targetPosition: FOE_TILE,
      retreatPosition: to,
    });
    expect(success).toBe(true);
    return { events, caster: state.pokemon.get("caster") };
  }

  it("sends home the user of Demi-Tour that retreats onto a Toile Gluante", () => {
    const { caster } = retreat(pack, {});
    expect(caster?.statStages.speed).toBe(-1);
    expect(caster?.position).toEqual(HOME);
  });

  it("replaces the retreat of Demi-Tour when Poisseux wakes Sac Fuite", () => {
    const { caster, events } = retreat(
      { ...pack, spawnPosition: { x: 0, y: 2 } },
      { abilityId: "gooey" },
    );
    expect(caster?.position).toEqual({ x: 0, y: 2 });
    expect(events.map(({ type }) => type)).not.toContain(BattleEventType.HitAndRunRetreat);
  });

  it("puts the holder under the Gaz Inhibiteur that covers its home", () => {
    const { engine, state } = setupMove("tackle", {
      caster: { abilityId: "intimidate", position: { x: 0, y: 2 } },
      foe: { ...pack, abilityId: "static" },
      ally: {
        playerId: PlayerId.Player2,
        abilityId: "neutralizing-gas",
        position: { x: 5, y: 4 },
      },
    });
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [
        { x: 1, y: 2 },
        { x: 2, y: 2 },
      ],
    });
    expect(state.pokemon.get("foe")?.position).toEqual(HOME);
    expect(state.pokemon.get("foe")?.abilitySuppressedByGas).toBe(true);
  });

  it("lets a holder sent home in mid-Vol strike from there", () => {
    const battle = playMove("fly", {
      caster: pack,
      foe: { abilityId: "intimidate", position: { x: 5, y: 2 } },
    });
    const { engine, state, caster } = battle;
    expect(caster.chargingMove?.moveId).toBe("fly");
    endActiveTurn(engine, caster.orientation);
    const step = engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.Move,
      pokemonId: "foe",
      path: [{ x: 4, y: 2 }, FOE_TILE],
    });
    expect(step.success).toBe(true);
    expect(caster.position).toEqual(HOME);
    expect(state.grid[HOME.y]?.[HOME.x]?.occupantId).toBe("caster");
    expect(caster.chargingMove?.moveId).toBe("fly");
    endTurnsUntil(battle, "caster");
    const strike = engine
      .getLegalActions(PlayerId.Player1)
      .find((action) => action.kind === ActionKind.UseMove && action.moveId === "fly");
    expect(strike).toBeDefined();
    expect(strike && engine.submitAction(PlayerId.Player1, strike).success).toBe(true);
    expect(caster.chargingMove).toBeUndefined();
  });
});

describe("status moves against a type that is immune", () => {
  const ground = { typeOverride: [PokemonType.Ground] };
  const effectiveness = (moveId: string, foe: Partial<PokemonInstance>) =>
    setupMove(moveId, { foe }).engine.previewMove("caster", moveId, "foe")?.damage?.effectiveness;

  it("Cage Éclair does nothing to a Ground type, unless it holds Point de Mire", () => {
    const paralysed = (foe: Partial<PokemonInstance>) =>
      playMove("thunder-wave", { foe }).foe.statusEffects.length;
    expect(paralysed({})).toBe(1);
    expect(paralysed(ground)).toBe(0);
    expect(paralysed({ ...ground, heldItemId: HeldItemId.RingTarget })).toBe(1);
    expect(effectiveness("thunder-wave", ground)).toBe(0);
  });

  it.each([
    ["eerie-impulse", PokemonType.Ground],
    ["growl", PokemonType.Ghost],
  ])("%s goes through, and its preview says so", (moveId, type) => {
    const foe = { typeOverride: [type] };
    const { statStages } = playMove(moveId, { foe }).foe;
    expect(statStages.attack + statStages.spAttack).toBeLessThan(0);
    expect(effectiveness(moveId, foe)).toBe(1);
  });
});
