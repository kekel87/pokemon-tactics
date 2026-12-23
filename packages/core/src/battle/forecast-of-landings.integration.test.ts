import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { TerrainType } from "../enums/terrain-type";
import { ALLY_TILE, CASTER_TILE, FOE_TILE, MockBattle, setupMove } from "../testing";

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

  it.each([
    [[PokemonType.Normal], true],
    [[PokemonType.Fire], false],
  ])("tells whether a dash ends in deadly lava (%s)", (types, isFatal) => {
    const { engine, state } = setupMove("wild-charge", {
      caster: { typeOverride: types },
      foe: { position: FAR },
    });
    MockBattle.setTile(state, 4, 2, { terrain: TerrainType.Lava });
    expect(engine.previewDash("caster", "wild-charge", FAR)?.isFatal).toBe(isFatal);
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
    [49, [PokemonType.Normal], true],
    [48, [PokemonType.Normal], false],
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
});
