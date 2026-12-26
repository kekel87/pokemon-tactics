import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeldItemId } from "../enums/held-item-id";
import { PokemonType } from "../enums/pokemon-type";
import { damageTo, playMove, setupMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

type Mon = Partial<PokemonInstance>;

const pomroz: Mon = { heldItemId: HeldItemId.ChopleBerry, typeOverride: [PokemonType.Ice] };
const zalis: Mon = { heldItemId: HeldItemId.ChilanBerry, typeOverride: [PokemonType.Water] };

/** What a move deals on a low and on a high roll, neither missing nor striking a critical hit. */
function dealt(moveId: string, foe: Mon): number[] {
  return [0.07, 0.89].map((roll) => {
    vi.spyOn(Math, "random").mockReturnValue(roll);
    return damageTo(playMove(moveId, { foe }).events, "foe");
  });
}

function forecast(moveId: string, foe: Mon, isBlind = false) {
  const { engine, state } = setupMove(moveId, { foe });
  const target = state.pokemon.get("foe");
  if (!target) {
    throw new Error("no foe");
  }
  const read = () => engine.estimateDamage("caster", moveId, "foe");
  const estimate = isBlind ? engine.withoutUnseen(target, read) : read();
  if (estimate === null) {
    throw new Error("no forecast");
  }
  return { min: estimate.min, max: estimate.max };
}

describe("a resist berry behind a shell, against several hits", () => {
  beforeEach(() => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ["Tête de Gel, Baie Pomroz", "double-kick", { ...pomroz, abilityId: "ice-face" }],
    ["Fantômasque, Baie Pomroz", "double-kick", { ...pomroz, abilityId: "disguise" }],
    ["Tête de Gel, Baie Zalis", "double-hit", { ...zalis, abilityId: "ice-face" }],
    ["Fantômasque, Baie Zalis", "double-hit", { ...zalis, abilityId: "disguise" }],
    ["no shell, Baie Pomroz", "double-kick", pomroz],
  ])("is forecast as it is eaten: %s", (_label, moveId, foe) => {
    const { min, max } = forecast(moveId, foe);
    for (const damage of dealt(moveId, foe)) {
      expect(damage).toBeGreaterThanOrEqual(min);
      expect(damage).toBeLessThanOrEqual(max);
    }
  });

  it("stays a surprise while nobody has seen it", () => {
    const seenShell = { abilityId: "ice-face", revealedAbility: true };
    const bare = { ...pomroz, ...seenShell, heldItemId: undefined };

    expect(forecast("double-kick", { ...pomroz, ...seenShell }, true)).toEqual(
      forecast("double-kick", bare, true),
    );
    expect(forecast("double-kick", { ...pomroz, ...seenShell, revealedItem: true }, true)).toEqual(
      forecast("double-kick", { ...pomroz, ...seenShell }),
    );
  });
});
