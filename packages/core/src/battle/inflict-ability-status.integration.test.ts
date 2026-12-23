import { loadData } from "@pokemon-tactic/data";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { AuraKind } from "../enums/aura-kind";
import { ChargeReaction } from "../enums/charge-reaction";
import { FieldTerrain } from "../enums/field-terrain";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonGender } from "../enums/pokemon-gender";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { FOE_TILE, playMove, setupMove } from "../testing";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { postAura } from "./aura-system";
import { postFieldTerrain } from "./field-terrain-system";
import { inflictAbilityStatus } from "./inflict-ability-status";

type Mon = Partial<PokemonInstance>;
type Prepare = (state: BattleState, sufferer: PokemonInstance) => unknown;

const normal = { typeOverride: [PokemonType.Normal] };
const nothing: Prepare = () => undefined;
const safeguarded: Prepare = (state, sufferer) => postAura(state, sufferer, AuraKind.Safeguard);
const onTerrain =
  (terrain: FieldTerrain): Prepare =>
  (state, sufferer) =>
    postFieldTerrain(state, sufferer, terrain);

/** One contact blow of the caster, the board prepared around `sufferer`, every draw at `roll`. */
function strike(caster: Mon, foe: Mon, sufferer: "caster" | "foe", prepare: Prepare, roll = 0) {
  vi.spyOn(Math, "random").mockReturnValue(roll);
  const { engine, state } = setupMove("tackle", {
    caster: { ...normal, ...caster },
    foe: { ...normal, ...foe },
  });
  const mon = state.pokemon.get(sufferer);
  if (!mon) {
    throw new Error("no mon");
  }
  prepare(state, mon);
  engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId: "tackle",
    targetPosition: FOE_TILE,
  });
  return [...mon.statusEffects, ...mon.volatileStatuses].map((status) => status.type);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("a talent that answers contact with a status", () => {
  const beak = {
    chargingMove: { moveId: "beak-blast", reaction: ChargeReaction.Beak },
  };

  it.each<[string, Mon, StatusType]>([
    ["Statik", { abilityId: "static" }, StatusType.Paralyzed],
    ["Corps Ardent", { abilityId: "flame-body" }, StatusType.Burned],
    ["Point Poison", { abilityId: "poison-point" }, StatusType.Poisoned],
    ["Pose Spore", { abilityId: "effect-spore" }, StatusType.Asleep],
    ["Corps Maudit", { abilityId: "cursed-body" }, StatusType.Confused],
    ["Bec-Canon", beak, StatusType.Burned],
  ])("%s reaches a plain attacker, and nobody Rune Protect covers", (_label, foe, status) => {
    expect(strike({}, foe, "caster", nothing)).toContain(status);
    expect(strike({}, foe, "caster", safeguarded)).not.toContain(status);
    expect(strike({}, foe, "caster", onTerrain(FieldTerrain.Misty))).not.toContain(status);
  });

  it.each<[string, Mon, Mon]>([
    ["Statik, Échauffement", { abilityId: "static" }, { abilityId: "limber" }],
    ["Statik, Electric type", { abilityId: "static" }, { typeOverride: [PokemonType.Electric] }],
    ["Statik, Sel Purificateur", { abilityId: "static" }, { abilityId: "purifying-salt" }],
    ["Corps Ardent, Ignifu-Voile", { abilityId: "flame-body" }, { abilityId: "water-veil" }],
    ["Corps Ardent, Fire type", { abilityId: "flame-body" }, { typeOverride: [PokemonType.Fire] }],
    ["Point Poison, Vaccin", { abilityId: "poison-point" }, { abilityId: "immunity" }],
    [
      "Point Poison, Steel type",
      { abilityId: "poison-point" },
      { typeOverride: [PokemonType.Steel] },
    ],
    ["Pose Spore, Insomnia", { abilityId: "effect-spore" }, { abilityId: "insomnia" }],
    ["Pose Spore, Gluco-Voile", { abilityId: "effect-spore" }, { abilityId: "sweet-veil" }],
    ["Pose Spore, Envelocape", { abilityId: "effect-spore" }, { abilityId: "overcoat" }],
    [
      "Pose Spore, Grass type",
      { abilityId: "effect-spore" },
      { typeOverride: [PokemonType.Grass] },
    ],
    [
      "Pose Spore, Lunettes Filtre",
      { abilityId: "effect-spore" },
      { heldItemId: HeldItemId.SafetyGoggles },
    ],
    ["Corps Maudit, Tempo Perso", { abilityId: "cursed-body" }, { abilityId: "own-tempo" }],
    ["Bec-Canon, Ignifu-Voile", beak, { abilityId: "water-veil" }],
    ["Bec-Canon, Longue Portée", beak, { abilityId: "long-reach" }],
    ["Bec-Canon, Pare-Effet", beak, { heldItemId: HeldItemId.ProtectivePads }],
    [
      "Joli Sourire, Benêt",
      { abilityId: "cute-charm", gender: PokemonGender.Female },
      { abilityId: "oblivious", gender: PokemonGender.Male },
    ],
    [
      "Joli Sourire, Aroma-Voile",
      { abilityId: "cute-charm", gender: PokemonGender.Female },
      { abilityId: "aroma-veil", gender: PokemonGender.Male },
    ],
  ])("%s: nothing", (_label, foe, caster) => {
    expect(strike(caster, foe, "caster", nothing)).toEqual([]);
  });

  it("the sleep of Pose Spore wears off", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { caster } = playMove("tackle", { foe: { abilityId: "effect-spore" } });

    expect(caster.statusEffects[0]?.type).toBe(StatusType.Asleep);
    expect(caster.statusEffects[0]?.remainingTurns).toBeGreaterThan(0);
  });

  it("Synchro sends nothing to a mon its own talent protects", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const protectedCaster = playMove("will-o-wisp", {
      caster: { abilityId: "water-veil" },
      foe: { abilityId: "synchronize" },
    }).caster;
    const plainCaster = playMove("will-o-wisp", { foe: { abilityId: "synchronize" } }).caster;

    expect(protectedCaster.statusEffects).toEqual([]);
    expect(plainCaster.statusEffects[0]?.type).toBe(StatusType.Burned);
  });

  it("Synchro sends back the paralysis of Statik", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { foe } = playMove("tackle", {
      caster: { abilityId: "synchronize" },
      foe: { abilityId: "static" },
    });

    expect(foe.statusEffects[0]?.type).toBe(StatusType.Paralyzed);
  });
});

describe("Chaîne Toxique and Toxitouche", () => {
  describe.each([
    ["toxic-chain", StatusType.BadlyPoisoned],
    ["poison-touch", StatusType.Poisoned],
  ])("%s", (abilityId, poison) => {
    const poisoned = (foe: Mon, prepare: Prepare = nothing) =>
      strike({ abilityId }, foe, "foe", prepare).includes(poison);

    it("poisons a plain target", () => {
      expect(poisoned({})).toBe(true);
    });

    it.each<[string, Mon]>([
      ["Écran Poudre", { abilityId: "shield-dust" }],
      ["Cape Obscure", { heldItemId: HeldItemId.CovertCloak }],
      ["Vaccin", { abilityId: "immunity" }],
      ["Sel Purificateur", { abilityId: "purifying-salt" }],
      ["Steel type", { typeOverride: [PokemonType.Steel] }],
    ])("does nothing to %s", (_label, foe) => {
      expect(poisoned(foe)).toBe(false);
    });

    it("is stopped by Rune Protect and Champ Brumeux", () => {
      expect(poisoned({}, safeguarded)).toBe(false);
      expect(poisoned({}, onTerrain(FieldTerrain.Misty))).toBe(false);
    });
  });
});

describe("inflictAbilityStatus", () => {
  it("leaves alone a mon already carrying a major status, or fainted", () => {
    const { state } = setupMove("tackle", {
      caster: { statusEffects: [{ type: StatusType.Burned, remainingTurns: null }] },
    });
    const caster = state.pokemon.get("caster");
    const foe = state.pokemon.get("foe");
    if (!caster || !foe) {
      throw new Error("missing mon");
    }
    const { abilityRegistry } = loadData();
    const inflict = (target: PokemonInstance, source: PokemonInstance) =>
      inflictAbilityStatus({
        state,
        source,
        target,
        sourceTypes: [PokemonType.Normal],
        targetTypes: [PokemonType.Normal],
        status: StatusType.Paralyzed,
        random: () => 0,
        abilityRegistry,
      });

    expect(inflict(caster, foe)).toEqual([]);
    expect(inflict(foe, caster)).toHaveLength(1);
    foe.statusEffects = [];
    foe.currentHp = 0;
    expect(inflict(foe, caster)).toEqual([]);
  });
});
