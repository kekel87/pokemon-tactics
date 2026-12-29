import { VertexBuffer } from "@babylonjs/core/Buffers/buffer";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Scene } from "@babylonjs/core/scene";
import {
  createFlatMap,
  decorationCells,
  type MapDecoration,
  propKindOf,
} from "@pokemon-tactic/data";
import { loadedMapOf } from "@pokemon-tactic/view-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VoxelModel } from "../../../scripts/voxel-model.js";
import { createCrowd } from "./babylon-crowd.js";
import { createDecorations } from "./babylon-decorations.js";
import { gridToWorldXZ } from "./terrain-extruder.js";

const [WIDTH, HEIGHT] = [12, 14];
const CELL = 24;
const KIND = propKindOf("essai");
const FOOTPRINTS = [
  [1, 1],
  [2, 1],
  [1, 5],
  [4, 3],
] as const;
/** Towards which cell the front looks, for each quarter turn: bottom, right, top, left. */
const FRONTS = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
] as const;

/** A slab that fills its footprint, and a mast in the middle of its front. */
function slab([columns, rows]: readonly [number, number]): VoxelModel {
  const model = new VoxelModel();
  const [x, y] = [(columns * CELL) / 2, (rows * CELL) / 2];
  model.box([-x, -y, 0], [x - 1, y - 1, 3], "#808080");
  model.box([-1, -y, 4], [0, -y + 1, 30], "#808080");
  return model;
}

/** Node has no XMLHttpRequest: this one answers every request with the same file. */
function answerWith(file: Uint8Array): void {
  vi.stubGlobal(
    "XMLHttpRequest",
    class extends EventTarget {
      static readonly DONE = 4;
      responseType = "";
      readyState = 0;
      readonly status = 200;
      readonly response = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
      open(): void {
        this.readyState = 1;
      }
      send(): void {
        this.readyState = 4;
        this.dispatchEvent(new Event("readystatechange"));
        this.dispatchEvent(new Event("loadend"));
      }
      getResponseHeader(): null {
        return null;
      }
    },
  );
}

const boundsOf = (cells: readonly (readonly [number, number])[]): number[] => {
  const [xs, ys] = [cells.map(([x]) => x), cells.map(([, y]) => y)];
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
};

describe("objets d'une carte : le dessin couvre les cases bloquées", () => {
  let engine: NullEngine;
  let scene: Scene;

  beforeEach(() => {
    engine = new NullEngine();
    scene = new Scene(engine);
  });

  afterEach(async () => {
    scene.dispose();
    engine.dispose();
    // The loader closes its request on a timer.
    await new Promise((resolve) => setTimeout(resolve, 0));
    vi.unstubAllGlobals();
  });

  it.each(FOOTPRINTS.flatMap((footprint) => [0, 1, 2, 3].map((turns) => ({ footprint, turns }))))(
    "$footprint tourné $turns fois",
    async ({ footprint, turns }) => {
      answerWith(slab(footprint).toGlb());
      const decoration: MapDecoration = { kind: KIND, x: 3, y: 8, turns };
      const map = {
        ...createFlatMap({
          id: "essai",
          name: "Essai",
          width: WIDTH,
          height: HEIGHT,
          blockId: "grass",
        }),
        props: {
          [KIND]: {
            name: { fr: "Essai", en: "Test", es: "Prueba" },
            footprintWidth: footprint[0],
            footprintHeight: footprint[1],
            heightUnits: 1,
          },
        },
        decorations: [decoration],
      };
      const decorations = createDecorations(scene, loadedMapOf(map), () => 1, createCrowd(scene));
      await decorations.whenLaid();

      const drawn = scene.meshes.filter(
        (mesh) => mesh.isEnabled() && mesh.getVerticesData(VertexBuffer.PositionKind) !== null,
      );
      expect(drawn).toHaveLength(1);
      const [mesh] = drawn;
      const positions = mesh?.getVerticesData(VertexBuffer.PositionKind) ?? [];
      const matrix = mesh?.computeWorldMatrix(true);
      const origin = gridToWorldXZ(0, 0, WIDTH, HEIGHT);
      const points = Array.from({ length: positions.length / 3 }, (_, index) => {
        const local = Vector3.FromArray(positions, index * 3);
        const { x, y, z } = matrix ? Vector3.TransformCoordinates(local, matrix) : local;
        // The grid runs along Z for x and along X for y.
        return { cell: [z - origin.z, x - origin.x] as const, up: y };
      });

      const cells = decorationCells(map, decoration);
      const [left = 0, right = 0, top = 0, bottom = 0] = boundsOf(cells.map(({ x, y }) => [x, y]));
      const covered = [left - 0.5, right + 0.5, top - 0.5, bottom + 0.5];
      for (const [index, edge] of boundsOf(points.map(({ cell }) => cell)).entries()) {
        expect(edge).toBeCloseTo(covered[index] ?? Number.NaN, 3);
      }

      const summit = Math.max(...points.map(({ up }) => up));
      const [mast] = points.filter(({ up }) => up > summit - 1e-6);
      const middle = [(left + right) / 2, (top + bottom) / 2];
      const front = FRONTS[turns] ?? FRONTS[0];
      const reach = (mast?.cell ?? [0, 0]).reduce(
        (sum, at, axis) => sum + (at - (middle[axis] ?? 0)) * (front[axis] ?? 0),
        0,
      );
      expect(reach).toBeGreaterThan(footprint[1] / 2 - 0.1);
    },
  );
});
