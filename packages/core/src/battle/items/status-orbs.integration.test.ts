import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { FieldTerrain } from "../../enums/field-terrain";
import { HeldItemId } from "../../enums/held-item-id";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
import { StatusType } from "../../enums/status-type";
import { playMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";
import { postFieldTerrain } from "../field-terrain-system";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the orbs and the talents that stop their status", () => {
  /** The statuses the caster ends its turn with. */
  function statusOf(
    caster: Partial<PokemonInstance>,
    ally: Partial<PokemonInstance> = {},
  ): StatusType[] {
    const battle = playMove("splash", {
      at: { x: 2, y: 2 },
      caster: { heldItemId: HeldItemId.ToxicOrb, ...caster },
      ally,
    });
    const { orientation } = battle.caster;
    battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.EndTurn,
      pokemonId: "caster",
      direction: orientation,
    });
    return battle.caster.statusEffects.map(({ type }) => type);
  }

  it("Orbe Toxique gives way to Voile Pastel, an ally's included, and to Vaccin", () => {
    expect(statusOf({})).toEqual([StatusType.BadlyPoisoned]);
    expect(statusOf({ abilityId: "pastel-veil" })).toEqual([]);
    expect(statusOf({ abilityId: "immunity" })).toEqual([]);
    expect(statusOf({}, { abilityId: "pastel-veil" })).toEqual([]);
  });

  it("Orbe Flamme gives way to Ignifu-Voile only", () => {
    const flame = { heldItemId: HeldItemId.FlameOrb };
    expect(statusOf({ ...flame, abilityId: "water-veil" })).toEqual([]);
    expect(statusOf({ ...flame, abilityId: "pastel-veil" })).toEqual([StatusType.Burned]);
  });

  it("an orb never gives a status its holder's type is immune to, Corrosion aside", () => {
    const poison = { typeOverride: [PokemonType.Poison] };
    expect(statusOf(poison)).toEqual([]);
    expect(statusOf({ ...poison, abilityId: "corrosion" })).toEqual([StatusType.BadlyPoisoned]);
    const fire = { typeOverride: [PokemonType.Fire], heldItemId: HeldItemId.FlameOrb };
    expect(statusOf(fire)).toEqual([]);
  });

  it("nor on Champ Brumeux", () => {
    const battle = playMove("splash", {
      at: { x: 2, y: 2 },
      caster: { heldItemId: HeldItemId.ToxicOrb },
    });
    postFieldTerrain(battle.state, battle.caster, FieldTerrain.Misty);
    battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.EndTurn,
      pokemonId: "caster",
      direction: battle.caster.orientation,
    });
    expect(battle.caster.statusEffects).toEqual([]);
  });
});
