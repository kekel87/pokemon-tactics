import { describe, expect, it } from "vitest";
import { BattleEventType } from "../enums/battle-event-type";
import { PlayerId } from "../enums/player-id";
import { MockPokemon } from "../testing";
import { AbilityHandlerRegistry } from "./ability-handler-registry";
import { resistsForcedDisplacement } from "./forced-displacement";

const registry = new AbilityHandlerRegistry([
  {
    id: "suction-cups",
    resistsForcedDisplacement: true,
    breakable: true,
    name: { en: "Suction Cups", fr: "Ventouse", es: "Ventosas" },
    shortDescription: { en: "", fr: "", es: "" },
  },
]);

describe("resistsForcedDisplacement", () => {
  const holder = MockPokemon.fresh(MockPokemon.base, {
    id: "holder",
    playerId: PlayerId.Player2,
    abilityId: "suction-cups",
  });
  const enemy = MockPokemon.fresh(MockPokemon.base, { id: "enemy", playerId: PlayerId.Player1 });

  it("returns the AbilityActivated event when an enemy displaces the holder", () => {
    expect(resistsForcedDisplacement(registry, holder, enemy)).toEqual({
      type: BattleEventType.AbilityActivated,
      pokemonId: "holder",
      abilityId: "suction-cups",
      targetIds: ["holder"],
    });
  });

  it("returns null for an ally source", () => {
    const ally = MockPokemon.fresh(MockPokemon.base, { id: "ally", playerId: PlayerId.Player2 });
    expect(resistsForcedDisplacement(registry, holder, ally)).toBeNull();
  });

  it("returns null against a Brise Moule source", () => {
    const breaker = MockPokemon.fresh(MockPokemon.base, {
      id: "breaker",
      playerId: PlayerId.Player1,
      abilityId: "mold-breaker",
    });
    expect(resistsForcedDisplacement(registry, holder, breaker)).toBeNull();
  });

  it("returns null without a registry or without the ability", () => {
    const plain = MockPokemon.fresh(MockPokemon.base, { id: "plain", playerId: PlayerId.Player2 });
    expect(resistsForcedDisplacement(undefined, holder, enemy)).toBeNull();
    expect(resistsForcedDisplacement(registry, plain, enemy)).toBeNull();
  });
});
