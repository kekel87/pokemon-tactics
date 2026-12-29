import { loadData } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { buildMoveTestEngine, MockMove, MockPokemon, playMove } from "../testing";
import { allyMoveBoostMultiplier } from "./ally-move-boost";
import { batteryMultiplier } from "./battery-system";
import { currentSpeed } from "./current-speed";
import { friendGuardMultiplier } from "./friend-guard-system";

const mon = (id: string, x: number, y: number, abilityId?: string) =>
  MockPokemon.fresh(MockPokemon.base, {
    id,
    playerId: PlayerId.Player1,
    position: { x, y },
    ...(abilityId === undefined ? {} : { abilityId }),
  });

describe("the aura of each ally counts", () => {
  const around = (abilityId: string, own?: string) => {
    const user = mon("user", 1, 1, own);
    const allies = [mon("left", 0, 1, abilityId), mon("right", 2, 1, abilityId)];
    return { user, state: buildMoveTestEngine([user, ...allies]).state };
  };
  const steel = MockMove.fresh(MockMove.physical, { type: PokemonType.Steel });

  it("Cercle d'Énergie, twice", () => {
    const { user, state } = around("power-spot");
    expect(allyMoveBoostMultiplier(state, user, MockMove.physical)).toBeCloseTo(1.3 ** 2);
  });

  it("Boost Acier, its own and two allies'", () => {
    const { user, state } = around("steely-spirit", "steely-spirit");
    expect(allyMoveBoostMultiplier(state, user, steel)).toBeCloseTo(1.5 ** 3);
    expect(allyMoveBoostMultiplier(state, user, MockMove.physical)).toBe(1);
  });

  it("Batterie, twice", () => {
    const { user, state } = around("battery");
    expect(batteryMultiplier(state, user, MockMove.special)).toBeCloseTo(1.3 ** 2);
  });

  it("Garde-Ami, twice", () => {
    const { user, state } = around("friend-guard");
    const foe = { ...mon("foe", 1, 2), playerId: PlayerId.Player2 };
    expect(friendGuardMultiplier(state, foe, user, MockMove.physical)).toBeCloseTo(0.75 ** 2);
  });
});

describe("Maladresse (klutz)", () => {
  const speedWith = (heldItemId: HeldItemId | undefined, abilityId?: string) => {
    const holder = { ...mon("holder", 1, 1, abilityId), heldItemId };
    const { state } = buildMoveTestEngine([holder]);
    const { itemRegistry } = loadData();
    return currentSpeed({ state, itemRegistry }, holder);
  };

  it.each([HeldItemId.MachoBrace, HeldItemId.PowerLens, HeldItemId.IronBall])(
    "does not lighten %s",
    (item) => {
      expect(speedWith(item, "klutz")).toBe(speedWith(item));
      expect(speedWith(item, "klutz")).toBeLessThan(speedWith(undefined));
    },
  );

  it("still undoes Mouchoir Choix", () => {
    expect(speedWith(HeldItemId.ChoiceScarf, "klutz")).toBe(speedWith(undefined));
  });
});

describe("Roche Royale (kings-rock)", () => {
  beforeEach(() => {
    // Under 19 % (two hits) and over 10 % (one).
    vi.spyOn(Math, "random").mockReturnValue(0.15);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const flinchesOn = (moveId: string, foe = {}) =>
    playMove(moveId, {
      caster: { heldItemId: HeldItemId.KingsRock },
      foe: { currentHp: 4000, maxHp: 4000, ...foe },
    }).foe.volatileStatuses.some(({ type }) => type === StatusType.Flinch);

  it("has a chance on each hit", () => {
    expect([flinchesOn("tackle"), flinchesOn("double-kick")]).toEqual([false, true]);
  });

  it("does not count the hit a Clone took", () => {
    expect(flinchesOn("double-kick", { substituteHp: 1 })).toBe(false);
  });
});
