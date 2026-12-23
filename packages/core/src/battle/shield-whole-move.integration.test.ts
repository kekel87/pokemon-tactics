import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { DefensiveKind } from "../enums/defensive-kind";
import { Direction } from "../enums/direction";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import {
  ALLY_TILE,
  buildMoveTestEngine,
  CASTER_TILE,
  FOE_TILE,
  MockPokemon,
  setupMove,
} from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

function strike(
  moveId: string,
  foeFacing: Direction,
  kind: DefensiveKind = DefensiveKind.Protect,
  casterOverrides: Partial<PokemonInstance> = {},
) {
  const { engine, state } = setupMove(moveId, {
    caster: casterOverrides,
    foe: { orientation: foeFacing },
  });
  const foe = state.pokemon.get("foe");
  const caster = state.pokemon.get("caster");
  if (!foe || !caster) {
    throw new Error("a mon is missing");
  }
  foe.activeDefense = { kind, appliedAtAction: 0 };
  const isWasted = engine.isMoveWastedOn("caster", moveId, "foe", true);
  const targetPosition = engine
    .getLegalActions(PlayerId.Player1)
    .flatMap((action) => (action.kind === ActionKind.UseMove ? [action.targetPosition] : []))
    .find((tile) => tile.x === FOE_TILE.x && tile.y === FOE_TILE.y);
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId,
    targetPosition: targetPosition ?? CASTER_TILE,
  });
  const blocks = result.events.filter((event) => event.type === BattleEventType.DefenseTriggered);
  return { foe, caster, isWasted, blocks: blocks.length };
}

function playShieldedArea() {
  const mon = (id: string, playerId: PlayerId, position: { x: number; y: number }) =>
    MockPokemon.fresh(MockPokemon.base, { id, playerId, position, moveIds: ["growl"] });
  const { engine, state } = buildMoveTestEngine([
    { ...mon("caster", PlayerId.Player1, CASTER_TILE), orientation: Direction.East },
    mon("foe", PlayerId.Player2, FOE_TILE),
    { ...mon("other", PlayerId.Player2, { x: 3, y: 3 }), orientation: Direction.West },
  ]);
  const other = state.pokemon.get("other");
  if (other) {
    other.activeDefense = { kind: DefensiveKind.Protect, appliedAtAction: 0 };
  }
  state.activePokemonId = "caster";
  engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId: "growl",
    targetPosition: FOE_TILE,
  });
  return { state };
}

describe("Abri against a whole move", () => {
  beforeEach(() => {
    vi.spyOn(Math, "random").mockReturnValue(0);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([DefensiveKind.Protect, DefensiveKind.Detect, DefensiveKind.SpikyShield])(
    "stops a status move from the front (%s)",
    (kind) => {
      const { foe, blocks, isWasted } = strike("thunder-wave", Direction.West, kind);
      expect(foe.statusEffects).toHaveLength(0);
      expect(blocks).toBe(1);
      expect(isWasted).toBe(true);
    },
  );

  it("lets a status move through from behind", () => {
    const { foe, blocks, isWasted } = strike("thunder-wave", Direction.East);
    expect(foe.statusEffects).toHaveLength(1);
    expect(blocks).toBe(0);
    expect(isWasted).toBe(false);
  });

  it("stops the push of a blow along with its damage, and says so once", () => {
    const { foe, blocks } = strike("dragon-tail", Direction.West);
    expect(foe.position).toEqual(FOE_TILE);
    expect(foe.currentHp).toBe(foe.maxHp);
    expect(blocks).toBe(1);
  });

  it("stops the ailment a blow carries", () => {
    const { foe } = strike("nuzzle", Direction.West);
    expect(foe.statusEffects).toHaveLength(0);
  });

  it("stops a drop in stats", () => {
    const { foe } = strike("growl", Direction.West);
    expect(foe.statStages.attack).toBe(0);
  });

  it("never stopped a move that slips past Abri", () => {
    const { blocks, isWasted } = strike("mean-look", Direction.West);
    expect(blocks).toBe(0);
    expect(isWasted).toBe(false);
  });

  it("keeps its user from any effect of a blow it stops", () => {
    const { caster } = strike("flame-charge", Direction.West);
    expect(caster.statStages.speed).toBe(0);
  });

  it("stops Verrouillage before it locks its user on", () => {
    const { caster } = strike("lock-on", Direction.West);
    expect(caster.volatileStatuses).toHaveLength(0);
  });

  it("spares the user of Souvenir", () => {
    const { caster } = strike("memento", Direction.West);
    expect(caster.currentHp).toBe(caster.maxHp);
  });

  it("says once that it stopped several hits", () => {
    expect(strike("double-kick", Direction.West).blocks).toBe(1);
  });

  it("pricks the user of Croc Fatal with Pico-Défense", () => {
    const { caster } = strike("super-fang", Direction.West, DefensiveKind.SpikyShield);
    expect(caster.currentHp).toBe(350);
  });

  it("stops the flinch of a Roche Royale", () => {
    const { foe } = strike("tackle", Direction.West, DefensiveKind.Protect, {
      heldItemId: HeldItemId.KingsRock,
    });
    expect(foe.volatileStatuses).toHaveLength(0);
  });

  it("protects each target of an area on its own", () => {
    const { state } = playShieldedArea();
    expect(state.pokemon.get("foe")?.statStages.attack).toBe(-1);
    expect(state.pokemon.get("other")?.statStages.attack).toBe(0);
  });

  it.each(["heal-pulse", "pollen-puff"])("lets an ally heal the mon behind it (%s)", (moveId) => {
    const { engine, state } = setupMove(moveId, {
      foe: { position: { x: 0, y: 0 } },
      ally: { currentHp: 100, orientation: Direction.North },
    });
    const ally = state.pokemon.get("ally");
    if (!ally) {
      throw new Error("no ally on the board");
    }
    ally.activeDefense = { kind: DefensiveKind.Protect, appliedAtAction: 0 };
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId,
      targetPosition: ALLY_TILE,
    });
    expect(ally.currentHp).toBe(300);
  });
});
