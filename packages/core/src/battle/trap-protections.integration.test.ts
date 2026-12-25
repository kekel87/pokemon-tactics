import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { AuraKind } from "../enums/aura-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { FieldTerrain } from "../enums/field-terrain";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { CASTER_TILE, FOE_TILE, playMove, setupMove } from "../testing/play-move";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { postAura } from "./aura-system";
import { postEntryHazard } from "./entry-hazard-system";
import { postFieldTerrain } from "./field-terrain-system";

const TRAP_TILE = { x: 1, y: 2 };

/** The caster once it has walked onto a trap. */
function walkOnto(
  kind: EntryHazardKind,
  caster: Partial<PokemonInstance> = {},
  prepare: (state: BattleState, caster: PokemonInstance) => void = () => undefined,
): PokemonInstance {
  const { engine, state } = setupMove("tackle", { caster });
  const walker = state.pokemon.get("caster");
  if (!walker) {
    throw new Error("no caster");
  }
  postEntryHazard(state, kind, TRAP_TILE);
  prepare(state, walker);
  const { success } = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.Move,
    pokemonId: "caster",
    path: [TRAP_TILE],
  });
  expect(success).toBe(true);
  return walker;
}

describe("Toile Gluante", () => {
  const speedStage = (caster: Partial<PokemonInstance>) =>
    walkOnto(EntryHazardKind.StickyWeb, caster).statStages[StatName.Speed];

  it.each([
    ["a mere mon", {}, -1],
    ["Corps Sain", { abilityId: "clear-body" }, 0],
    ["Talisman Sain", { heldItemId: HeldItemId.ClearAmulet }, 0],
    ["Contestation", { abilityId: "contrary" }, 1],
    ["Simple", { abilityId: "simple" }, -2],
    ["Armure Miroir, with nobody to answer", { abilityId: "mirror-armor" }, -1],
  ])("on %s", (_, caster, expected) => {
    expect(speedStage(caster)).toBe(expected);
  });
});

describe("Pics Toxik", () => {
  const isPoisoned = (prepare?: (state: BattleState, caster: PokemonInstance) => void) =>
    walkOnto(EntryHazardKind.ToxicSpikes, {}, prepare).statusEffects.some(
      ({ type }) => type === StatusType.Poisoned,
    );

  it("poison who walks on them", () => {
    expect(isPoisoned()).toBe(true);
  });

  it("spare a mon under Rune Protect", () => {
    expect(isPoisoned((state, caster) => void postAura(state, caster, AuraKind.Safeguard))).toBe(
      false,
    );
  });

  it("spare a mon on Champ Brumeux", () => {
    expect(
      isPoisoned((state, caster) => void postFieldTerrain(state, caster, FieldTerrain.Misty)),
    ).toBe(false);
  });
});

describe("a mon brought down onto Picots", () => {
  it("faints once", () => {
    const { engine, state } = setupMove("gravity", {
      foe: { abilityId: "levitate", currentHp: 1 },
      ally: { abilityId: "soul-heart" },
    });
    postEntryHazard(state, EntryHazardKind.Spikes, FOE_TILE);
    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "gravity",
      targetPosition: CASTER_TILE,
    });
    expect(events.filter(({ type }) => type === BattleEventType.PokemonEliminated)).toHaveLength(1);
    expect(state.pokemon.get("ally")?.statStages[StatName.SpAttack]).toBe(1);
  });
});

describe("Piège de Venin", () => {
  const drenched = (foe: Partial<PokemonInstance>) =>
    playMove("venom-drench", {
      foe: { statusEffects: [{ type: StatusType.Poisoned, remainingTurns: null }], ...foe },
    }).foe.statStages;

  it("is held by Corps Sain", () => {
    expect(drenched({ abilityId: "clear-body" })[StatName.Attack]).toBe(0);
  });

  it("wakes Acharné at each of the three drops", () => {
    expect(drenched({ abilityId: "defiant" })[StatName.Attack]).toBe(5);
  });

  it("is given back by Herbe Blanche", () => {
    const stages = drenched({ heldItemId: HeldItemId.WhiteHerb });
    expect([stages[StatName.Attack], stages[StatName.Speed]]).toEqual([0, 0]);
  });
});
