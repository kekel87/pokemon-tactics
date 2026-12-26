import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { Direction } from "../enums/direction";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { buildItemTestEngine, MockPokemon } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";
import { postEntryHazard } from "./entry-hazard-system";

const HALF = 160;

function build(player: Partial<PokemonInstance>, foe: Partial<PokemonInstance> = {}) {
  return buildItemTestEngine([
    MockPokemon.fresh(MockPokemon.base, {
      id: "player",
      playerId: PlayerId.Player1,
      position: { x: 2, y: 2 },
      maxHp: 320,
      currentHp: 320,
      ...player,
    }),
    MockPokemon.fresh(MockPokemon.base, {
      id: "foe",
      playerId: PlayerId.Player2,
      position: { x: 4, y: 2 },
      maxHp: 320,
      currentHp: 320,
      derivedStats: { movement: 3, jump: 1, initiative: 1 },
      ...foe,
    }),
  ]);
}

function hpAfterTurn(player: Partial<PokemonInstance>, foe?: Partial<PokemonInstance>) {
  const { engine, state } = build(player, foe);
  engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.EndTurn,
    pokemonId: "player",
    direction: Direction.East,
  });
  return {
    player: state.pokemon.get("player")?.currentHp,
    foe: state.pokemon.get("foe")?.currentHp,
  };
}

describe("Grosses Bottes (heavy-duty-boots)", () => {
  function step(kind: EntryHazardKind, player: Partial<PokemonInstance>) {
    const { engine, state } = build(player);
    postEntryHazard(state, kind, { x: 3, y: 2 });
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "player",
      path: [{ x: 3, y: 2 }],
    });
    const { currentHp, statusEffects, statStages } =
      state.pokemon.get("player") ?? MockPokemon.base;
    return {
      isHarmed: currentHp < 320 || statusEffects.length > 0 || statStages[StatName.Speed] < 0,
      hazards: state.entryHazards.length,
    };
  }

  it.each(Object.values(EntryHazardKind))("walk over %s unharmed", (kind) => {
    expect(step(kind, {}).isHarmed).toBe(true);
    expect(step(kind, { heldItemId: HeldItemId.HeavyDutyBoots })).toEqual({
      isHarmed: false,
      hazards: 1,
    });
  });
});

describe("Grosse Racine (big-root)", () => {
  const heldItemId = HeldItemId.BigRoot;

  it.each([
    [StatusType.AquaRing, 20, 26],
    [StatusType.Ingrain, 40, 52],
  ])("feeds %s", (type, plain, boosted) => {
    const rooted = { currentHp: HALF, volatileStatuses: [{ type, remainingTurns: 1 }] };

    expect(hpAfterTurn(rooted).player).toBe(HALF + plain);
    expect(hpAfterTurn({ ...rooted, heldItemId }).player).toBe(HALF + boosted);
  });

  it("feeds Vampigraine, without draining the victim more", () => {
    const seeded = {
      volatileStatuses: [{ type: StatusType.Seeded, remainingTurns: 1, sourceId: "foe" }],
    };

    expect(hpAfterTurn(seeded, { currentHp: HALF })).toEqual({ player: 280, foe: HALF + 40 });
    expect(hpAfterTurn(seeded, { currentHp: HALF, heldItemId })).toEqual({
      player: 280,
      foe: HALF + 52,
    });
  });

  it("feeds Vole-Force, the forecast included", () => {
    const healed = (item: HeldItemId | undefined) => {
      const { engine, state } = build(
        { currentHp: HALF, heldItemId: item, moveIds: ["strength-sap"] },
        { position: { x: 3, y: 2 }, combatStats: { ...MockPokemon.base.combatStats, attack: 100 } },
      );
      const [player, foe] = [state.pokemon.get("player"), state.pokemon.get("foe")];
      if (!player || !foe) {
        throw new Error("missing mon");
      }
      const forecast = engine.healFromTargetStat(player, foe, StatName.Attack);
      engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: "player",
        moveId: "strength-sap",
        targetPosition: { x: 3, y: 2 },
      });
      return [forecast, (state.pokemon.get("player")?.currentHp ?? 0) - HALF];
    };

    expect(healed(undefined)).toEqual([100, 100]);
    expect(healed(heldItemId)).toEqual([130, 130]);
  });
});

describe("Garde Magik (magic-guard) and the items that hurt their holder", () => {
  it.each([HeldItemId.BlackSludge, HeldItemId.StickyBarb])("%s", (heldItemId) => {
    expect(hpAfterTurn({ heldItemId }).player).toBe(280);
    expect(hpAfterTurn({ heldItemId, abilityId: "magic-guard" }).player).toBe(320);
  });

  it("still lets Boue Noire heal a Poison type", () => {
    const { player } = hpAfterTurn({
      heldItemId: HeldItemId.BlackSludge,
      abilityId: "magic-guard",
      typeOverride: [PokemonType.Poison],
      currentHp: HALF,
    });
    expect(player).toBe(HALF + 20);
  });
});
