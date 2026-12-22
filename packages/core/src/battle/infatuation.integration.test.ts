import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { AuraKind } from "../enums/aura-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonGender } from "../enums/pokemon-gender";
import { StatusType } from "../enums/status-type";
import { endActiveTurn, eventTypes, playMove, setupMove, volatile } from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import { postAura } from "./aura-system";

afterEach(() => {
  vi.restoreAllMocks();
});

const male = { gender: PokemonGender.Male };
const female = { gender: PokemonGender.Female };

/** Faints at the end of its own turn, once its move is played. */
const dyingOfSeed: Partial<PokemonInstance> = {
  currentHp: 1,
  volatileStatuses: [{ type: StatusType.Seeded, remainingTurns: -1, sourceId: "ally" }],
};

const infatuationOf = (pokemon: PokemonInstance) =>
  pokemon.volatileStatuses.find((status) => status.type === StatusType.Infatuated);

const attract = (
  foe: Partial<PokemonInstance> = {},
  caster: Partial<PokemonInstance> = {},
  ally?: Partial<PokemonInstance>,
) => playMove("attract", { caster: { ...male, ...caster }, foe: { ...female, ...foe }, ally });

describe("who Attraction can infatuate", () => {
  it.each([
    ["the user", PokemonGender.Genderless, PokemonGender.Female],
    ["the target", PokemonGender.Male, PokemonGender.Genderless],
  ])("fails when %s has no gender", (_who, casterGender, foeGender) => {
    const { foe, events } = attract({ gender: foeGender }, { gender: casterGender });

    expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
    expect(infatuationOf(foe)).toBeUndefined();
  });

  it("fails on a target already infatuated", () => {
    const { events } = attract(volatile(StatusType.Infatuated));

    expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
  });

  it("fails on an empty tile", () => {
    const { events } = playMove("attract", { caster: male, at: { x: 2, y: 1 } });

    expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
  });

  it("has no effect on a target with Benêt", () => {
    const { foe, events } = attract({ abilityId: "oblivious" });

    expect(eventTypes(events)).toContain(BattleEventType.StatusImmune);
    expect(infatuationOf(foe)).toBeUndefined();
  });

  it("goes through a Clone", () => {
    const { foe } = attract({ substituteHp: 100 });

    expect(infatuationOf(foe)).toBeDefined();
  });

  it("is not stopped by Rune Protect", () => {
    const battle = setupMove("attract", { caster: male, foe: female });
    const foe = battle.state.pokemon.get("foe");
    if (!foe) {
      throw new Error("no foe");
    }
    postAura(battle.state, foe, AuraKind.Safeguard);

    battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "attract",
      targetPosition: foe.position,
    });

    expect(infatuationOf(foe)).toBeDefined();
  });
});

describe("Nœud Destin against Attraction", () => {
  const knot = { heldItemId: HeldItemId.DestinyKnot };

  it("infatuates the user back and keeps the item", () => {
    const { caster, foe } = attract(knot);

    expect(infatuationOf(caster)?.sourceId).toBe("foe");
    expect(infatuationOf(foe)?.sourceId).toBe("caster");
    expect(foe.heldItemId).toBe(HeldItemId.DestinyKnot);
  });

  it("cannot infatuate a user with Benêt", () => {
    const { caster, foe } = attract(knot, { abilityId: "oblivious" });

    expect(infatuationOf(caster)).toBeUndefined();
    expect(infatuationOf(foe)).toBeDefined();
  });

  it("lets the user cure itself with its Herbe Mentale", () => {
    const { caster } = attract(knot, { heldItemId: HeldItemId.MentalHerb });

    expect(infatuationOf(caster)).toBeUndefined();
    expect(caster.heldItemId).toBeUndefined();
  });
});

describe("an infatuated Pokémon starting its turn", () => {
  function targetTurn(roll: number) {
    vi.spyOn(Math, "random").mockReturnValue(roll);
    const battle = attract();
    const events: BattleEvent[] = [];
    for (const type of [
      BattleEventType.InfatuationTriggered,
      BattleEventType.InfatuationResisted,
    ]) {
      battle.engine.on(type, (event) => events.push(event));
    }
    endActiveTurn(battle.engine);
    return { ...battle, events };
  }

  it("loses its action half of the time", () => {
    const { events, state } = targetTurn(0.49);

    expect(events).toContainEqual({
      type: BattleEventType.InfatuationTriggered,
      pokemonId: "foe",
      sourceId: "caster",
    });
    expect(state.activePokemonId).not.toBe("foe");
  });

  it("is free of it once its source has fainted", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const battle = attract({}, dyingOfSeed, {});
    endActiveTurn(battle.engine);
    endActiveTurn(battle.engine);

    expect(battle.caster.currentHp).toBe(0);
    expect(infatuationOf(battle.foe)).toBeUndefined();
    expect(battle.state.activePokemonId).toBe("foe");
  });

  it("acts normally the other half", () => {
    const { events, state } = targetTurn(0.5);

    expect(events).toEqual([
      { type: BattleEventType.InfatuationResisted, pokemonId: "foe", sourceId: "caster" },
    ]);
    expect(state.activePokemonId).toBe("foe");
  });
});
