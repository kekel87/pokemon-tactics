import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { PlayerId } from "../enums/player-id";
import { FOE_TILE, setupMove } from "../testing";
import type { Position } from "../types/position";

const LANDING = { x: FOE_TILE.x + 1, y: FOE_TILE.y };

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** Draco-Queue on a foe with `hp` HP, Picots waiting on `trap`. */
function pushOnto(trap: Position, hp = 400) {
  const { engine, state } = setupMove("dragon-tail", { foe: { currentHp: hp }, ally: {} });
  state.entryHazards = [{ kind: EntryHazardKind.Spikes, tile: trap, layers: 1 }];
  const { success, events } = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId: "dragon-tail",
    targetPosition: FOE_TILE,
  });
  const foe = state.pokemon.get("foe");
  if (!success || !foe) {
    throw new Error("the push failed");
  }
  return { foe, types: events.map((event) => event.type) };
}

it("a push onto a trap sets it off", () => {
  const { foe, types } = pushOnto(LANDING);

  expect(foe.position).toEqual(LANDING);
  expect(types).toContain("entry_hazard_triggered");
});

it("a push off a trapped tile does not set it off", () => {
  expect(pushOnto(FOE_TILE).types).not.toContain("entry_hazard_triggered");
});

it("a mon knocked out by the trap it is pushed onto ends the battle if it was the last", () => {
  const hit = 400 - pushOnto(FOE_TILE).foe.currentHp;
  const { foe, types } = pushOnto(LANDING, hit + 1);

  expect(foe.currentHp).toBe(0);
  expect(types.filter((type) => type === "pokemon_ko")).toHaveLength(1);
  expect(types).toContain("battle_ended");
});
