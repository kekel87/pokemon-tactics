import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { HeldItemId } from "../../enums/held-item-id";
import { PlayerId } from "../../enums/player-id";
import { buildItemTestEngine, MockPokemon, setupMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

describe("the forecast of Sabotage", () => {
  const forecastOn = (foe: Partial<PokemonInstance>) => {
    const { engine, state } = setupMove("knock-off", { foe });
    const target = state.pokemon.get("foe");
    if (!target) {
      throw new Error("no foe");
    }
    const { min, max } =
      engine.withoutUnseen(target, () => engine.estimateDamage("caster", "knock-off", "foe")) ?? {};
    return { min, max };
  };
  const locked = {
    heldItemId: HeldItemId.Mawilite,
    lockedHeldItemIds: [HeldItemId.Mawilite],
  };
  const nothing = forecastOn({ revealedItem: true });

  it.each<[string, Partial<PokemonInstance>]>([
    ["an ordinary item", { heldItemId: HeldItemId.Leftovers }],
    ["a stone it can't take", locked],
    ["the berry that softens it", { heldItemId: HeldItemId.ColburBerry }],
    ["an item held by Glu", { heldItemId: HeldItemId.Leftovers, abilityId: "sticky-hold" }],
  ])("reads the same over %s and over nothing until it is seen", (_what, foe) => {
    expect(forecastOn(foe)).toEqual(forecastOn({}));
  });

  it("goes from the plain blow to the boosted one, then settles once the item is seen", () => {
    const boosted = forecastOn({ heldItemId: HeldItemId.Leftovers, revealedItem: true });
    expect(boosted.max).toBeGreaterThan(nothing.max ?? 0);
    expect(forecastOn({})).toEqual({ min: nothing.min, max: boosted.max });
    expect(forecastOn({ ...locked, revealedItem: true })).toEqual(nothing);
  });

  it("gets the bonus against Glu, which only keeps the item", () => {
    const item = { heldItemId: HeldItemId.Leftovers, revealedItem: true };
    expect(forecastOn({ ...item, abilityId: "sticky-hold" })).toEqual(forecastOn(item));
  });
});

describe("knock-off", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("removes the target's held item and is not recyclable by the victim", () => {
    const attacker = MockPokemon.fresh(MockPokemon.base, {
      playerId: PlayerId.Player1,
      position: { x: 0, y: 0 },
      moveIds: ["knock-off"],
    });
    const defender = MockPokemon.fresh(MockPokemon.charmander, {
      id: "defender",
      playerId: PlayerId.Player2,
      position: { x: 1, y: 0 },
      heldItemId: HeldItemId.Leftovers,
    });
    const { engine, state } = buildItemTestEngine([attacker, defender]);

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: attacker.id,
      moveId: "knock-off",
      targetPosition: { x: 1, y: 0 },
    });

    expect(result.success).toBe(true);
    expect(result.events.map((e) => e.type)).toContain(BattleEventType.ItemKnockedOff);
    expect(state.pokemon.get(defender.id)?.heldItemId).toBeUndefined();
    expect(state.pokemon.get(defender.id)?.consumedItemId).toBeUndefined();
  });

  it("deals more damage when the target carries an item", () => {
    // Les deux moteurs doivent tirer le MÊME jet, sinon la comparaison mesure l'aléa (variance de
    // dégâts + coup critique) au lieu du bonus d'objet : un critique sur le run sans objet inverse
    // le résultat ~2 % des exécutions. 0.5 touche, ne critique pas, jet médian de part et d'autre.
    vi.spyOn(Math, "random").mockReturnValue(0.5);

    const makeAttacker = () =>
      MockPokemon.fresh(MockPokemon.base, {
        playerId: PlayerId.Player1,
        position: { x: 0, y: 0 },
        moveIds: ["knock-off"],
        derivedStats: { movement: 3, jump: 1, initiative: 100 },
      });
    const makeDefender = (heldItemId?: HeldItemId) =>
      MockPokemon.fresh(MockPokemon.charmander, {
        id: "defender",
        playerId: PlayerId.Player2,
        position: { x: 1, y: 0 },
        heldItemId,
      });

    const withItem = buildItemTestEngine([makeAttacker(), makeDefender(HeldItemId.Leftovers)]);
    const beforeWith = withItem.state.pokemon.get("defender")?.currentHp ?? 0;
    withItem.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "pokemon-1",
      moveId: "knock-off",
      targetPosition: { x: 1, y: 0 },
    });
    const dealtWith = beforeWith - (withItem.state.pokemon.get("defender")?.currentHp ?? 0);

    const without = buildItemTestEngine([makeAttacker(), makeDefender(undefined)]);
    const beforeWithout = without.state.pokemon.get("defender")?.currentHp ?? 0;
    without.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "pokemon-1",
      moveId: "knock-off",
      targetPosition: { x: 1, y: 0 },
    });
    const dealtWithout = beforeWithout - (without.state.pokemon.get("defender")?.currentHp ?? 0);

    expect(dealtWith).toBeGreaterThan(dealtWithout);
  });
});
