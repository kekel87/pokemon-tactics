import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { PlayerId } from "../enums/player-id";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { CASTER_TILE, playMove, setupMove } from "../testing";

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
