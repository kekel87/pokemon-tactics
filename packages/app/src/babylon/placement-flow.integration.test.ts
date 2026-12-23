import { Direction, type MapFormat, PlayerController, PlayerId } from "@pokemon-tactic/core";
import { pocArena } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { InputRegistration } from "../input/input-system";
import { createPlacementSceneDouble, PlacementRosterDouble } from "../testing/placement-doubles";
import {
  type PlacementFlowOptions,
  type PlacementResult,
  startPlacementFlow,
} from "./placement-flow";

vi.mock("@pokemon-tactic/ui-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@pokemon-tactic/ui-dom")>()),
  PlacementRoster: (await import("../testing/placement-doubles")).PlacementRosterDouble,
}));

const input = vi.hoisted(() => ({ registration: null as InputRegistration | null }));

vi.mock("../input/input-system", () => ({
  getInputSystem: () => ({
    tracker: { isFocusDriven: () => false },
    register: (registration: InputRegistration) => {
      input.registration = registration;
      return () => undefined;
    },
  }),
}));

const SEED = 4242;
const WINDOW_MS = 90_000;
const HOST = { appendChild: () => undefined } as unknown as HTMLElement;

function firstFormat(): MapFormat {
  const [format] = pocArena.formats;
  if (format === undefined) {
    throw new Error("pocArena has no format");
  }
  return format;
}

function openPlacement(opponent: PlayerController, online?: PlacementFlowOptions["online"]) {
  const format = firstFormat();
  const double = createPlacementSceneDouble();
  const results: PlacementResult[] = [];
  startPlacementFlow({
    combat: double.scene,
    map: pocArena,
    format,
    teams: [
      {
        playerId: PlayerId.Player1,
        pokemonDefinitionIds: ["bulbasaur", "pidgey", "rattata"],
        controller: PlayerController.Human,
      },
      {
        playerId: PlayerId.Player2,
        pokemonDefinitionIds: ["pikachu", "geodude", "zubat"],
        controller: opponent,
      },
    ],
    autoPlacement: false,
    randomSeed: SEED,
    host: HOST,
    onComplete: (result) => results.push(result),
    ...(online === undefined ? {} : { online }),
  });
  const clickFreeTile = (teamIndex: number, index: number) => {
    const tile = format.spawnZones[teamIndex]?.positions[index];
    if (tile === undefined) {
      throw new Error("not enough spawn tiles");
    }
    expect(double.clickTile(tile)).toBe(true);
  };
  return { ...double, results, clickFreeTile };
}

const sortedKeys = (entries: readonly { position: { x: number; y: number } }[]) =>
  entries.map(({ position }) => `${position.x},${position.y}`).sort();

const rosterIds = () => PlacementRosterDouble.state?.roster.map((entry) => entry.pokemonId);

describe("startPlacementFlow with a facing picker left open", () => {
  beforeEach(() => {
    PlacementRosterDouble.state = null;
    PlacementRosterDouble.callbacks = null;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("starts the battle without the Pokemon still waiting for its facing", () => {
    const flow = openPlacement(PlayerController.Ai);
    flow.clickFreeTile(0, 0);
    flow.confirmFacing(Direction.West);
    flow.clickFreeTile(0, 1);
    PlacementRosterDouble.callbacks?.onFinish?.();

    const placements = flow.results[0]?.placements ?? [];
    expect(placements.filter((entry) => entry.pokemonId.startsWith("p1-"))).toHaveLength(1);
    expect(sortedKeys(flow.billboards())).toEqual(sortedKeys(placements));
  });

  it("hands over to the second local player with a clean board", () => {
    const flow = openPlacement(PlayerController.Human);
    flow.clickFreeTile(0, 0);
    flow.confirmFacing();
    flow.clickFreeTile(1, 0);
    flow.confirmFacing();
    flow.clickFreeTile(1, 1);
    flow.confirmFacing();
    flow.clickFreeTile(0, 1);
    PlacementRosterDouble.callbacks?.onFinish?.();

    expect(flow.billboards()).toHaveLength(3);
    expect(rosterIds()).toEqual(["p2-pikachu", "p2-geodude", "p2-zubat"]);
    flow.clickFreeTile(1, 2);
  });

  it("cancels the facing, not the previous placement, from the roster step", () => {
    const flow = openPlacement(PlayerController.Human);
    flow.clickFreeTile(0, 0);
    flow.confirmFacing();
    flow.clickFreeTile(1, 0);
    flow.confirmFacing();
    const validated = sortedKeys(flow.billboards());
    flow.clickFreeTile(1, 1);

    expect(input.registration?.context()).toBe("menu");
    expect(input.registration?.menu?.cancel?.()).toBe(true);
    expect(sortedKeys(flow.billboards())).toEqual(validated);
    expect(rosterIds()).toEqual(["p2-pikachu", "p2-geodude", "p2-zubat"]);
    flow.clickFreeTile(1, 1);
  });

  it("keeps a single pending Pokemon when another one is picked in the roster", () => {
    const flow = openPlacement(PlayerController.Ai);
    flow.clickFreeTile(0, 0);
    PlacementRosterDouble.callbacks?.onSelect("p1-rattata");
    flow.confirmFacing();
    PlacementRosterDouble.callbacks?.onFinish?.();

    const placements = flow.results[0]?.placements ?? [];
    expect(placements.map((entry) => entry.pokemonId)).toContain("p1-bulbasaur");
    expect(sortedKeys(flow.billboards())).toEqual(sortedKeys(placements));
  });

  it("offers no finish while the only Pokemon still waits for its facing", () => {
    const flow = openPlacement(PlayerController.Ai);
    flow.clickFreeTile(0, 0);

    expect(PlacementRosterDouble.callbacks?.onFinish).toBeUndefined();
  });

  it("drops the pending Pokemon when the online placement window expires", () => {
    vi.useFakeTimers();
    const element = () => ({
      dataset: {},
      append: () => undefined,
      querySelector: () => null,
      remove: () => undefined,
    });
    vi.stubGlobal("document", { createElement: element });
    vi.stubGlobal("HTMLElement", class {});
    const flow = openPlacement(PlayerController.Ai, {
      localSeat: 1,
      windowMs: WINDOW_MS,
      publishPlacement: () => undefined,
      subscribeToPlacements: () => () => undefined,
      subscribeToPeerAbsent: () => () => undefined,
      publishClock: () => undefined,
    });
    flow.clickFreeTile(0, 0);
    flow.confirmFacing();
    flow.clickFreeTile(0, 1);
    vi.advanceTimersByTime(WINDOW_MS);

    const placements = flow.results[0]?.placements ?? [];
    expect(placements).toHaveLength(6);
    expect(sortedKeys(flow.billboards())).toEqual(sortedKeys(placements));
  });
});
