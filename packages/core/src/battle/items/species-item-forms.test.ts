import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { HeldItemId } from "../../enums/held-item-id";
import { PlayerId } from "../../enums/player-id";
import { buildItemTestEngine, damageTo, MockPokemon } from "../../testing";

function damageDealt(moveId: string, attackerId: string, targetId: string, items: ItemsUnderTest) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    definitionId: attackerId,
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    moveIds: [moveId],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
    ...(items.attacker ? { heldItemId: items.attacker } : {}),
  });
  const target = MockPokemon.fresh(MockPokemon.base, {
    id: "target",
    definitionId: targetId,
    playerId: PlayerId.Player2,
    position: { x: 1, y: 0 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
    ...(items.target ? { heldItemId: items.target } : {}),
  });
  const { engine } = buildItemTestEngine([attacker, target]);
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "attacker",
    moveId,
    targetPosition: { x: 1, y: 0 },
  });
  expect(result.success).toBe(true);
  return damageTo(result.events, "target");
}

interface ItemsUnderTest {
  attacker?: HeldItemId;
  target?: HeldItemId;
}

describe("species items held by a form or a relative", () => {
  beforeEach(() => {
    // Above the base crit chance, below the Leek's.
    vi.spyOn(Math, "random").mockReturnValue(0.12);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ["Masse Os works for Ossatueur d'Alola", "marowak-alola", HeldItemId.ThickClub],
    ["Masse Os works for Osselait", "cubone", HeldItemId.ThickClub],
    ["Poireau works for Canarticho de Galar", "farfetch-d-galar", HeldItemId.Leek],
    ["Poireau works for Palarticho", "sirfetch-d", HeldItemId.Leek],
  ])("%s", (_label, formId, heldItemId) => {
    const bare = damageDealt("slash", formId, "snorlax", {});
    const boosted = damageDealt("slash", formId, "snorlax", { attacker: heldItemId });

    expect(boosted).toBeGreaterThan(bare * 1.3);
  });

  it.each([
    ["Canarticho de Galar evolves: Évoluroc protects it", "farfetch-d-galar", true],
    ["Canarticho does not evolve: Évoluroc does nothing", "farfetch-d", false],
    ["Mordudor Forme Marche evolves like its species", "gimmighoul-roaming", true],
    ["Feunard d'Alola is a last stage", "ninetales-alola", false],
  ])("%s", (_label, targetId, isProtected) => {
    const bare = damageDealt("crunch", "snorlax", targetId, {});
    const held = damageDealt("crunch", "snorlax", targetId, { target: HeldItemId.Eviolite });

    expect(held < bare).toBe(isProtected);
  });
});
