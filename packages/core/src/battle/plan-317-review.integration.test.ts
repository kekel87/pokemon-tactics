import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { StatusType } from "../enums/status-type";
import { TerrainType } from "../enums/terrain-type";
import {
  buildItemTestEngine,
  CASTER_TILE,
  damageTo,
  endActiveTurn,
  FOE_TILE,
  MockBattle,
  MockPokemon,
  playMove,
  setupMove,
  volatile,
} from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";

const NEUTRAL = MockPokemon.base.statStages;
const HOME = { x: 5, y: 5 };

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const announced = (events: readonly BattleEvent[], abilityId: string) =>
  events.filter(
    (event) => event.type === BattleEventType.AbilityActivated && event.abilityId === abilityId,
  ).length;

const isConfused = (mon: PokemonInstance | undefined) =>
  mon?.volatileStatuses.some(({ type }) => type === StatusType.Confused);

const useMove = (moveId: string, targetPosition = FOE_TILE) => ({
  kind: ActionKind.UseMove,
  pokemonId: "caster",
  moveId,
  targetPosition,
});

describe("Danseuse (dancer): who it dances at", () => {
  const dancer = { abilityId: "dancer" };

  it("never strikes its own team", () => {
    const { events } = playMove("petal-dance", {
      foe: { playerId: PlayerId.Player1 },
      ally: dancer,
    });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(announced(events, "dancer")).toBe(0);
  });

  it("repeats a support dance of its teammate for itself", () => {
    const { ally } = playMove("swords-dance", { ally: dancer, at: CASTER_TILE });
    expect(ally().statStages.attack).toBe(2);
  });

  it("sweeps around itself with Danse-Folle, friends and foes", () => {
    const mon = (id: string, playerId: PlayerId, x: number, y: number, abilityId?: string) =>
      MockPokemon.fresh(MockPokemon.base, {
        id,
        playerId,
        position: { x, y },
        moveIds: ["teeter-dance"],
        abilityId,
      });
    const { engine, state } = buildItemTestEngine([
      mon("caster", PlayerId.Player1, 1, 2),
      mon("victim", PlayerId.Player2, 1, 3),
      mon("dancer", PlayerId.Player2, 4, 2, "dancer"),
      mon("friend", PlayerId.Player2, 4, 3),
      mon("enemy", PlayerId.Player1, 5, 2),
    ]);
    const { events } = engine.submitAction(
      PlayerId.Player1,
      useMove("teeter-dance", { x: 1, y: 2 }),
    );
    const confused = [...state.pokemon.values()].filter(isConfused).map(({ id }) => id);

    expect(announced(events, "dancer")).toBe(1);
    expect(confused).toEqual(["victim", "friend", "enemy"]);
  });
});

describe("Danseuse (dancer): what keeps it from dancing", () => {
  const dance = (overrides: Partial<PokemonInstance>, moveId = "swords-dance") =>
    playMove(moveId, {
      foe: { abilityId: "dancer", ...overrides },
      at: moveId === "swords-dance" ? CASTER_TILE : FOE_TILE,
    });
  const taunted = volatile(StatusType.Taunted, 3);

  it.each<[string, Partial<PokemonInstance>]>([
    ["Provoc", taunted],
    ["its recharge turn", { recharging: true }],
    ["fear", volatile(StatusType.Flinch, 1)],
    [
      "Entrave on that dance",
      {
        volatileStatuses: [
          { type: StatusType.Disabled, remainingTurns: 3, moveId: "swords-dance" },
        ],
      },
    ],
    [
      "a Choice item set on another move",
      { heldItemId: HeldItemId.ChoiceBand, lockedMoveId: "tackle" },
    ],
  ])("%s stops a status dance", (_, overrides) => {
    const { foe, events } = dance(overrides);
    expect(foe.statStages).toEqual(NEUTRAL);
    expect(announced(events, "dancer")).toBe(0);
  });

  it("dances through Provoc with an attack, and through Entrave on another move", () => {
    expect(announced(dance(taunted, "petal-dance").events, "dancer")).toBe(1);
    const { foe } = dance({
      volatileStatuses: [{ type: StatusType.Disabled, remainingTurns: 3, moveId: "tackle" }],
    });
    expect(foe.statStages.attack).toBe(2);
  });

  it("is held back by Attraction half the time", () => {
    const inLove = {
      volatileStatuses: [{ type: StatusType.Infatuated, remainingTurns: -1, sourceId: "caster" }],
    };
    expect(dance(inLove).foe.statStages.attack).toBe(2);
    vi.spyOn(Math, "random").mockReturnValue(0.49);
    const { foe, events } = dance(inLove);
    expect(foe.statStages).toEqual(NEUTRAL);
    expect(events.map(({ type }) => type)).toContain(BattleEventType.InfatuationTriggered);
  });

  it("is held back by confusion half the time, unless it dances for itself", () => {
    const dizzy = volatile(StatusType.Confused, 3);
    expect(announced(dance(dizzy, "petal-dance").events, "dancer")).toBe(1);
    vi.spyOn(Math, "random").mockReturnValue(0.49);
    const { foe, events } = dance(dizzy, "petal-dance");
    expect(announced(events, "dancer")).toBe(0);
    expect(events.map(({ type }) => type)).toContain(BattleEventType.ConfusionTriggered);
    expect(foe.volatileStatuses[0]?.remainingTurns).toBe(3);
    expect(dance(dizzy).foe.statStages.attack).toBe(2);
  });
});

describe("Danseuse (dancer): how hard it hits", () => {
  /** The dancer at `position` answers a Danse du Feu thrown east at another foe. */
  function answerFrom(
    position: { x: number; y: number },
    tile: Parameters<typeof MockBattle.setTile>[3] = {},
    caster: Partial<PokemonInstance> = {},
  ) {
    const { engine, state } = setupMove("fiery-dance", {
      caster,
      ally: { playerId: PlayerId.Player2, abilityId: "dancer", position },
    });
    MockBattle.setTile(state, position.x, position.y, tile);
    const { events } = engine.submitAction(PlayerId.Player1, useMove("fiery-dance"));
    expect(announced(events, "dancer")).toBe(1);
    return { events, damage: damageTo(events, "caster") };
  }

  it("counts the back of its target, the height and its own terrain", () => {
    const front = answerFrom({ x: 4, y: 2 }).damage;

    expect(front).toBeGreaterThan(0);
    expect(answerFrom({ x: 1, y: 2 }).damage).toBeGreaterThan(front);
    expect(answerFrom({ x: 4, y: 2 }, { height: 2 }).damage).toBeGreaterThan(front);
    expect(answerFrom({ x: 4, y: 2 }, { terrain: TerrainType.Magma }).damage).toBeGreaterThan(
      front,
    );
  });

  it("can miss", () => {
    const { events, damage } = answerFrom(
      { x: 4, y: 2 },
      {},
      { statStages: { ...NEUTRAL, evasion: 6 } },
    );
    expect(damage).toBe(0);
    expect(events).toContainEqual({
      type: BattleEventType.MoveMissed,
      attackerId: "ally",
      targetId: "caster",
    });
  });
});

describe("Repli Tactique, Escampette: HP it gives away, and Sans Limite", () => {
  const holder = {
    abilityId: "emergency-exit",
    spawnPosition: HOME,
    currentHp: 205,
  };

  it.each(["substitute", "belly-drum", "shed-tail"])("stays after paying for %s", (moveId) => {
    const { caster } = playMove(moveId, {
      caster: { ...holder, currentHp: 300 },
      ally: {},
      at: moveId === "shed-tail" ? { x: 2, y: 3 } : CASTER_TILE,
    });
    expect(caster.currentHp).toBeLessThanOrEqual(200);
    expect(caster.position).toEqual(CASTER_TILE);
  });

  it("stays after Balance", () => {
    const { foe } = playMove("pain-split", { caster: { currentHp: 20 }, foe: holder });
    expect(foe.currentHp).toBeLessThan(200);
    expect(foe.position).toEqual(FOE_TILE);
  });

  it("goes home after its own recoil", () => {
    const { caster } = playMove("double-edge", { caster: holder });
    expect(caster.currentHp).toBeLessThanOrEqual(200);
    expect(caster.position).toEqual(HOME);
  });

  it("stays when Sans Limite strengthens the hit, not otherwise", () => {
    const sheerForce = { abilityId: "sheer-force" };
    const boosted = playMove("ice-beam", { caster: sheerForce, foe: holder });
    const plain = playMove("tackle", { caster: sheerForce, foe: holder });

    expect(boosted.foe.currentHp).toBeLessThanOrEqual(200);
    expect(boosted.foe.position).toEqual(FOE_TILE);
    expect(plain.foe.position).toEqual(HOME);
  });

  it.each([HeldItemId.RedCard, HeldItemId.EjectButton])(
    "keeps %s quiet against Sans Limite",
    (heldItemId) => {
      const send = (moveId: string) =>
        playMove(moveId, {
          caster: { abilityId: "sheer-force", spawnPosition: HOME },
          foe: { heldItemId, spawnPosition: HOME },
        }).foe.heldItemId;

      expect(send("ice-beam")).toBe(heldItemId);
      expect(send("tackle")).toBeUndefined();
    },
  );
});

describe("a Choice item received on the way", () => {
  const giver = { abilityId: "symbiosis", heldItemId: HeldItemId.ChoiceBand };

  it("does not lock the move that brought it", () => {
    const given = playMove("tackle", { caster: { heldItemId: HeldItemId.NormalGem }, ally: giver });
    const stolen = playMove("thief", { foe: { heldItemId: HeldItemId.ChoiceBand } });
    const conjured = playMove("ember", {
      caster: { abilityId: "magician" },
      foe: { heldItemId: HeldItemId.ChoiceBand },
    });

    for (const { caster } of [given, stolen, conjured]) {
      expect(caster.heldItemId).toBe(HeldItemId.ChoiceBand);
      expect(caster.lockedMoveId).toBeUndefined();
    }
  });

  it("still locks the move of who held it from the start", () => {
    const { caster } = playMove("tackle", { caster: { heldItemId: HeldItemId.ChoiceBand } });
    expect(caster.lockedMoveId).toBe("tackle");
  });
});

describe("items used up without being eaten", () => {
  const giver = { abilityId: "symbiosis", heldItemId: HeldItemId.Leftovers };

  it("a burst Ballon leaves nothing to pick up nor recycle, but calls Symbiose", () => {
    const { engine, caster, foe } = playMove("tackle", {
      caster: { abilityId: "pickup" },
      foe: { heldItemId: HeldItemId.AirBalloon },
    });
    endActiveTurn(engine);
    expect(caster.heldItemId).toBeUndefined();
    expect(foe.consumedItemId).toBeUndefined();

    const passed = playMove("tackle", {
      foe: { heldItemId: HeldItemId.AirBalloon },
      ally: { ...giver, playerId: PlayerId.Player2 },
    });
    expect(passed.foe.heldItemId).toBe(HeldItemId.Leftovers);
  });

  it("an item thrown by Dégommage is picked up once, by Ramassage", () => {
    const battle = playMove("fling", {
      caster: { heldItemId: HeldItemId.SitrusBerry },
      ally: { abilityId: "pickup" },
    });
    battle.engine.pinActiveForTest("ally");
    endActiveTurn(battle.engine);

    expect(battle.ally().heldItemId).toBe(HeldItemId.SitrusBerry);
    expect(battle.caster.consumedItemId).toBeUndefined();
    expect(battle.foe.consumedItemId).toBeUndefined();
  });

  it("Symbiose replaces an item thrown by Dégommage", () => {
    const { caster, ally } = playMove("fling", {
      caster: { heldItemId: HeldItemId.HardStone },
      ally: giver,
    });
    expect([caster.heldItemId, ally().heldItemId]).toEqual([HeldItemId.Leftovers, undefined]);
  });
});

it("forecasts a likely damage between the bounds against Fantômasque", () => {
  const { engine } = setupMove("bullet-seed", {
    foe: { abilityId: "disguise", revealedAbility: true },
  });
  const estimate = engine.estimateDamage("caster", "bullet-seed", "foe");

  expect(estimate?.min).toBeGreaterThan(0);
  expect(estimate?.likely).toBeGreaterThanOrEqual(estimate?.min ?? Number.POSITIVE_INFINITY);
  expect(estimate?.likely).toBeLessThanOrEqual(estimate?.max ?? 0);
});

it("undoing a step gives back the item it cost a foe and what Symbiose handed over", () => {
  const { engine, state } = setupMove("tackle", {
    caster: { abilityId: "intimidate" },
    foe: { heldItemId: HeldItemId.AdrenalineOrb, position: { x: 3, y: 4 } },
    ally: {
      playerId: PlayerId.Player2,
      abilityId: "symbiosis",
      heldItemId: HeldItemId.Leftovers,
      position: { x: 5, y: 4 },
    },
  });
  const team = () => structuredClone([...state.pokemon.values()]);
  const before = team();
  const step = () =>
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [{ x: 2, y: 3 }],
    });

  const { events } = step();
  const after = team();
  expect(announced(events, "symbiosis")).toBe(1);
  expect(state.pokemon.get("foe")?.heldItemId).toBe(HeldItemId.Leftovers);

  engine.submitAction(PlayerId.Player1, { kind: ActionKind.UndoMove, pokemonId: "caster" });
  expect(team()).toEqual(before);

  expect(announced(step().events, "symbiosis")).toBe(1);
  expect(team()).toEqual(after);
});
