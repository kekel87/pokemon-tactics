import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { buildItemTestEngine, damageTo, MockPokemon } from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";

/** Talents of generations 5 to 9 against the forecast, protection and event rules of the engine. */
function setup(
  moveId: string,
  playerOverrides: Partial<PokemonInstance>,
  foeOverrides: Partial<PokemonInstance>,
  extra: PokemonInstance[] = [],
) {
  const { engine, state } = buildItemTestEngine([
    MockPokemon.fresh(MockPokemon.base, {
      id: "player",
      playerId: PlayerId.Player1,
      position: { x: 2, y: 2 },
      orientation: Direction.East,
      derivedStats: { movement: 4, jump: 1, initiative: 100 },
      typeOverride: [PokemonType.Normal],
      abilityId: "run-away",
      moveIds: [moveId],
      ...playerOverrides,
    }),
    MockPokemon.fresh(MockPokemon.base, {
      id: "foe",
      playerId: PlayerId.Player2,
      position: { x: 3, y: 2 },
      orientation: Direction.West,
      currentHp: 300,
      maxHp: 300,
      derivedStats: { movement: 4, jump: 1, initiative: 10 },
      typeOverride: [PokemonType.Normal],
      abilityId: "run-away",
      ...foeOverrides,
    }),
    ...extra,
  ]);
  const heard: BattleEvent[] = [];
  for (const type of Object.values(BattleEventType)) {
    engine.on(type, (event) => heard.push(event));
  }
  const attack = () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "player",
      moveId,
      targetPosition: { x: 3, y: 2 },
    });
    return events;
  };
  return { engine, state, heard, attack };
}

const mon = (state: { pokemon: Map<string, PokemonInstance> }, id: string): PokemonInstance => {
  const found = state.pokemon.get(id);
  if (!found) {
    throw new Error(`no ${id}`);
  }
  return found;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Fantômasque (disguise) and Tête de Gel (ice-face)", () => {
  it.each([
    ["disguise", 15],
    ["ice-face", 0],
  ])("%s: the forecast announces what the first hit really takes", (abilityId, loss) => {
    const { engine, attack } = setup("tackle", {}, { abilityId, currentHp: 120, maxHp: 120 });
    const forecast = engine.estimateDamage("player", "tackle", "foe");

    expect(forecast?.max).toBe(loss);
    expect(damageTo(attack(), "foe")).toBe(loss);
  });

  it("keeps the Ceinture Force when the disguise takes a fatal hit", () => {
    const { state, attack } = setup(
      "tackle",
      {},
      { abilityId: "disguise", currentHp: 8, maxHp: 8, heldItemId: HeldItemId.FocusSash },
    );
    attack();

    expect(mon(state, "foe").currentHp).toBe(7);
    expect(mon(state, "foe").heldItemId).toBe(HeldItemId.FocusSash);
  });
});

describe("Animacœur (soul-heart)", () => {
  it("tells its boost to the listeners, right after the K.O.", () => {
    const { state, heard, attack } = setup(
      "tackle",
      { abilityId: "soul-heart" },
      { currentHp: 1 },
      [
        MockPokemon.fresh(MockPokemon.base, {
          id: "partner",
          playerId: PlayerId.Player2,
          position: { x: 0, y: 0 },
        }),
      ],
    );
    attack();

    const ko = heard.findIndex((event) => event.type === BattleEventType.PokemonKo);
    const boost = heard.findIndex((event) => event.type === BattleEventType.StatChanged);
    expect(mon(state, "player").statStages.spAttack).toBe(1);
    expect(boost).toBeGreaterThan(ko);
  });
});

describe("Bajoues (cheek-pouch)", () => {
  const berry = { heldItemId: HeldItemId.OranBerry, currentHp: 40, maxHp: 300 };

  it("tells its heal to the listeners", () => {
    const { heard, attack } = setup("tackle", {}, { ...berry, abilityId: "cheek-pouch" });
    attack();
    const eaten = heard.some((event) => event.type === BattleEventType.HeldItemConsumed);
    const pouch = heard.some(
      (event) =>
        event.type === BattleEventType.AbilityActivated && event.abilityId === "cheek-pouch",
    );

    expect(pouch).toBe(eaten);
    expect(eaten).toBe(true);
  });

  it("heals nothing under Anti-Soin", () => {
    const { heard, attack } = setup(
      "tackle",
      {},
      {
        ...berry,
        abilityId: "cheek-pouch",
        volatileStatuses: [{ type: StatusType.HealBlocked, remainingTurns: 3 }],
      },
    );
    attack();

    expect(
      heard.some(
        (event) =>
          event.type === BattleEventType.AbilityActivated && event.abilityId === "cheek-pouch",
      ),
    ).toBe(false);
  });
});

describe("Poisseux (gooey)", () => {
  it("lowers the Speed of whoever touches, but not through Corps Sain", () => {
    const plain = setup("tackle", {}, { abilityId: "gooey" });
    plain.attack();
    const shielded = setup("tackle", { abilityId: "clear-body" }, { abilityId: "gooey" });
    shielded.attack();

    expect(mon(plain.state, "player").statStages.speed).toBe(-1);
    expect(mon(shielded.state, "player").statStages.speed).toBe(0);
  });
});

describe("dry runs", () => {
  it("Armure Miroir sends nothing back while the drop is only being considered", () => {
    const { engine, state } = setup("growl", {}, { abilityId: "mirror-armor" });
    const move = engine.getEffectiveMove("player", "growl");
    if (!move) {
      throw new Error("no growl");
    }
    const [player, foe] = [mon(state, "player"), mon(state, "foe")];
    engine.canLowerStat(player, foe, move, StatName.Attack, -1, true);

    expect(mon(state, "player").statStages.attack).toBe(0);
  });

  it.each(["cotton-down", "sand-spit", "seed-sower", "toxic-debris"])(
    "%s leaves the board alone while a hit is only being considered",
    (abilityId) => {
      const { engine, state } = setup("tackle", {}, { abilityId });
      const before = JSON.stringify([state, [...state.pokemon]]);
      const move = engine.getEffectiveMove("player", "tackle");
      if (!move) {
        throw new Error("no tackle");
      }
      engine.provokes(mon(state, "player"), mon(state, "foe"), move);

      expect(JSON.stringify([state, [...state.pokemon]])).toBe(before);
    },
  );

  it("sees that Corrosion poisons a Steel type", () => {
    const steel = { typeOverride: [PokemonType.Steel] };
    const poisons = (abilityId: string) => {
      const { engine, state } = setup("toxic", { abilityId }, steel);
      const move = engine.getEffectiveMove("player", "toxic");
      if (!move) {
        throw new Error("no toxic");
      }
      return engine.canReceiveStatus(
        mon(state, "player"),
        mon(state, "foe"),
        move,
        StatusType.BadlyPoisoned,
        true,
      );
    };

    expect(poisons("corrosion")).toBe(true);
    expect(poisons("run-away")).toBe(false);
  });
});
