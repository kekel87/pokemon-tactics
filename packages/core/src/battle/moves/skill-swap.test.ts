import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, eventTypes, MockPokemon, playMove } from "../../testing";

function setup() {
  const caster = MockPokemon.fresh(MockPokemon.base, {
    id: "caster",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    moveIds: ["skill-swap"],
    abilityId: "torrent",
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: 1, y: 0 },
    abilityId: "blaze",
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  return buildMoveTestEngine([caster, foe]);
}

describe("skill-swap", () => {
  it("swaps the abilities of caster and target", () => {
    const { engine, state } = setup();

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "skill-swap",
      targetPosition: { x: 1, y: 0 },
    });

    expect(result.success).toBe(true);
    expect(state.pokemon.get("caster")?.abilityIdOverride).toBe("blaze");
    expect(state.pokemon.get("foe")?.abilityIdOverride).toBe("torrent");
  });

  it("swaps the abilities Gaz Inhibiteur silences, without losing any", () => {
    const { caster, foe } = playMove("skill-swap", {
      caster: { abilityId: "sturdy" },
      foe: { abilityId: "intimidate" },
      ally: { abilityId: "neutralizing-gas" },
    });

    expect(foe.abilitySuppressedByGas).toBe(true);
    expect([caster.abilityIdOverride, foe.abilityIdOverride]).toEqual(["intimidate", "sturdy"]);
    expect([caster.abilitySuppressed, foe.abilitySuppressed]).toEqual([undefined, undefined]);
  });

  it.each([
    "commander",
    "hunger-switch",
    "illusion",
    "neutralizing-gas",
    "poison-puppeteer",
    "protosynthesis",
    "quark-drive",
    "wonder-guard",
  ])("leaves %s where it is, as Âme Vagabonde does", (abilityId) => {
    const swapped = playMove("skill-swap", {
      caster: { abilityId: "sturdy" },
      foe: { abilityId },
    });
    const touched = playMove("tackle", {
      caster: { abilityId },
      foe: { abilityId: "wandering-spirit" },
    });

    expect(eventTypes(swapped.events)).toContain(BattleEventType.MoveFailed);
    for (const { caster, foe } of [swapped, touched]) {
      expect([caster.abilityIdOverride, foe.abilityIdOverride]).toEqual([undefined, undefined]);
      expect([caster.abilitySuppressed, foe.abilitySuppressed]).toEqual([undefined, undefined]);
    }
  });
});
