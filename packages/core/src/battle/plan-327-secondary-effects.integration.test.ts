import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeldItemId } from "../enums/held-item-id";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { Weather } from "../enums/weather";
import { CASTER_TILE, playMove } from "../testing";

function statusesOf(pokemon: {
  volatileStatuses: { type: StatusType }[];
  statusEffects: { type: StatusType }[];
}): StatusType[] {
  return [...pokemon.volatileStatuses, ...pokemon.statusEffects].map(({ type }) => type);
}

const roll = (value: number) => vi.spyOn(Math, "random").mockReturnValue(value);

describe("effets ajoutés des capacités de la première heure (plan 327, lot A)", () => {
  beforeEach(() => {
    roll(0);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ["air-slash", StatusType.Flinch],
    ["waterfall", StatusType.Flinch],
    ["bite", StatusType.Flinch],
    ["hyper-fang", StatusType.Flinch],
    ["headbutt", StatusType.Flinch],
    ["psybeam", StatusType.Confused],
    ["confusion", StatusType.Confused],
    ["volt-tackle", StatusType.Paralyzed],
  ])("%s donne son statut quand le tirage est bon, pas sinon", (moveId, status) => {
    expect(statusesOf(playMove(moveId).foe)).toContain(status);
    roll(0.4);
    expect(statusesOf(playMove(moveId).foe)).not.toContain(status);
  });

  it.each([
    ["energy-ball", StatName.SpDefense],
    ["acid", StatName.SpDefense],
    ["bubble-beam", StatName.Speed],
    ["iron-tail", StatName.Defense],
    ["rock-smash", StatName.Defense],
    ["aurora-beam", StatName.Attack],
  ])("%s baisse la statistique au tirage seulement", (moveId, stat) => {
    expect(playMove(moveId).foe.statStages[stat]).toBe(-1);
    roll(0.6);
    expect(playMove(moveId).foe.statStages[stat]).toBe(0);
  });

  it("Écran Poudre protège de l'apeurement de Morsure", () => {
    const { foe } = playMove("bite", { foe: { abilityId: "shield-dust" } });
    expect(foe.currentHp).toBeLessThan(foe.maxHp);
    expect(statusesOf(foe)).not.toContain(StatusType.Flinch);
  });

  it("Électacle blesse son lanceur du tiers des dégâts, sauf avec Tête de Roc", () => {
    const { caster, foe } = playMove("volt-tackle");
    const dealt = foe.maxHp - foe.currentHp;
    expect(caster.maxHp - caster.currentHp).toBe(Math.round(dealt / 3));
    const safe = playMove("volt-tackle", { caster: { abilityId: "rock-head" } });
    expect(safe.caster.currentHp).toBe(safe.caster.maxHp);
  });

  it("Tour Rapide monte la Vitesse du lanceur s'il touche quelqu'un", () => {
    expect(playMove("rapid-spin").caster.statStages[StatName.Speed]).toBe(1);
    const missed = playMove("rapid-spin", { foe: { position: { x: 5, y: 5 } } });
    expect(missed.caster.statStages[StatName.Speed]).toBe(0);
    const ghost = playMove("rapid-spin", { foe: { definitionId: "gastly" } });
    expect(ghost.caster.statStages[StatName.Speed]).toBe(0);
  });

  it.each([
    ["sans météo", {}, 1],
    ["au soleil", { weather: Weather.Sun }, 2],
    ["sous la pluie", { weather: Weather.Rain }, 1],
    [
      "au soleil, avec le Parapluie Solide",
      { weather: Weather.Sun, caster: { heldItemId: HeldItemId.UtilityUmbrella } },
      1,
    ],
  ])("Croissance %s", (_, options, stages) => {
    const { caster } = playMove("growth", { ...options, at: CASTER_TILE });
    expect(caster.statStages[StatName.Attack]).toBe(stages);
    expect(caster.statStages[StatName.SpAttack]).toBe(stages);
  });
});
