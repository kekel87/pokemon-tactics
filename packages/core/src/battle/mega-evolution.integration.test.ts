import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { DefensiveKind } from "../enums/defensive-kind";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { FieldGlobalKind } from "../enums/field-global-kind";
import { HeldItemId } from "../enums/held-item-id";
import { MegaBlockReason } from "../enums/mega-block-reason";
import { PlayerId } from "../enums/player-id";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { TerrainType } from "../enums/terrain-type";
import { Weather } from "../enums/weather";
import {
  CASTER_TILE,
  damageTo,
  endTurnsUntil,
  eventTypes,
  FOE_TILE,
  megaHolderTraits,
  type PlayedMove,
  playMove,
  setupMove,
  volatile,
} from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";
import { asRevealed } from "./as-revealed";
import { returnToStartingForm } from "./battle-form";
import { clearVolatileState } from "./clear-volatile-state";
import { effectiveAbilityId } from "./effective-ability";
import { postFieldGlobalZone } from "./field-global-system";

const MAWILE = megaHolderTraits("mawile", HeldItemId.Mawilite, { abilityId: "intimidate" });
const CHARIZARD_X = megaHolderTraits("charizard", HeldItemId.CharizarditeX);
const CHARIZARD_Y = megaHolderTraits("charizard", HeldItemId.CharizarditeY);

type Battle = Pick<PlayedMove, "engine" | "state">;

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

function monOf({ state }: Battle, id: string): PokemonInstance {
  const mon = state.pokemon.get(id);
  if (!mon) {
    throw new Error(`${id} is not on the board`);
  }
  return mon;
}

function megaEvolve(
  { engine }: Battle,
  pokemonId = "caster",
  playerId: PlayerId = PlayerId.Player1,
) {
  return engine.submitAction(playerId, { kind: ActionKind.MegaEvolve, pokemonId });
}

function legalKinds({ engine }: Battle): Set<string> {
  return new Set(engine.getLegalActions(PlayerId.Player1).map(({ kind }) => kind));
}

function stepOf(battle: Battle) {
  const step = battle.engine
    .getLegalActions(PlayerId.Player1)
    .find((action) => action.kind === ActionKind.Move);
  if (step === undefined) {
    throw new Error("nowhere to go");
  }
  return battle.engine.submitAction(PlayerId.Player1, step);
}

describe("rule 1: who may Mega Evolve", () => {
  it("offers it to the holder of its own stone", () => {
    expect(legalKinds(setupMove("tackle", { caster: MAWILE }))).toContain(ActionKind.MegaEvolve);
  });

  it("offers nothing without the stone, nor with the stone of another species", () => {
    const bare = setupMove("tackle", { caster: { ...MAWILE, heldItemId: undefined } });
    const foreign = setupMove("tackle", { caster: { heldItemId: HeldItemId.Mawilite } });

    for (const battle of [bare, foreign]) {
      expect(battle.engine.megaOfferOf("caster")).toBeNull();
      expect(legalKinds(battle)).not.toContain(ActionKind.MegaEvolve);
      expect(megaEvolve(battle).success).toBe(false);
    }
  });

  it("refuses a copy made by Morphing", () => {
    const { engine, state } = playMove("transform", {
      caster: { ...MAWILE },
      foe: { definitionId: "snorlax" },
    });
    endTurnsUntil({ engine, state }, "caster");

    expect(engine.megaOfferOf("caster")?.blockedBy).toBe(MegaBlockReason.Transformed);
    expect(megaEvolve({ engine, state }).success).toBe(false);
  });

  it("gives each team one for the whole battle", () => {
    const battle = setupMove("tackle", { caster: MAWILE, ally: CHARIZARD_X, foe: CHARIZARD_Y });
    megaEvolve(battle);
    endTurnsUntil(battle, "ally");

    expect(battle.engine.megaOfferOf("ally")?.blockedBy).toBe(MegaBlockReason.TeamSpent);
    expect(megaEvolve(battle, "ally").success).toBe(false);

    endTurnsUntil(battle, "foe");
    expect(megaEvolve(battle, "foe", PlayerId.Player2).success).toBe(true);
    expect(battle.state.megaEvolvedPlayerIds).toEqual([PlayerId.Player1, PlayerId.Player2]);
  });

  it("writes nothing on the state until somebody does", () => {
    expect(setupMove("tackle", { caster: MAWILE }).state).not.toHaveProperty(
      "megaEvolvedPlayerIds",
    );
  });
});

describe("rule 2: when", () => {
  it("costs neither the move, nor the step, nor any charge time", () => {
    const battle = setupMove("tackle", { caster: MAWILE });
    const timeline = battle.engine.predictCtTimeline(1);
    megaEvolve(battle);

    expect(battle.state.activePokemonId).toBe("caster");
    expect(battle.engine.predictCtTimeline(1)).toEqual(timeline);
    expect(legalKinds(battle)).toEqual(
      new Set([ActionKind.Move, ActionKind.UseMove, ActionKind.EndTurn]),
    );
  });

  it("may come after the step", () => {
    const battle = setupMove("tackle", { caster: MAWILE });
    stepOf(battle);

    expect(megaEvolve(battle).success).toBe(true);
    expect(legalKinds(battle)).toContain(ActionKind.EndTurn);
  });

  it("is over once the move is used", () => {
    const battle = playMove("tackle", { caster: MAWILE });

    expect(battle.engine.megaOfferOf("caster")?.blockedBy).toBe(MegaBlockReason.TooLate);
    expect(megaEvolve(battle).success).toBe(false);
  });

  it("comes before confusion and spends none of its luck", () => {
    const battle = setupMove("tackle", {
      caster: { ...MAWILE, ...volatile(StatusType.Confused, 3) },
    });
    const { success, events } = megaEvolve(battle);

    expect(success).toBe(true);
    expect(eventTypes(events)).not.toContain(BattleEventType.ConfusionTriggered);
    expect(eventTypes(events)).not.toContain(BattleEventType.ConfusionResisted);
  });
});

describe("rule 3: what changes and what stays", () => {
  it("takes the types, stats, talent and weight of the Mega and keeps the rest", () => {
    const battle = setupMove("tackle", {
      caster: {
        ...CHARIZARD_X,
        currentHp: 50,
        statusEffects: [{ type: StatusType.Burned, remainingTurns: null }],
      },
    });
    const mon = monOf(battle, "caster");
    mon.statStages[StatName.Attack] = 2;
    const { maxHp, currentHp } = mon;
    const { events } = megaEvolve(battle);

    expect(eventTypes(events).slice(0, 2)).toEqual([
      BattleEventType.MegaEvolved,
      BattleEventType.FormChanged,
    ]);
    expect(mon).toMatchObject({
      definitionId: "charizard-mega-x",
      abilityId: "tough-claws",
      weight: 110.5,
      currentHp,
      maxHp,
      heldItemId: HeldItemId.CharizarditeX,
      statusEffects: [{ type: StatusType.Burned }],
    });
    expect(mon.baseStats.attack).toBe(130);
    expect(mon.statStages[StatName.Attack]).toBe(2);
  });

  it("brings the sun with Méga-Dracaufeu Y, at once", () => {
    const battle = setupMove("tackle", { caster: CHARIZARD_Y });
    megaEvolve(battle);

    expect(battle.state.weather).toBe(Weather.Sun);
  });

  it("lets the slower of two weather setters have the last word, as on entry", () => {
    const weatherAgainst = (speed: number) => {
      const battle = setupMove("tackle", { caster: CHARIZARD_Y, foe: { abilityId: "drizzle" } });
      expect(battle.state.weather).toBe(Weather.Rain);
      const foe = monOf(battle, "foe");
      foe.combatStats = { ...foe.combatStats, speed };
      megaEvolve(battle);
      return battle.state.weather;
    };

    expect(weatherAgainst(5)).toBe(Weather.Rain);
    expect(weatherAgainst(400)).toBe(Weather.Sun);
  });

  it("drops the Intimidation it had with the talent that made it", () => {
    const battle = setupMove("tackle", { caster: MAWILE });
    const isIntimidated = () =>
      monOf(battle, "foe").volatileStatuses.some(({ type }) => type === StatusType.Intimidated);
    expect(isIntimidated()).toBe(true);
    megaEvolve(battle);

    expect(effectiveAbilityId(monOf(battle, "caster"))).toBe("huge-power");
    expect(isIntimidated()).toBe(false);
  });

  it("brings its own talent over the one Échange gave it, and not over Suc Digestif", () => {
    const swapped = setupMove("tackle", { caster: { ...MAWILE, abilityIdOverride: "levitate" } });
    const sealed = setupMove("tackle", { caster: { ...MAWILE, abilitySuppressed: true } });
    megaEvolve(swapped);
    megaEvolve(sealed);

    expect(effectiveAbilityId(monOf(swapped, "caster"))).toBe("huge-power");
    expect(effectiveAbilityId(monOf(sealed, "caster"))).toBeUndefined();
  });

  it("keeps its Clone", () => {
    const battle = setupMove("tackle", { caster: { ...MAWILE, substituteHp: 20 } });
    megaEvolve(battle);

    expect(monOf(battle, "caster").substituteHp).toBe(20);
  });

  it("strikes twice as hard with Coloforce", () => {
    const strike = (isMega: boolean) => {
      const battle = setupMove("iron-head", { caster: { ...MAWILE } });
      if (isMega) {
        megaEvolve(battle);
      }
      return battle.engine.previewMove("caster", "iron-head", "foe", FOE_TILE)?.damage?.max ?? 0;
    };

    expect(strike(true)).toBeGreaterThan(strike(false) * 2);
  });

  it("puts Méga-Dracaufeu X on the ground it flew over", () => {
    const battle = setupMove("tackle", { caster: CHARIZARD_X });
    const tile = battle.state.grid[2]?.[2];
    if (tile === undefined) {
      throw new Error("no tile");
    }
    tile.terrain = TerrainType.DeepWater;
    expect(battle.engine.megaOfferOf("caster")?.isFatal).toBe(true);
    megaEvolve(battle);

    expect(monOf(battle, "caster").currentHp).toBe(0);
  });
});

describe("rule 3: the ground under Méga-Dracaufeu X", () => {
  const over = (currentHp: number, layers: number, terrain?: TerrainType) => {
    const battle = setupMove("tackle", { caster: { ...CHARIZARD_X, currentHp } });
    const { state } = battle;
    state.entryHazards.push({ kind: EntryHazardKind.Spikes, tile: { x: 2, y: 2 }, layers });
    const tile = state.grid[2]?.[2];
    if (tile !== undefined && terrain !== undefined) {
      tile.terrain = terrain;
    }
    const isFatal = battle.engine.megaOfferOf("caster")?.isFatal;
    megaEvolve(battle);
    return { isFatal, currentHp: monOf(battle, "caster").currentHp };
  };
  const maxHp = CHARIZARD_X.maxHp ?? 0;

  it("foresees the traps that finish it", () => {
    const loss = Math.floor(maxHp / 4);
    expect(over(loss, 3)).toEqual({ isFatal: true, currentHp: 0 });
    expect(over(loss + 1, 3)).toEqual({ isFatal: false, currentHp: 1 });
  });

  it("adds what the ground itself takes", () => {
    const survivor = over(maxHp, 1, TerrainType.Swamp);
    expect(survivor.isFatal).toBe(false);
    const loss = maxHp - survivor.currentHp;
    expect(over(loss, 1, TerrainType.Swamp).isFatal).toBe(true);
    expect(over(loss + 1, 1, TerrainType.Swamp).isFatal).toBe(false);
  });

  it("says nothing of a trap that Méga-Dracaufeu Y keeps flying over", () => {
    const { engine, state } = setupMove("tackle", { caster: { ...CHARIZARD_Y, currentHp: 1 } });
    state.entryHazards.push({ kind: EntryHazardKind.Spikes, tile: { x: 2, y: 2 }, layers: 3 });
    expect(engine.megaOfferOf("caster")?.isFatal).toBe(false);
  });
});

describe("rule 3: the types", () => {
  it("makes Méga-Dracaufeu X a target for Ground moves", () => {
    const quake = (isMega: boolean) => {
      const battle = setupMove("tackle", { caster: CHARIZARD_X, foe: { moveIds: ["earthquake"] } });
      if (isMega) {
        megaEvolve(battle);
      }
      return battle.engine.estimateDamage("foe", "earthquake", "caster")?.effectiveness;
    };
    expect([quake(false), quake(true)]).toEqual([0, 2]);
  });
});

describe("rule 4: Speed", () => {
  it("counts from the next filling of the gauge", () => {
    const battle = setupMove("tackle", { caster: CHARIZARD_X });
    const gainOf = () => battle.engine.getTurnOrderSpeed(monOf(battle, "caster")).baseSpeed;
    const mon = monOf(battle, "caster");
    mon.battleForms = mon.battleForms?.map((form) => ({
      ...form,
      baseStats: { ...form.baseStats, speed: form.definitionId === "charizard" ? 20 : 130 },
    }));
    mon.baseStats = { ...mon.baseStats, speed: 20 };
    const reach = () =>
      battle.engine
        .getLegalActions(PlayerId.Player1)
        .filter((action) => action.kind === ActionKind.Move).length;
    const reachBefore = reach();
    megaEvolve(battle);

    expect(gainOf()).toBe(130);
    expect(reach()).toBeGreaterThan(reachBefore);
  });
});

describe("rule 5: how long", () => {
  it("lasts until the K.O., which gives back the form and the talent it came with", () => {
    const battle = setupMove("tackle", { caster: MAWILE });
    megaEvolve(battle);
    const mon = monOf(battle, "caster");
    returnToStartingForm(mon);
    clearVolatileState(mon);

    expect(mon).toMatchObject({ definitionId: "mawile", abilityId: "intimidate" });
    expect(battle.engine.megaOfferOf("caster")?.blockedBy).toBe(MegaBlockReason.TeamSpent);
  });

  it("comes back from Second Souffle in its base form, without another Mega Evolution", () => {
    const battle = setupMove("tackle", {
      caster: { ...MAWILE, currentHp: 1 },
      ally: { moveIds: ["tackle", "revival-blessing"] },
    });
    const allyUses = (moveId: string) => {
      endTurnsUntil(battle, "ally");
      return battle.engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: "ally",
        moveId,
        targetPosition: CASTER_TILE,
      });
    };
    megaEvolve(battle);
    const mon = monOf(battle, "caster");
    expect(mon.definitionId).toBe("mawile-mega");

    allyUses("tackle");
    expect(mon).toMatchObject({ currentHp: 0, definitionId: "mawile" });
    expect(allyUses("revival-blessing").success).toBe(true);
    endTurnsUntil(battle, "caster");

    expect(mon.currentHp).toBeGreaterThan(0);
    expect(mon).toMatchObject({
      definitionId: "mawile",
      abilityId: "intimidate",
      combatStats: MAWILE.combatStats,
      heldItemId: HeldItemId.Mawilite,
    });
    expect(battle.engine.megaOfferOf("caster")?.blockedBy).toBe(MegaBlockReason.TeamSpent);
    expect(legalKinds(battle)).not.toContain(ActionKind.MegaEvolve);
  });

  it("offers a Mega nothing more", () => {
    const battle = setupMove("tackle", { caster: MAWILE });
    megaEvolve(battle);

    expect(battle.engine.megaOfferOf("caster")).toBeNull();
  });
});

describe("rule 6: no way back", () => {
  it("settles the step made before it", () => {
    const battle = setupMove("tackle", { caster: MAWILE });
    stepOf(battle);
    expect(legalKinds(battle)).toContain(ActionKind.UndoMove);
    megaEvolve(battle);

    expect(legalKinds(battle)).not.toContain(ActionKind.UndoMove);
  });

  it("lets the step made after it be taken back, and stays a Mega", () => {
    const battle = setupMove("tackle", { caster: MAWILE });
    megaEvolve(battle);
    stepOf(battle);
    battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UndoMove,
      pokemonId: "caster",
    });

    expect(monOf(battle, "caster")).toMatchObject({
      definitionId: "mawile-mega",
      position: { x: 2, y: 2 },
    });
  });
});

describe("rule 7: the stone stays", () => {
  it.each(["knock-off", "thief", "trick"])("resists %s", (moveId) => {
    const { foe } = playMove(moveId, { foe: MAWILE });
    expect(foe.heldItemId).toBe(HeldItemId.Mawilite);
  });

  it("can't be thrown by its own species, and is an ordinary item for the others", () => {
    const throwers = [MAWILE, { heldItemId: HeldItemId.Mawilite }].map((caster) =>
      legalKinds(setupMove("fling", { caster })).has(ActionKind.UseMove),
    );
    expect(throwers).toEqual([false, true]);
  });

  it("leaves another species like any item", () => {
    const { foe } = playMove("knock-off", { foe: { heldItemId: HeldItemId.Mawilite } });
    expect(foe.heldItemId).toBeUndefined();
  });
});

describe("rule 8: what the foe knows", () => {
  it("knows nothing before, the item and the talent after", () => {
    const battle = setupMove("tackle", { caster: MAWILE });
    const mon = monOf(battle, "caster");
    expect(asRevealed(mon)).not.toHaveProperty("heldItemId");
    expect(asRevealed(mon)).not.toHaveProperty("megaEvolution");
    megaEvolve(battle);

    expect(mon).toMatchObject({ revealedItem: true, revealedAbility: true });
  });
});

describe("Mega Evolution among other mechanics", () => {
  it("leaves Imposteur with the copy it made before, which can't Mega Evolve", () => {
    const battle = setupMove("tackle", {
      caster: MAWILE,
      foe: { ...MAWILE, definitionId: "ditto", abilityId: "imposter" },
    });
    megaEvolve(battle);

    expect(monOf(battle, "foe").transformState?.definitionId).toBe("mawile");
    expect(monOf(battle, "foe").transformState?.combatStats).toEqual(MAWILE.combatStats);
    expect(battle.engine.megaOfferOf("foe")?.blockedBy).toBe(MegaBlockReason.Transformed);
  });

  it("is copied as it stands by Morphing, its talent included", () => {
    const battle = setupMove("tackle", { caster: MAWILE, foe: { moveIds: ["transform"] } });
    megaEvolve(battle);
    endTurnsUntil(battle, "foe");
    battle.engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.UseMove,
      pokemonId: "foe",
      moveId: "transform",
      targetPosition: CASTER_TILE,
    });
    const copy = monOf(battle, "foe");

    expect(copy.transformState?.definitionId).toBe("mawile-mega");
    expect(copy.transformState?.combatStats).toEqual(monOf(battle, "caster").combatStats);
    expect(effectiveAbilityId(copy)).toBe("huge-power");
    expect(battle.engine.megaOfferOf("foe")).toBeNull();
  });

  it("goes through Zone Magique, as in the games", () => {
    const battle = setupMove("tackle", { caster: MAWILE });
    postFieldGlobalZone(battle.state, monOf(battle, "foe"), FieldGlobalKind.MagicRoom);

    expect(battle.engine.megaOfferOf("caster")?.blockedBy).toBeNull();
    expect(megaEvolve(battle).success).toBe(true);
    expect(monOf(battle, "caster").definitionId).toBe("mawile-mega");
  });
});

describe("Amour Filial", () => {
  const MOTHER = { abilityId: "parental-bond" };
  const hits = ({ events }: PlayedMove) =>
    events.flatMap((event) =>
      event.type === BattleEventType.DamageDealt && event.targetId === "foe" ? [event.amount] : [],
    );

  it("strikes a second time for a quarter of the damage, as foreseen", () => {
    const played = playMove("tackle", { caster: MOTHER });
    const [first = 0, second = 0, ...rest] = hits(played);

    expect(rest).toEqual([]);
    expect(second).toBeGreaterThanOrEqual(Math.floor(first * 0.25 * 0.8));
    expect(second).toBeLessThanOrEqual(Math.ceil(first * 0.25 * 1.25));
    const dealt = damageTo(played.events, "foe");
    expect(dealt).toBeGreaterThanOrEqual(played.forecast?.min ?? Number.POSITIVE_INFINITY);
    expect(dealt).toBeLessThanOrEqual(played.forecast?.max ?? 0);
  });

  it("doubles the second blow of Assurance, that the first one wakes, as foreseen", () => {
    const played = playMove("assurance", { caster: MOTHER, foe: { currentHp: 4000, maxHp: 4000 } });
    const [first = 0, second = 0] = hits(played);

    expect(second).toBeGreaterThan(first * 0.4);
    expect(first + second).toBeLessThanOrEqual(played.forecast?.max ?? 0);
    expect(played.forecast?.max ?? 0).toBeLessThanOrEqual((first + second) * 1.25);
  });

  it.each(["double-kick", "rollout", "fissure", "dynamax-cannon"])(
    "adds nothing to %s",
    (moveId) => {
      const count = (caster: Partial<PokemonInstance>) =>
        hits(playMove(moveId, { caster, foe: { currentHp: 4000, maxHp: 4000 } })).length;
      expect(count(MOTHER)).toBe(count({}));
    },
  );

  it("strikes each target once when the move reaches several", () => {
    const at = { x: 2, y: 2 };
    const ally = { position: { x: 2, y: 1 } };
    expect(hits(playMove("earthquake", { caster: MOTHER, ally, at }))).toHaveLength(1);
    expect(hits(playMove("earthquake", { caster: MOTHER, at }))).toHaveLength(2);
  });

  it("counts a target that Lévitation keeps out of reach, as foreseen", () => {
    const at = { x: 2, y: 2 };
    const ally = { position: { x: 2, y: 1 }, abilityId: "levitate" };
    const foe = { heldItemId: HeldItemId.FocusSash, currentHp: 10, maxHp: 10 };
    const played = playMove("earthquake", { caster: MOTHER, ally, at });
    const dealt = damageTo(played.events, "foe");

    expect(hits(played)).toHaveLength(1);
    expect(dealt).toBeGreaterThanOrEqual(played.forecast?.min ?? Number.POSITIVE_INFINITY);
    expect(dealt).toBeLessThanOrEqual(played.forecast?.max ?? 0);
    expect(
      setupMove("earthquake", { caster: MOTHER, ally, foe }).engine.previewMove(
        "caster",
        "earthquake",
        "foe",
        at,
      )?.survivalGuard,
    ).toBe("focus-sash");
    expect(playMove("earthquake", { caster: MOTHER, ally, foe, at }).foe.currentHp).toBe(1);
  });

  it("lets Prévention stop a zone whole when it strikes several", () => {
    const at = { x: 2, y: 2 };
    const foe = { activeDefense: { kind: DefensiveKind.QuickGuard, appliedAtAction: 0 } };
    const speedOf = (options: Parameters<typeof playMove>[1]) =>
      playMove("bulldoze", { caster: MOTHER, at, ...options }).foe.statStages[StatName.Speed];

    expect(speedOf({ foe, ally: { position: { x: 2, y: 1 } } })).toBe(0);
    expect(speedOf({ foe })).toBe(-1);
  });

  it.each(["super-fang", "natures-madness", "ruination"])("halves twice with %s", (moveId) => {
    const { foe, events } = playMove(moveId, { caster: MOTHER });
    expect(foe.currentHp).toBe(100);
    expect(eventTypes(events)).toContain(BattleEventType.MultiHitComplete);
    expect(playMove(moveId).foe.currentHp).toBe(200);
  });

  it("plays the added effects of a move once", () => {
    const { caster } = playMove("power-up-punch", { caster: MOTHER });
    expect(caster.statStages[StatName.Attack]).toBe(1);
  });

  it("goes past Fermeté with its second blow", () => {
    const { foe } = playMove("tackle", {
      caster: { ...MOTHER, combatStats: { ...MAWILE.combatStats, attack: 999 } as never },
      foe: { abilityId: "sturdy", currentHp: 20, maxHp: 20 },
    });
    expect(foe.currentHp).toBe(0);
  });

  it("lowers a stat once with a status move", () => {
    const { foe } = playMove("leer", { caster: MOTHER });
    expect(foe.statStages[StatName.Defense]).toBe(-1);
  });
});
