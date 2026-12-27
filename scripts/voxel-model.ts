/**
 * A voxel model written by code, and its two files: the `.glb` the game loads and the `.gox` Goxel
 * opens. Axes are Goxel's: `z` goes up, one voxel is one sprite pixel, a cell is 24 voxels wide and
 * the model stands on `z = 0`, centred on `x = y = 0`.
 */
import sharp from "sharp";

export type VoxelColor = `#${string}`;

const BLOCK_SIZE = 16;
/** Voxels a side: over so little, the bend of the wind is far below a pixel. */
const SWAYING_PATCH = 4;
/** Goxel's own export: the model lies Z-up, its node stands it up. */
const Z_UP_TO_Y_UP = [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1];
const GL = { arrayBuffer: 34962, elementBuffer: 34963, float: 5126, uint8: 5121, uint32: 5125 };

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
  const value = Number.parseInt(color.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255, 255];
}

/** One number per place, for coordinates within 512 of the origin. */
function keyOf(x: number, y: number, z: number): number {
  return ((x + 512) * 1024 + y + 512) * 1024 + z + 512;
}

export class VoxelModel {
  private readonly voxels = new Map<number, { position: Vector; color: VoxelColor }>();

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
   * Faces of one colour side by side become one. `isSwaying`: only by small patches, since the wind
   * bends the model at the corners of its faces.
   */
  toGlb({ isSwaying = false } = {}): Buffer {
    const longest = isSwaying ? SWAYING_PATCH : Number.POSITIVE_INFINITY;
    const positions: number[] = [];
    const normals: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    for (const { normal, corners } of FACES) {
      const axis = normal.findIndex((value) => value !== 0);
      const [across, along] = [0, 1, 2].filter((other) => other !== axis) as [number, number];
      const exposed = new Map<number, { position: Vector; color: VoxelColor }>();
      for (const voxel of this.voxels.values()) {
        const [x, y, z] = voxel.position;
        if (!this.has(x + normal[0], y + normal[1], z + normal[2])) {
          exposed.set(keyOf(x, y, z), voxel);
        }
      }
      const ordered = [...exposed.values()].sort(
        (a, b) =>
          a.position[axis as 0] - b.position[axis as 0] ||
          a.position[along as 0] - b.position[along as 0] ||
          a.position[across as 0] - b.position[across as 0],
      );
      for (const { position, color } of ordered) {
        if (!exposed.has(keyOf(...position))) {
          continue;
        }
        const at = (u: number, v: number): Vector => {
          const cell: [number, number, number] = [...position];
          cell[across as 0] += u;
          cell[along as 0] += v;
          return cell;
        };
        const isSame = (u: number, v: number): boolean =>
          exposed.get(keyOf(...at(u, v)))?.color === color;
        let width = 1;
        let depth = 1;
        while (width < longest && isSame(width, 0)) {
          width++;
        }
        while (
          depth < longest &&
          Array.from({ length: width }, (_, u) => u).every((u) => isSame(u, depth))
        ) {
          depth++;
        }
        for (let u = 0; u < width; u++) {
          for (let v = 0; v < depth; v++) {
            exposed.delete(keyOf(...at(u, v)));
          }
        }
        const first = positions.length / 3;
        for (const corner of corners) {
          const size: [number, number, number] = [1, 1, 1];
          size[across as 0] = width;
          size[along as 0] = depth;
          positions.push(...position.map((value, i) => value + (corner[i] ?? 0) * (size[i] ?? 1)));
          normals.push(...normal);
          colors.push(...channels(color));
        }
        indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
      }
    }
    const count = positions.length / 3;
    const axis = (offset: number): number[] => positions.filter((_, i) => i % 3 === offset);
    const bound = (pick: (a: number, b: number) => number): number[] =>
      [0, 1, 2].map((offset) => axis(offset).reduce((a, b) => pick(a, b)));
    const parts = [
      Buffer.from(new Float32Array(positions).buffer),
      Buffer.from(new Float32Array(normals).buffer),
      Buffer.from(new Uint8Array(colors).buffer),
      Buffer.from(new Uint32Array(indices).buffer),
    ];
    const offsets = parts.map((_, i) => parts.slice(0, i).reduce((sum, p) => sum + p.length, 0));
    const accessor = (bufferView: number, componentType: number, size: number, type: string) => ({
      bufferView,
      componentType,
      count: size,
      type,
    });
    const json = {
      asset: { generator: "pokemon-tactics", version: "2.0" },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ matrix: Z_UP_TO_Y_UP, mesh: 0 }],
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
          ...accessor(0, GL.float, count, "VEC3"),
          min: bound((a, b) => Math.min(a, b)),
          max: bound((a, b) => Math.max(a, b)),
        },
        accessor(1, GL.float, count, "VEC3"),
        { ...accessor(2, GL.uint8, count, "VEC4"), normalized: true },
        accessor(3, GL.uint32, indices.length, "SCALAR"),
      ],
      bufferViews: parts.map((part, i) => ({
        buffer: 0,
        byteOffset: offsets[i],
        byteLength: part.length,
        target: i === 3 ? GL.elementBuffer : GL.arrayBuffer,
      })),
      buffers: [{ byteLength: parts.reduce((sum, part) => sum + part.length, 0) }],
    };
    const text = Buffer.from(JSON.stringify(json));
    const padded = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, " ")]);
    const binary = Buffer.concat(parts);
    const total = 12 + 8 + padded.length + 8 + binary.length;
    return Buffer.concat([
      Buffer.from("glTF"),
      uint32(2, total, padded.length),
      Buffer.from("JSON"),
      padded,
      uint32(binary.length),
      Buffer.from("BIN\0"),
      binary,
    ]);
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
      block.pixels.set(channels(color), at * 4);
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
