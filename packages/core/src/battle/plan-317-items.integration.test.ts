import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import {
  CASTER_TILE,
  endActiveTurn,
  endTurnsUntil,
  MockPokemon,
  playMove,
  setupMove,
} from "../testing";
import type { BattleEvent } from "../types/battle-event";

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

describe("Ruminant (cud-chew)", () => {
  const wounded = { abilityId: "cud-chew", heldItemId: HeldItemId.SitrusBerry, currentHp: 201 };

  it("eats its berry again at the end of its next turn, once", () => {
    const battle = playMove("tackle", { foe: wounded });
    const { foe } = battle;
    const afterFirstBite = foe.currentHp;
    expect(foe.heldItemId).toBeUndefined();

    endTurnsUntil(battle, "foe");
    expect(foe.currentHp).toBe(afterFirstBite);
    endActiveTurn(battle.engine);
    expect(foe.currentHp).toBe(afterFirstBite + 100);
    expect(foe.revealedAbility).toBe(true);

    foe.currentHp = 100;
    endTurnsUntil(battle, "foe");
    endActiveTurn(battle.engine);
    expect(foe.currentHp).toBe(100);
  });

  it("does not chew a berry that was stolen from it", () => {
    const battle = playMove("pluck", { foe: { ...wounded, currentHp: 400 } });
    endTurnsUntil(battle, "foe");
    const before = battle.foe.currentHp;
    endActiveTurn(battle.engine);

    expect(battle.foe.currentHp).toBe(before);
  });
});

describe("Symbiose (symbiosis)", () => {
  const eats = { heldItemId: HeldItemId.SitrusBerry, currentHp: 201 };
  const giver = (x: number, y: number) => ({
    playerId: PlayerId.Player2,
    abilityId: "symbiosis",
    heldItemId: HeldItemId.Leftovers,
    position: { x, y },
  });

  it("hands its item to the teammate that just used its own", () => {
    const { events, foe, ally } = playMove("tackle", { foe: eats, ally: giver(4, 3) });

    expect(foe.heldItemId).toBe(HeldItemId.Leftovers);
    expect(ally().heldItemId).toBeUndefined();
    expect(announced(events, "symbiosis")).toBe(1);
    expect(events.some(({ type }) => type === BattleEventType.ItemPassedOn)).toBe(true);
  });

  it("keeps it out of reach, or for a teammate whose berry was stolen", () => {
    const far = playMove("tackle", { foe: eats, ally: giver(5, 3) });
    const robbed = playMove("pluck", {
      foe: { ...eats, currentHp: 400 },
      ally: giver(4, 3),
    });

    expect(far.ally().heldItemId).toBe(HeldItemId.Leftovers);
    expect(robbed.ally().heldItemId).toBe(HeldItemId.Leftovers);
  });

  it("answers Sac Fuite on the spot, without a loop", () => {
    const { events, foe, ally } = playMove("growl", {
      foe: { heldItemId: HeldItemId.EjectPack, spawnPosition: { x: 5, y: 3 } },
      ally: { ...giver(5, 4), heldItemId: HeldItemId.EjectPack },
    });

    expect(foe.heldItemId).toBe(HeldItemId.EjectPack);
    expect(ally().heldItemId).toBeUndefined();
    expect(announced(events, "symbiosis")).toBe(1);
  });
});

describe("Ramassage (pickup)", () => {
  /** The foe eats its berry, then the picker plays from `position`. */
  function pickAfterBerry(position: { x: number; y: number }, heldItemId?: HeldItemId) {
    const battle = playMove("tackle", {
      foe: { heldItemId: HeldItemId.SitrusBerry, currentHp: 201 },
      ally: { abilityId: "pickup", position, heldItemId },
    });
    if (battle.state.activePokemonId === "caster") {
      endActiveTurn(battle.engine);
    }
    if (battle.state.activePokemonId !== "ally") {
      battle.engine.pinActiveForTest("ally");
    }
    endActiveTurn(battle.engine);
    return battle;
  }

  it("picks up the item an adjacent mon has just used", () => {
    const { foe, ally } = pickAfterBerry({ x: 4, y: 3 });

    expect(ally().heldItemId).toBe(HeldItemId.SitrusBerry);
    expect(ally().revealedAbility).toBe(true);
    expect(foe.consumedItemId).toBeUndefined();
  });

  it("finds nothing out of reach, or with its hands full", () => {
    expect(pickAfterBerry({ x: 5, y: 2 }).ally().heldItemId).toBeUndefined();
    expect(pickAfterBerry({ x: 4, y: 3 }, HeldItemId.Leftovers).ally().heldItemId).toBe(
      HeldItemId.Leftovers,
    );
  });

  it("is too late once the user has started another turn", () => {
    const battle = playMove("tackle", {
      foe: { heldItemId: HeldItemId.SitrusBerry, currentHp: 201 },
      ally: { abilityId: "pickup", position: { x: 5, y: 5 } },
    });
    endTurnsUntil(battle, "foe");
    battle.ally().position = { x: 4, y: 3 };
    battle.engine.pinActiveForTest("ally");
    endActiveTurn(battle.engine);

    expect(battle.ally().heldItemId).toBeUndefined();
  });
});

describe("Opportuniste (opportunist)", () => {
  const NEUTRAL = MockPokemon.base.statStages;

  it("copies the rises of a foe within 3 tiles", () => {
    const near = playMove("swords-dance", { foe: { abilityId: "opportunist" }, at: CASTER_TILE });
    const far = playMove("swords-dance", {
      foe: { abilityId: "opportunist", position: { x: 5, y: 3 } },
      at: CASTER_TILE,
    });

    expect(near.foe.statStages).toEqual({ ...NEUTRAL, attack: 2 });
    expect(announced(near.events, "opportunist")).toBe(1);
    expect(far.foe.statStages).toEqual(NEUTRAL);
  });

  it("does not answer another Opportuniste nor Feuille Copieuse", () => {
    const { caster, foe } = playMove("swords-dance", {
      caster: { abilityId: "opportunist", heldItemId: HeldItemId.MirrorHerb },
      foe: { abilityId: "opportunist", heldItemId: HeldItemId.MirrorHerb },
      at: CASTER_TILE,
    });

    expect(caster.statStages.attack).toBe(2);
    expect(caster.heldItemId).toBe(HeldItemId.MirrorHerb);
    expect(foe.statStages.attack).toBe(4);
  });

  it("leaves drops and rewritten stages alone", () => {
    expect(playMove("growl", { foe: { abilityId: "opportunist" } }).foe.statStages.attack).toBe(-1);
    const { foe } = playMove("haze", {
      caster: { statStages: { ...NEUTRAL, attack: -2 } },
      foe: { abilityId: "opportunist" },
      at: CASTER_TILE,
    });
    expect(foe.statStages).toEqual(NEUTRAL);
  });

  it("is undone with the step that woke it", () => {
    const { engine, state } = setupMove("tackle", { foe: { abilityId: "opportunist" } });
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [{ x: 2, y: 3 }],
    });
    engine.submitAction(PlayerId.Player1, { kind: ActionKind.UndoMove, pokemonId: "caster" });
    expect(state.pokemon.get("foe")?.statStages).toEqual(NEUTRAL);
  });
});
