import { afterEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../enums/battle-event-type";
import { HeldItemId } from "../enums/held-item-id";
import { playMove, setupMove } from "../testing";

describe("drain before retaliation", () => {
  afterEach(() => vi.restoreAllMocks());

  it("saves a user that Casque Brut would have knocked out", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { caster, foe } = playMove("drain-punch", {
      caster: { currentHp: 60 },
      foe: { heldItemId: HeldItemId.RockyHelmet, abilityId: undefined },
    });
    const dealt = foe.maxHp - foe.currentHp;

    expect(caster.currentHp).toBe(
      Math.max(0, 60 + Math.floor(dealt / 2) - Math.floor(caster.maxHp / 6)),
    );
  });

  it("gives back half of the HP really lost, not of the overkill", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { caster } = playMove("drain-punch", {
      caster: { currentHp: 100 },
      foe: { currentHp: 4 },
    });
    expect(caster.currentHp).toBe(102);
  });

  it("knocks a user out only once when Suintement finishes it before Casque Brut", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { events, caster } = playMove("drain-punch", {
      caster: { currentHp: 1 },
      foe: { heldItemId: HeldItemId.RockyHelmet, abilityId: "liquid-ooze" },
    });

    expect(caster.currentHp).toBe(0);
    expect(
      events.filter(
        (event) => event.type === BattleEventType.PokemonKo && event.pokemonId === "caster",
      ),
    ).toHaveLength(1);
  });
});

describe("Normalise on moves whose power varies", () => {
  it("raises Nœud Herbe like any other move", () => {
    const power = (abilityId?: string) =>
      setupMove("grass-knot", { caster: { abilityId } }).engine.previewMove(
        "caster",
        "grass-knot",
        "foe",
      )?.damage?.resolvedPower ?? 0;

    expect(power("normalize")).toBe(Math.floor(power() * 1.2));
  });
});
