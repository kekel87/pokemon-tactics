import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { DefensiveKind } from "../enums/defensive-kind";
import { Direction } from "../enums/direction";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { TerrainType } from "../enums/terrain-type";
import { ALLY_TILE, CASTER_TILE, FOE_TILE, MockBattle, setupMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";
import { SemiInvulnerableState } from "../types/semi-invulnerable-state";

describe("where a move leaves its user", () => {
  beforeEach(() => {
    vi.spyOn(Math, "random").mockReturnValue(0);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const FAR = { x: 5, y: 2 };

  it("runs a dash past an ally without striking it", () => {
    const { engine } = setupMove("wild-charge", {
      foe: { position: { x: 0, y: 0 } },
      ally: { position: FOE_TILE },
    });
    expect(engine.previewDash("caster", "wild-charge", FAR)).toEqual({
      struck: null,
      isFatal: false,
    });
  });

  it("names the foe a dash strikes", () => {
    const { engine } = setupMove("wild-charge");
    expect(engine.previewDash("caster", "wild-charge", FAR)?.struck).toEqual(FOE_TILE);
  });

  const LAVA_TILE = { x: 4, y: 2 };
  const PROTEAN = { abilityId: "protean" };

  it.each<[string, string, Partial<PokemonInstance>, boolean]>([
    ["a Normal type", "wild-charge", {}, true],
    ["a Fire type", "wild-charge", { typeOverride: [PokemonType.Fire] }, false],
    [
      "a Fire type Protéen turns Electric",
      "wild-charge",
      { ...PROTEAN, typeOverride: [PokemonType.Fire] },
      true,
    ],
    ["a mon Protéen turns to Fire", "flare-blitz", PROTEAN, false],
    ["a holder of Grosses Bottes", "wild-charge", { heldItemId: HeldItemId.HeavyDutyBoots }, false],
  ])("foresees whether a dash into lava costs its life to %s", (_who, moveId, mon, isFatal) => {
    const { engine, state } = setupMove(moveId, {
      caster: { typeOverride: [PokemonType.Normal], ...mon },
      foe: { position: FAR },
    });
    MockBattle.setTile(state, LAVA_TILE.x, LAVA_TILE.y, { terrain: TerrainType.Lava });
    expect(engine.previewDash("caster", moveId, FAR)?.isFatal).toBe(isFatal);

    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId,
      targetPosition: FAR,
    });
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.EndTurn,
      pokemonId: "caster",
      direction: Direction.East,
    });
    expect(state.pokemon.get("caster")?.position).toEqual(LAVA_TILE);
    expect(state.pokemon.get("caster")?.currentHp === 0).toBe(isFatal);
  });

  it("is no dash while Coud'Krâne winds up", () => {
    const { engine } = setupMove("skull-bash");
    expect(engine.previewDash("caster", "skull-bash", CASTER_TILE)).toBeNull();
  });

  it("is no dash for any other move", () => {
    const { engine } = setupMove("tackle");
    expect(engine.previewDash("caster", "tackle", FOE_TILE)).toBeNull();
  });

  it("never offers a deadly tile to fall back to, and refuses it", () => {
    const { engine, state } = setupMove("u-turn");
    MockBattle.setTile(state, ALLY_TILE.x, ALLY_TILE.y, { terrain: TerrainType.Lava });
    const tiles = engine.retreatTilesOf("caster", "u-turn");
    expect(tiles.length).toBeGreaterThan(0);
    expect(tiles).not.toContainEqual(ALLY_TILE);

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "u-turn",
      targetPosition: FOE_TILE,
      retreatPosition: ALLY_TILE,
    });
    expect(result.events.map((event) => event.type)).toContain(
      BattleEventType.HitAndRunRetreatFallback,
    );
    expect(state.pokemon.get("caster")?.position).toEqual(CASTER_TILE);
    expect(state.pokemon.get("caster")?.currentHp).toBe(400);
  });

  it.each([
    [100, [PokemonType.Normal], true],
    [98, [PokemonType.Psychic], true],
    [97, [PokemonType.Normal], false],
    [400, [PokemonType.Ghost], false],
  ])("foresees the K.O. of Tout ou Rien (%i HP against 98, %s)", (currentHp, types, isFatal) => {
    const { engine, state } = setupMove("final-gambit", {
      caster: { currentHp },
      foe: { currentHp: 98, typeOverride: types },
    });
    expect(engine.isFatalGambit("caster", "final-gambit", "foe")).toBe(isFatal);
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "final-gambit",
      targetPosition: FOE_TILE,
    });
    expect(state.pokemon.get("foe")?.currentHp === 0).toBe(isFatal);
  });

  it.each<[string, Partial<PokemonInstance>]>([
    ["behind Abri", { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } }],
    ["underground", { semiInvulnerableState: SemiInvulnerableState.Burrowing }],
  ])("promises no K.O. of Tout ou Rien on a foe %s", (_where, foe) => {
    const { engine } = setupMove("final-gambit", {
      foe: { currentHp: 1, orientation: Direction.West, ...foe },
    });
    expect(engine.isFatalGambit("caster", "final-gambit", "foe")).toBe(false);
  });
});
