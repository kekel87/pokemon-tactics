import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { CASTER_TILE, endActiveTurn, MockPokemon, playMove, setupMove, volatile } from "../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Intimidation against Contestation and Simple", () => {
  it.each([
    ["contrary", 1],
    ["simple", -2],
  ])("moves the Attack of %s by %i, and gives it back when the foe leaves", (abilityId, stages) => {
    const { engine, state } = setupMove("tackle", {
      caster: { abilityId },
      foe: { abilityId: "intimidate" },
    });
    const caster = state.pokemon.get("caster");

    expect(caster?.statStages[StatName.Attack]).toBe(stages);

    const moved = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [{ x: CASTER_TILE.x - 1, y: CASTER_TILE.y }],
    });

    expect(moved.success).toBe(true);
    expect(caster?.statStages[StatName.Attack]).toBe(0);
  });
});

describe("a holder's own stat moves", () => {
  it.each([
    ["contrary", -6],
    ["torrent", 6],
  ])("Cognobidon takes the Attack of %s to %i", (abilityId, stages) => {
    const { caster } = playMove("belly-drum", { caster: { abilityId }, at: CASTER_TILE });

    expect(caster.statStages[StatName.Attack]).toBe(stages);
  });

  it.each([
    ["contrary", -1],
    ["simple", 2],
  ])("Stockage, Frénésie, Vulné-Assurance and Baie Lichii follow %s", (abilityId, stages) => {
    const stored = playMove("stockpile", { caster: { abilityId }, at: CASTER_TILE }).caster;
    const raging = playMove("tackle", {
      foe: { abilityId, ...volatile(StatusType.Raging) },
    }).foe;
    const policy = playMove("low-kick", {
      foe: { abilityId, typeOverride: [PokemonType.Normal], heldItemId: HeldItemId.WeaknessPolicy },
    }).foe;
    const berry = playMove("tackle", {
      foe: { abilityId, currentHp: 100, heldItemId: HeldItemId.LiechiBerry },
    }).foe;

    expect(stored.statStages[StatName.Defense]).toBe(stages);
    expect(raging.statStages[StatName.Attack]).toBe(stages);
    expect(policy.statStages[StatName.SpAttack]).toBe(stages * 2);
    expect(berry.statStages[StatName.Attack]).toBe(stages);
    expect(berry.heldItemId).toBeUndefined();
  });

  it.each([
    ["contrary", 1],
    ["simple", -2],
  ])("Piège de Venin follows %s", (abilityId, stages) => {
    const { foe } = playMove("venom-drench", {
      foe: { abilityId, statusEffects: [{ type: StatusType.Poisoned, remainingTurns: null }] },
    });

    expect(foe.statStages[StatName.Attack]).toBe(stages);
  });

  it.each([
    ["contrary", -1, 1],
    ["simple", 2, -2],
  ])("Malédiction follows %s", (abilityId, attack, speed) => {
    const { caster } = playMove("curse", { caster: { abilityId }, at: CASTER_TILE });

    expect(caster.statStages[StatName.Attack]).toBe(attack);
    expect(caster.statStages[StatName.Speed]).toBe(speed);
  });

  it("Acupression lowers a stat of a Contestation holder", () => {
    const { caster } = playMove("acupressure", {
      caster: { abilityId: "contrary" },
      at: CASTER_TILE,
    });

    expect(caster.statStages[StatName.Attack]).toBe(-2);
  });
});

describe("Speed raised by an ability or an item", () => {
  it.each([
    ["Turbo", { abilityId: "speed-boost" }],
    ["Baie Sailak", { currentHp: 100, heldItemId: HeldItemId.SalacBerry }],
  ])("%s extends the holder's movement", (_label, caster) => {
    const { engine, state } = setupMove("tackle", {
      caster: { baseStats: { ...MockPokemon.base.baseStats, speed: 60 }, ...caster },
    });
    const holder = state.pokemon.get("caster");
    endActiveTurn(engine);

    expect(holder?.statStages[StatName.Speed]).toBe(1);
    // Base 60 walks 4 tiles, 90 walks 5.
    expect(holder?.derivedStats.movement).toBe(5);
  });

  it("Feu Envieux doesn't burn for the Vulné-Assurance it sets off", () => {
    const { foe } = playMove("burning-jealousy", {
      foe: { typeOverride: [PokemonType.Grass], heldItemId: HeldItemId.WeaknessPolicy },
    });

    expect(foe.statStages[StatName.Attack]).toBe(2);
    expect(foe.statusEffects).toEqual([]);
  });

  it("Vulné-Assurance announces both raises", () => {
    const { events } = playMove("low-kick", {
      foe: { typeOverride: [PokemonType.Normal], heldItemId: HeldItemId.WeaknessPolicy },
    });

    expect(
      events.filter((event) => event.type === BattleEventType.StatChanged && event.stages === 2),
    ).toHaveLength(2);
  });
});
