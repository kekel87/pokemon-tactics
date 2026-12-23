import { loadData } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { AuraKind } from "../enums/aura-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { FieldTerrain } from "../enums/field-terrain";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { eventTypes, FOE_TILE, setupMove, volatile } from "../testing";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { postAura } from "./aura-system";
import { postFieldTerrain } from "./field-terrain-system";

const MOVES = new Map(loadData().moves.map((move) => [move.id, move]));
const moveOf = (moveId: string) => {
  const move = MOVES.get(moveId);
  if (!move) {
    throw new Error(`no ${moveId}`);
  }
  return move;
};

type Foe = Partial<PokemonInstance>;
type Setup = (state: BattleState) => unknown;

const nothing: Setup = () => undefined;
const paralyzed: Foe = { statusEffects: [{ type: StatusType.Paralyzed, remainingTurns: null }] };
const foeOf = (state: BattleState): PokemonInstance => {
  const foe = state.pokemon.get("foe");
  if (!foe) {
    throw new Error("no foe");
  }
  return foe;
};
const onTerrain =
  (terrain: FieldTerrain): Setup =>
  (state) =>
    postFieldTerrain(state, foeOf(state), terrain);
const underSafeguard: Setup = (state) => postAura(state, foeOf(state), AuraKind.Safeguard);
const ofType = (type: PokemonType): Foe => ({ typeOverride: [type] });

// Le moteur pose vraiment le statut, l'IA l'annonce : les deux doivent toujours dire la même chose.
describe("canReceiveStatus agrees with the real move", () => {
  beforeEach(() => {
    vi.spyOn(Math, "random").mockReturnValue(0);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each<[string, string, StatusType, Foe, Setup, boolean]>([
    ["Feu Follet, plain target", "will-o-wisp", StatusType.Burned, {}, nothing, true],
    [
      "Feu Follet, Fire type",
      "will-o-wisp",
      StatusType.Burned,
      ofType(PokemonType.Fire),
      nothing,
      false,
    ],
    ["Feu Follet, already paralyzed", "will-o-wisp", StatusType.Burned, paralyzed, nothing, false],
    [
      "Feu Follet, Ignifu-Voile",
      "will-o-wisp",
      StatusType.Burned,
      { abilityId: "water-veil" },
      nothing,
      false,
    ],
    [
      "Toxik, Steel type",
      "toxic",
      StatusType.BadlyPoisoned,
      ofType(PokemonType.Steel),
      nothing,
      false,
    ],
    [
      "Vampigraine, Grass type",
      "leech-seed",
      StatusType.Seeded,
      ofType(PokemonType.Grass),
      nothing,
      false,
    ],
    ["Onde Folie, plain target", "confuse-ray", StatusType.Confused, {}, nothing, true],
    [
      "Onde Folie, already confused",
      "confuse-ray",
      StatusType.Confused,
      volatile(StatusType.Confused, 3),
      nothing,
      false,
    ],
    ["Onde Folie, already paralyzed", "confuse-ray", StatusType.Confused, paralyzed, nothing, true],
    ["Hypnose, Insomnia", "hypnosis", StatusType.Asleep, { abilityId: "insomnia" }, nothing, false],
    [
      "Hypnose on Champ Électrifié",
      "hypnosis",
      StatusType.Asleep,
      {},
      onTerrain(FieldTerrain.Electric),
      false,
    ],
    [
      "Hypnose on Champ Herbu",
      "hypnosis",
      StatusType.Asleep,
      {},
      onTerrain(FieldTerrain.Grassy),
      true,
    ],
    [
      "Onde Folie on Champ Brumeux",
      "confuse-ray",
      StatusType.Confused,
      {},
      onTerrain(FieldTerrain.Misty),
      false,
    ],
    ["Feu Follet under Rune Protect", "will-o-wisp", StatusType.Burned, {}, underSafeguard, false],
    ["Spore, plain target", "spore", StatusType.Asleep, {}, nothing, true],
    ["Spore, Grass type", "spore", StatusType.Asleep, ofType(PokemonType.Grass), nothing, false],
    [
      "Spore, Lunettes Filtre",
      "spore",
      StatusType.Asleep,
      { heldItemId: HeldItemId.SafetyGoggles },
      nothing,
      false,
    ],
    ["Feu Follet, Clone", "will-o-wisp", StatusType.Burned, { substituteHp: 50 }, nothing, false],
    [
      "Regard Noir, Carapace Mue",
      "mean-look",
      StatusType.Trapped,
      { heldItemId: HeldItemId.ShedShell },
      nothing,
      false,
    ],
  ])("%s", (_label, moveId, status, foe, prepare, expected) => {
    // Given a target in some situation
    const { engine, state } = setupMove(moveId, { foe });
    prepare(state);
    const caster = state.pokemon.get("caster");
    const target = state.pokemon.get("foe");
    if (!caster || !target) {
      throw new Error("missing Pokémon");
    }

    // When the engine is asked, then the move is really played
    const announced = engine.canReceiveStatus(caster, target, moveOf(moveId), status, true);
    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId,
      targetPosition: FOE_TILE,
    });

    // Then both say the same
    expect(eventTypes(events).includes(BattleEventType.StatusApplied)).toBe(expected);
    expect(announced).toBe(expected);
  });
});

describe("canLowerStat agrees with the real move", () => {
  it.each<[string, Foe, Setup, boolean]>([
    ["plain target", {}, nothing, true],
    ["Corps Sain", { abilityId: "clear-body" }, nothing, false],
    ["Contestation", { abilityId: "contrary" }, nothing, false],
    ["Clone", { substituteHp: 50 }, nothing, false],
    ["Brume", {}, (state) => postAura(state, foeOf(state), AuraKind.Mist), false],
  ])("%s", (_label, foe, prepare, expected) => {
    // Given a target in some situation
    const { engine, state } = setupMove("leer", { foe });
    prepare(state);
    const caster = state.pokemon.get("caster");
    if (!caster) {
      throw new Error("no caster");
    }

    // When the engine is asked, then Groz'Yeux is really played
    const announced = engine.canLowerStat(
      caster,
      foeOf(state),
      moveOf("leer"),
      StatName.Defense,
      -1,
      true,
    );
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "leer",
      targetPosition: FOE_TILE,
    });

    // Then both say the same
    expect(foeOf(state).statStages.defense < 0).toBe(expected);
    expect(announced).toBe(expected);
  });

  it("is false for Spore Coton on a Grass type", () => {
    const { engine, state } = setupMove("cotton-spore", { foe: ofType(PokemonType.Grass) });
    const caster = state.pokemon.get("caster");
    if (!caster) {
      throw new Error("no caster");
    }
    const ask = (readsTypes: boolean) =>
      engine.canLowerStat(
        caster,
        foeOf(state),
        moveOf("cotton-spore"),
        StatName.Speed,
        -2,
        readsTypes,
      );

    expect(ask(true)).toBe(false);
    expect(ask(false)).toBe(true);
  });
});
