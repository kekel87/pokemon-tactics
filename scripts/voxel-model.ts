/**
 * A voxel model written by code, and its two files: the `.glb` the game loads and the `.gox` Goxel
 * opens. Axes are Goxel's: `z` goes up, one voxel is one sprite pixel, a cell is 24 voxels wide and
 * the model stands on `z = 0`, centred on `x = y = 0`.
 */
import sharp from "sharp";
import { VoxelPart } from "../packages/view-core/src/voxel-parts.js";
import { PASSING, viewsOf } from "./voxel-visibility.js";

export type VoxelColor = `#${string}`;

const STILL = 255;
const BLOCK_SIZE = 16;
/** Voxels a side: over so little, the bend of the wind is far below a pixel. */
const SWAYING_PATCH = 4;
/** Goxel's own export: the model lies Z-up, its node stands it up. */
const Z_UP_TO_Y_UP = [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1];
const GL = {
  arrayBuffer: 34962,
  elementBuffer: 34963,
  int8: 5120,
  uint8: 5121,
  int16: 5122,
  uint16: 5123,
  uint32: 5125,
};
/** Seen from everywhere: the four sides, and on the way. */
const ALL_VIEWS = PASSING * 2 - 1;
const QUANTIZED = ["KHR_mesh_quantization"];

/** Each face: its normal, then its corners counter-clockwise seen from outside. */
const FACES: readonly { normal: Vector; corners: readonly Vector[] }[] = [
  {
    normal: [1, 0, 0],
    corners: [
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
      [1, 0, 1],
    ],
  },
  {
    normal: [-1, 0, 0],
    corners: [
      [0, 1, 0],
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 1],
    ],
  },
  {
    normal: [0, 1, 0],
    corners: [
      [1, 1, 0],
      [0, 1, 0],
      [0, 1, 1],
      [1, 1, 1],
    ],
  },
  {
    normal: [0, -1, 0],
    corners: [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1],
    ],
  },
  {
    normal: [0, 0, 1],
    corners: [
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ],
  },
  {
    normal: [0, 0, -1],
    corners: [
      [0, 1, 0],
      [1, 1, 0],
      [1, 0, 0],
      [0, 0, 0],
    ],
  },
];

export type Vector = readonly [number, number, number];

function channels(color: VoxelColor): [number, number, number, number] {
  const value = Number.parseInt(color.slice(1, 7), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255, partIn(color)];
}

/** What moves in a model is written after its colour, `#rrggbbpp`: see `voxel-parts.ts`. */
function partIn(color: VoxelColor): number {
  return color.length === 7 ? STILL : Number.parseInt(color.slice(7), 16);
}

/** What leaves its place, as cloth does, uncovers what stood behind it. */
function isLeaving(color: VoxelColor): boolean {
  return partIn(color) === VoxelPart.Cloth;
}

/** One number per place, for coordinates within 512 of the origin. */
function keyOf(x: number, y: number, z: number): number {
  return ((x + 512) * 1024 + y + 512) * 1024 + z + 512;
}

export class VoxelModel {
  private readonly voxels = new Map<number, { position: Vector; color: VoxelColor }>();

  private readonly seats: Vector[] = [];
  private readonly chimneys: Vector[] = [];

  /** Somebody may sit there, looking towards -y: the middle of the seat, on the floor under it. */
  seat(position: Vector): void {
    this.seats.push(position);
  }

  /** Smoke comes out there. */
  chimney(position: Vector): void {
    this.chimneys.push(position);
  }

  set(x: number, y: number, z: number, color: VoxelColor): void {
    this.voxels.set(keyOf(x, y, z), { position: [x, y, z], color });
  }

  has(x: number, y: number, z: number): boolean {
    return this.voxels.has(keyOf(x, y, z));
  }

  colorAt(x: number, y: number, z: number): VoxelColor | undefined {
    return this.voxels.get(keyOf(x, y, z))?.color;
  }

  remove(x: number, y: number, z: number): void {
    this.voxels.delete(keyOf(x, y, z));
  }

  /** The same model elsewhere, with its seats and its chimneys. */
  movedBy([dx, dy, dz]: Vector): VoxelModel {
    const moved = new VoxelModel();
    const at = ([x, y, z]: Vector): Vector => [x + dx, y + dy, z + dz];
    for (const { position, color } of this.voxels.values()) {
      moved.set(...at(position), color);
    }
    moved.seats.push(...this.seats.map(at));
    moved.chimneys.push(...this.chimneys.map(at));
    return moved;
  }

  positions(): Vector[] {
    return [...this.voxels.values()].map(({ position }) => position);
  }

  /** Fills a box, both corners included. */
  box(from: Vector, to: Vector, color: VoxelColor): void {
    for (let x = from[0]; x <= to[0]; x++) {
      for (let y = from[1]; y <= to[1]; y++) {
        for (let z = from[2]; z <= to[2]; z++) {
          this.set(x, y, z, color);
        }
      }
    }
  }

  /** Repaints every voxel for which `choose` returns a colour. */
  paint(choose: (x: number, y: number, z: number) => VoxelColor | null): void {
    for (const { position } of [...this.voxels.values()]) {
      const color = choose(...position);
      if (color !== null) {
        this.set(...position, color);
      }
    }
  }

  /**
   * Faces of one colour side by side become one, spreading over what no one sees; faces the camera
   * never shows are left out. `isSwaying`: only by small patches, since the wind bends the model at
   * the corners of its faces. `isTurning`: a part seen from all sides.
   *
   * The faces come sorted by the sides they show from, and `extras.views` says how many indices each
   * of the 16 sets of sides holds: the game then draws those of the side it looks from.
   */
  toGlb({ isSwaying = false, isTurning = false } = {}): Buffer {
    const hasCloth = [...this.voxels.values()].some(
      ({ color }) => partIn(color) === VoxelPart.Cloth,
    );
    const longest = isSwaying || hasCloth ? SWAYING_PATCH : Number.POSITIVE_INFINITY;
    const facesOf = viewsOf(this.positions(), { isSwaying, isTurning });
    const quads: { views: number; corners: Vector[]; normal: Vector; color: VoxelColor }[] = [];
    for (const { normal, corners } of FACES) {
      const axis = normal.findIndex((value) => value !== 0);
      const [across, along] = [0, 1, 2].filter((other) => other !== axis) as [number, number];
      const viewsAt = facesOf(normal);
      const shown = new Map<number, { position: Vector; color: VoxelColor; views: number }>();
      for (const [key, { position, color }] of this.voxels) {
        const [x, y, z] = position;
        const next = this.colorAt(x + normal[0], y + normal[1], z + normal[2]);
        const isFree = isLeaving(color) || (next !== undefined && isLeaving(next));
        const isBuried = next !== undefined && (!isFree || partIn(next) === partIn(color));
        const views = isBuried ? 0 : isFree ? ALL_VIEWS : viewsAt(position);
        if (views !== 0) {
          shown.set(key, { position, color, views });
        }
      }
      const left = new Set(shown.keys());
      const ordered = [...shown.entries()].sort(
        ([, a], [, b]) =>
          a.position[axis as 0] - b.position[axis as 0] ||
          a.position[along as 0] - b.position[along as 0] ||
          a.position[across as 0] - b.position[across as 0],
      );
      for (const [start, { position, color }] of ordered) {
        if (!left.has(start)) {
          continue;
        }
        const keyAt = (u: number, v: number): number => {
          const cell: [number, number, number] = [...position];
          cell[across as 0] += u;
          cell[along as 0] += v;
          return keyOf(...cell);
        };
        /** Same colour, or a face nobody sees: the voxel is there and its face is not shown. */
        const canCover = (key: number): boolean => {
          const covered = this.voxels.get(key)?.color;
          return shown.has(key)
            ? covered === color
            : covered !== undefined && partIn(covered) === partIn(color);
        };
        const rowAt = (v: number, length: number): number[] =>
          Array.from({ length }, (_, u) => keyAt(u, v));
        const isUseful = (key: number): boolean => left.has(key);
        let width = 1;
        for (let u = 1; u < longest && canCover(keyAt(u, 0)); u++) {
          width = isUseful(keyAt(u, 0)) ? u + 1 : width;
        }
        let depth = 1;
        for (let v = 1; v < longest && rowAt(v, width).every(canCover); v++) {
          depth = rowAt(v, width).some(isUseful) ? v + 1 : depth;
        }
        let views = 0;
        for (let v = 0; v < depth; v++) {
          for (const key of rowAt(v, width)) {
            views |= shown.get(key)?.views ?? 0;
            left.delete(key);
          }
        }
        quads.push({
          views: views & (PASSING - 1),
          normal,
          color,
          corners: corners.map((corner) => {
            const size: [number, number, number] = [1, 1, 1];
            size[across as 0] = width;
            size[along as 0] = depth;
            return [
              position[0] + corner[0] * size[0],
              position[1] + corner[1] * size[1],
              position[2] + corner[2] * size[2],
            ];
          }),
        });
      }
    }
    quads.sort((a, b) => a.views - b.views);
    return glbOf(quads, { seats: this.seats, chimneys: this.chimneys });
  }

  /** Goxel's format, version 2: 16-voxel blocks stored as 64×64 pictures, then one layer. */
  async toGox(name: string): Promise<Buffer> {
    const blocks = new Map<string, { origin: Vector; pixels: Buffer }>();
    for (const { position, color } of this.voxels.values()) {
      const [x, y, z] = position.map((value) => Math.floor(value / BLOCK_SIZE) * BLOCK_SIZE);
      const origin: Vector = [x ?? 0, y ?? 0, z ?? 0];
      const key = origin.join();
      const block = blocks.get(key) ?? { origin, pixels: Buffer.alloc(BLOCK_SIZE ** 3 * 4) };
      blocks.set(key, block);
      const at =
        position[0] -
        origin[0] +
        (position[1] - origin[1]) * BLOCK_SIZE +
        (position[2] - origin[2]) * BLOCK_SIZE ** 2;
      block.pixels.set([...channels(color).slice(0, 3), STILL], at * 4);
    }
    const all = [...blocks.values()];
    const pictures = await Promise.all(
      all.map(({ pixels }) =>
        sharp(pixels, { raw: { width: 64, height: 64, channels: 4 } })
          .png()
          .toBuffer(),
      ),
    );
    const layer = Buffer.concat([
      uint32(all.length),
      ...all.map(({ origin }, index) => int32(index, ...origin, 0)),
      entry("name", Buffer.from(name)),
      entry("visible", Buffer.from([1])),
    ]);
    return Buffer.concat([
      Buffer.from("GOX "),
      uint32(2),
      ...pictures.map((picture) => chunk("BL16", picture)),
      chunk("LAYR", layer),
    ]);
  }
}

function uint32(...values: number[]): Buffer {
  return Buffer.from(new Uint32Array(values).buffer);
}

function int32(...values: number[]): Buffer {
  return Buffer.from(new Int32Array(values).buffer);
}

function entry(key: string, value: Buffer): Buffer {
  return Buffer.concat([uint32(key.length), Buffer.from(key), uint32(value.length), value]);
}

function chunk(type: string, data: Buffer): Buffer {
  return Buffer.concat([Buffer.from(type), uint32(data.length), data, uint32(0)]);
}

interface Quad {
  readonly views: number;
  readonly normal: Vector;
  readonly corners: readonly Vector[];
  readonly color: VoxelColor;
}

/** Whole numbers all along: 16 bytes a corner instead of 28, and the same model once read. */
function glbOf(
  quads: readonly Quad[],
  places: Readonly<Record<"seats" | "chimneys", readonly Vector[]>>,
): Buffer {
  const all = quads.flatMap(({ corners }) => corners);
  const count = all.length;
  const isSmall = count <= 65_535;
  const indices = quads.flatMap((_, quad) => [0, 1, 2, 0, 2, 3].map((corner) => quad * 4 + corner));
  const views = Array.from({ length: PASSING }, (_, set) =>
    quads.reduce((sum, quad) => sum + (quad.views === set ? 6 : 0), 0),
  );
  const parts = [
    bytesOf(new Int16Array(all.flatMap((corner) => [...corner, 0]))),
    bytesOf(
      new Int8Array(
        quads.flatMap(({ normal, corners }) =>
          corners.flatMap(() => [...normal.map((value) => value * 127), 0]),
        ),
      ),
    ),
    bytesOf(
      new Uint8Array(quads.flatMap(({ color, corners }) => corners.flatMap(() => channels(color)))),
    ),
    bytesOf(isSmall ? new Uint16Array(indices) : new Uint32Array(indices)),
  ];
  const strides = [8, 4, 4];
  const offsets = parts.map((_, i) => parts.slice(0, i).reduce((sum, p) => sum + p.length, 0));
  const bound = (pick: (a: number, b: number) => number): number[] =>
    [0, 1, 2].map((axis) => all.map((corner) => corner[axis as 0]).reduce((a, b) => pick(a, b)));
  const accessor = (bufferView: number, componentType: number, size: number, type: string) => ({
    bufferView,
    componentType,
    count: size,
    type,
  });
  const json = {
    asset: { generator: "pokemon-tactics", version: "2.0" },
    extensionsUsed: QUANTIZED,
    extensionsRequired: QUANTIZED,
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [
      {
        matrix: Z_UP_TO_Y_UP,
        mesh: 0,
        extras: {
          views,
          ...Object.fromEntries(
            Object.entries(places).flatMap(([name, at]) =>
              at.length > 0 ? [[name, at.flat()]] : [],
            ),
          ),
        },
      },
    ],
    meshes: [
      {
        primitives: [
          { attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 },
        ],
      },
    ],
    materials: [{ pbrMetallicRoughness: { metallicFactor: 0.2, roughnessFactor: 0.5 } }],
    accessors: [
      {
        ...accessor(0, GL.int16, count, "VEC3"),
        min: bound((a, b) => Math.min(a, b)),
        max: bound((a, b) => Math.max(a, b)),
      },
      { ...accessor(1, GL.int8, count, "VEC3"), normalized: true },
      { ...accessor(2, GL.uint8, count, "VEC4"), normalized: true },
      accessor(3, isSmall ? GL.uint16 : GL.uint32, indices.length, "SCALAR"),
    ],
    bufferViews: parts.map((part, i) => ({
      buffer: 0,
      byteOffset: offsets[i],
      byteLength: part.length,
      ...(strides[i] === undefined ? {} : { byteStride: strides[i] }),
      target: i === 3 ? GL.elementBuffer : GL.arrayBuffer,
    })),
    buffers: [{ byteLength: parts.reduce((sum, part) => sum + part.length, 0) }],
  };
  const text = Buffer.from(JSON.stringify(json));
  const padded = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, " ")]);
  const binary = Buffer.concat(parts);
  return Buffer.concat([
    Buffer.from("glTF"),
    uint32(2, 12 + 8 + padded.length + 8 + binary.length, padded.length),
    Buffer.from("JSON"),
    padded,
    uint32(binary.length),
    Buffer.from("BIN\0"),
    binary,
  ]);
}

/** Padded to four bytes, as glTF wants each part. */
function bytesOf(data: ArrayBufferView): Buffer {
  const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  return Buffer.concat([bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4)]);
}
