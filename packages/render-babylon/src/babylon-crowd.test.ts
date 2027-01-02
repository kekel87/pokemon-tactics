import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { Scene } from "@babylonjs/core/scene";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Crowd, CrowdSeat } from "./babylon-crowd.js";

const { loadSprites } = vi.hoisted(() => ({ loadSprites: vi.fn() }));

vi.mock("@pokemon-tactic/view-core", async (importOriginal) => {
  const original = await importOriginal<typeof import("@pokemon-tactic/view-core")>();
  const directions = ["South", "SouthEast", "East", "NorthEast", "North", "NorthWest", "West"];
  // Each animation has its own row of the sheet, so that the drawing tells which one plays.
  const rows = ["Sit", "Sitcheer", "Celebrate", "Hop"];
  const frames = Object.fromEntries(
    rows.flatMap((animation, row) =>
      [...directions, "SouthWest"].map((direction, column) => [
        `${animation}-${direction}-0`,
        { frame: { x: column * 10, y: row * 20, w: 10, h: 20 } },
      ]),
    ),
  );
  const animations = Object.fromEntries(rows.map((animation) => [animation, { durations: [30] }]));
  return {
    ...original,
    CROWD_SPRITE_IDS: ["gamin", "scout"],
    hasSprite: () => true,
    loadSprites,
    getAtlasBlobUrl: () => "",
    getAtlasJson: () => ({ frames, meta: { size: { w: 80, h: 80 }, animations } }),
    getOffsets: () => ({ footOffsetY: 0 }),
  };
});

const drawImage = vi.fn();
const SHEET_ROWS = 4;
const BENCH: CrowdSeat[] = [0, 1, 2, 3].map((x) => ({
  position: new Vector3(x, 1, 0),
  facing: new Vector3(1, 0, 0),
}));

let engine: NullEngine;
let scene: Scene;
let crowd: Crowd;
let createCrowd: typeof import("./babylon-crowd.js").createCrowd;

function stand(name = "stand"): Mesh {
  return new Mesh(name, scene);
}

/** The quads that show somebody, over every sheet. */
function drawn(): { left: number; bottom: number; top: number; row: number; column: number }[] {
  return scene.meshes
    .filter(({ name }) => name.startsWith("crowd_"))
    .flatMap((mesh) => {
      const positions = mesh.getVerticesData("position") ?? [];
      const uvs = mesh.getVerticesData("uv") ?? [];
      return Array.from({ length: positions.length / 12 }, (_, quad) => ({
        left: ((positions[quad * 12] ?? 0) + (positions[quad * 12 + 3] ?? 0)) / 2,
        bottom: positions[quad * 12 + 1] ?? 0,
        top: positions[quad * 12 + 7] ?? 0,
        row: Math.round((1 - (uvs[quad * 8 + 5] ?? 0)) * SHEET_ROWS),
        column: Math.round((uvs[quad * 8] ?? 0) * 8),
      }));
    })
    .filter(({ bottom, top }) => top > bottom);
}

beforeAll(async () => {
  // Another test file of this worker may have loaded the crowd without the mock.
  vi.resetModules();
  ({ createCrowd } = await import("./babylon-crowd.js"));
});

beforeEach(() => {
  loadSprites.mockReset().mockResolvedValue(undefined);
  engine = new NullEngine();
  scene = new Scene(engine);
  crowd = createCrowd(scene);
  drawImage.mockClear();
  const canvas = { width: 0, height: 0, getContext: () => ({ drawImage }) };
  vi.stubGlobal("document", { createElement: () => canvas });
  vi.stubGlobal(
    "Image",
    class {
      src = "";
      decode = () => Promise.resolve();
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  crowd.dispose();
  scene.dispose();
  engine.dispose();
  vi.restoreAllMocks();
});

describe("createCrowd", () => {
  it("leaves the seats beyond the attendance empty", async () => {
    crowd.dispose();
    crowd = createCrowd(scene, 0.5);
    vi.spyOn(Math, "random").mockReturnValueOnce(0.2).mockReturnValueOnce(0.7).mockReturnValue(0.9);
    crowd.fill(stand(), BENCH);
    await crowd.whenSeated();
    crowd.update(16, 0);
    expect(drawn()).toHaveLength(1);
  });

  it("seats one trainer per seat, and everybody once before a face comes back", async () => {
    crowd.fill(stand(), BENCH);
    await crowd.whenSeated();
    crowd.update(16, 0);
    expect(drawn()).toHaveLength(BENCH.length);
    expect(drawn().every(({ row }) => row === 0)).toBe(true);
    const sheets = scene.meshes.filter(({ name }) => name.startsWith("crowd_"));
    expect(sheets.map((mesh) => mesh.getTotalVertices())).toEqual([8, 8]);
  });

  it("turns everybody with the camera", async () => {
    crowd.fill(stand(), BENCH);
    await crowd.whenSeated();
    crowd.update(16, 0);
    const [before] = drawn();
    crowd.update(16, Math.PI);
    const [after] = drawn();
    expect(before?.column).toBe(0);
    expect(after?.column).toBe(4);
  });

  it("gets up at a K.O., then sits back down", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.4);
    crowd.fill(stand(), BENCH);
    await crowd.whenSeated();
    crowd.update(16, 0);
    crowd.roar();
    crowd.update(300, 0);
    expect(drawn().every(({ row }) => row === 1)).toBe(true);
    crowd.update(1000, 0);
    expect(drawn().every(({ row }) => row === 0)).toBe(true);
  });

  it("follows a stand that sinks, folds or leaves", async () => {
    const [sinking, leaving] = [stand("sinking"), stand("leaving")];
    crowd.fill(sinking, BENCH, 0);
    crowd.fill(leaving, BENCH);
    await crowd.whenSeated();
    crowd.update(1, 0);
    expect(drawn()).toHaveLength(8);
    leaving.dispose();
    crowd.update(1, 0);
    expect(drawn()).toHaveLength(4);
    sinking.position.y = -10;
    crowd.update(1, 0);
    expect(drawn()).toHaveLength(0);
    sinking.position.y = 0;
    crowd.update(1, 0);
    expect(drawn()).toHaveLength(4);
    sinking.setEnabled(false);
    crowd.update(1, 0);
    expect(drawn()).toHaveLength(0);
  });

  it("leaves the stands empty when the sheets do not load", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    loadSprites.mockRejectedValue(new Error("offline"));
    crowd.fill(stand(), BENCH);
    await crowd.whenSeated();
    crowd.update(16, 0);
    crowd.roar();
    expect(scene.meshes.some(({ name }) => name.startsWith("crowd_"))).toBe(false);
  });

  it("asks for no sheet on a map without a stand", async () => {
    crowd.fill(stand(), []);
    await crowd.whenSeated();
    expect(loadSprites).not.toHaveBeenCalled();
  });
});
