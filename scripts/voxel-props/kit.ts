/**
 * The shared rule of every prop, so that they look like one world:
 * - one idea per object, read from afar: short trunks, big heads, roofs as tall as the walls;
 * - round for what grows, broken planes for stone, straight for what is built;
 * - three tones per material: light leans to yellow on top, shade leans to blue underneath. No outline;
 * - tones come in patches of two voxels or more, never as scattered dots;
 * - 24 voxels a cell, one voxel a sprite pixel, standing on z = 0.
 */
import type { Vector, VoxelColor, VoxelModel } from "../voxel-model.js";

/** From shade to light. */
export type Ramp = readonly [VoxelColor, VoxelColor, VoxelColor];

export function randomOf(seed: number): () => number {
  let state = seed * 2654435761;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** A steady number in [0, 1) for a place of the drawing. */
export function grain(a: number, b: number, c: number): number {
  const mixed = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return mixed - Math.floor(mixed);
}

/** A ball (`power` 2) or a cushion (more) of any proportions. */
export function blob(
  model: VoxelModel,
  centre: Vector,
  half: Vector,
  color: VoxelColor,
  power = 2,
): void {
  const range = (i: 0 | 1 | 2): [number, number] => [
    Math.floor(centre[i] - half[i]),
    Math.ceil(centre[i] + half[i]),
  ];
  const [x0, x1] = range(0);
  const [y0, y1] = range(1);
  const [z0, z1] = range(2);
  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) {
      for (let z = Math.max(0, z0); z <= z1; z++) {
        const distance =
          Math.abs((x + 0.5 - centre[0]) / half[0]) ** power +
          Math.abs((y + 0.5 - centre[1]) / half[1]) ** power +
          Math.abs((z + 0.5 - centre[2]) / half[2]) ** power;
        if (distance <= 1) {
          model.set(x, y, z, color);
        }
      }
    }
  }
}

/** A round post from one point to another, its radius going from `from` to `to`. */
export function limb(
  model: VoxelModel,
  start: Vector,
  end: Vector,
  from: number,
  to: number,
  color: VoxelColor,
): void {
  const steps = Math.ceil(
    Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2]) * 1.5,
  );
  for (let step = 0; step <= steps; step++) {
    const along = step / steps;
    const radius = from + (to - from) * along;
    blob(
      model,
      [
        start[0] + (end[0] - start[0]) * along,
        start[1] + (end[1] - start[1]) * along,
        start[2] + (end[2] - start[2]) * along,
      ],
      [radius, radius, Math.max(radius, 0.8)],
      color,
    );
  }
}

/** How much a voxel looks up: 1 on a flat top, 0 on a wall, −1 underneath. Null when hidden. */
export function upwardness(model: VoxelModel, x: number, y: number, z: number): number | null {
  let [nx, ny, nz] = [0, 0, 0];
  for (let dx = -2; dx <= 2; dx++) {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dz = -2; dz <= 2; dz++) {
        if (!model.has(x + dx, y + dy, z + dz)) {
          nx += dx;
          ny += dy;
          nz += dz;
        }
      }
    }
  }
  const length = Math.hypot(nx, ny, nz);
  return length < 3 ? null : nz / length;
}

export interface Shading {
  /** Above it, the light tone; below the second, the shade. */
  readonly light?: number;
  readonly shade?: number;
  /** How ragged the edge between two tones is. */
  readonly rough?: number;
  readonly seed?: number;
}

/** Paints the three tones on every voxel of `material`. */
export function shade(
  model: VoxelModel,
  material: VoxelColor,
  ramp: Ramp,
  { light = 0.6, shade: dark = -0.1, rough = 0.3, seed = 1 }: Shading = {},
): void {
  const tones: [Vector, VoxelColor][] = [];
  for (const position of model.positions()) {
    const [x, y, z] = position;
    if (model.colorAt(x, y, z) !== material) {
      continue;
    }
    const up = upwardness(model, x, y, z);
    const patch = (grain((x >> 1) + seed, y >> 1, z >> 1) - 0.5) * rough;
    const tone = up === null ? 0 : up + patch;
    tones.push([position, tone > light ? ramp[2] : tone < dark ? ramp[0] : ramp[1]]);
  }
  for (const [[x, y, z], color] of tones) {
    model.set(x, y, z, color);
  }
}

/**
 * Foliage: a round heart and smaller tufts all over it. Each tuft catches the light on top and
 * shades the next, which is what makes a tree of the games read as leaves without drawing any.
 */
export function foliage(
  model: VoxelModel,
  centre: Vector,
  half: Vector,
  material: VoxelColor,
  { tufts = 16, tuft = 6, seed = 1 } = {},
): void {
  const random = randomOf(seed);
  blob(
    model,
    centre,
    [half[0] - tuft * 0.45, half[1] - tuft * 0.45, half[2] - tuft * 0.45],
    material,
  );
  for (let i = 0; i < tufts; i++) {
    // Evenly spread over a sphere, then shaken.
    const height = 1 - (2 * (i + 0.5)) / tufts;
    const angle = i * 2.39996 + random() * 0.7;
    const ring = Math.sqrt(1 - height * height);
    const size = tuft * (0.8 + random() * 0.4);
    blob(
      model,
      [
        centre[0] + Math.cos(angle) * ring * (half[0] - size),
        centre[1] + Math.sin(angle) * ring * (half[1] - size),
        centre[2] + height * (half[2] - size * 0.8),
      ],
      [size, size, size * 0.85],
      material,
    );
  }
}

/** A trunk that widens at the foot, on a few roots. */
export function trunk(
  model: VoxelModel,
  height: number,
  radius: number,
  material: VoxelColor,
  { roots = 4, seed = 1, lean = [0, 0] as readonly [number, number] } = {},
): void {
  const random = randomOf(seed);
  limb(model, [0, 0, 0], [lean[0], lean[1], height], radius * 1.15, radius * 0.85, material);
  for (let i = 0; i < roots; i++) {
    const angle = ((i + random() * 0.5) * 2 * Math.PI) / roots;
    const reach = radius * (1.9 + random() * 0.6);
    limb(
      model,
      [0, 0, radius * 1.3],
      [Math.cos(angle) * reach, Math.sin(angle) * reach, 0.5],
      radius * 0.7,
      radius * 0.4,
      material,
    );
  }
}

/** Bark: a few long darker strips and the light on one tone out of three. */
export function paintBark(model: VoxelModel, material: VoxelColor, ramp: Ramp, seed = 1): void {
  model.paint((x, y, z) => {
    if (model.colorAt(x, y, z) !== material) {
      return null;
    }
    const strip = Math.round(((Math.atan2(y + 0.5, x + 0.5) + Math.PI) * 12) / Math.PI);
    const tone = grain(strip, z >> 3, seed);
    return tone < 0.3 ? ramp[0] : tone > 0.8 ? ramp[2] : ramp[1];
  });
}

/**
 * Stone: a block cut by a few flat planes. Each plane keeps one tone, light when it looks up and
 * dark when it leans in, so that the breaks read from afar.
 */
export function boulder(
  model: VoxelModel,
  centre: readonly [number, number],
  half: Vector,
  ramp: Ramp,
  { sides = 6, seed = 1, slope = 0.35, top = 0.25 } = {},
): void {
  const random = randomOf(seed);
  const turn = random() * Math.PI;
  const planes: { normal: Vector; at: number; color: VoxelColor }[] = [];
  const cut = (angle: number, lean: number, at: number, color: VoxelColor): void => {
    const flat = Math.sqrt(1 - lean * lean);
    planes.push({ normal: [Math.cos(angle) * flat, Math.sin(angle) * flat, lean], at, color });
  };
  for (let i = 0; i < sides; i++) {
    const angle = turn + ((i + random() * 0.55) * 2 * Math.PI) / sides;
    // A steep wall, and above it a shoulder that catches some light.
    cut(
      angle,
      slope * (0.4 + random() * 0.6),
      0.82 + random() * 0.12,
      i % 3 === 0 ? ramp[0] : ramp[1],
    );
    if (i % 2 === 0) {
      cut(
        angle + 0.4,
        0.62 + random() * 0.14,
        0.86 + random() * 0.1,
        i % 4 === 0 ? ramp[2] : ramp[1],
      );
    }
  }
  cut(turn + random() * 6, 1 - top * random() * 0.6, 0.9, ramp[2]);
  for (let x = Math.floor(centre[0] - half[0]); x <= centre[0] + half[0]; x++) {
    for (let y = Math.floor(centre[1] - half[1]); y <= centre[1] + half[1]; y++) {
      for (let z = 0; z <= half[2]; z++) {
        const [u, v, w] = [
          (x + 0.5 - centre[0]) / half[0],
          (y + 0.5 - centre[1]) / half[1],
          (z + 0.5) / half[2],
        ];
        let nearest = Number.NEGATIVE_INFINITY;
        let color = ramp[1];
        for (const plane of planes) {
          const past = u * plane.normal[0] + v * plane.normal[1] + w * plane.normal[2] - plane.at;
          if (past > nearest) {
            nearest = past;
            color = plane.color;
          }
        }
        if (nearest <= 0) {
          model.set(x, y, z, color);
        }
      }
    }
  }
}

export interface Prop {
  /** File name, and what a remark is kept under. */
  readonly id: string;
  readonly name: string;
  readonly family: string;
  readonly note: string;
  /** Cells it covers, and its height in the rules of the game. */
  readonly footprint: readonly [number, number];
  readonly height: number;
  /** World units the top moves in the wind; none for what stands still. */
  readonly wind?: number;
  /** Where a Pokemon goes; a prop stands in its way unless said otherwise. */
  readonly stand?: "inside" | "on" | "under";
  /** Drawings of a moving prop, shown one after the other. */
  readonly frames?: number;
  /** What changed since the first review: judged anew, at the top of the list. */
  readonly redone?: string;
  /** The place of the Adventure it was drawn for, and the block it is shown on. */
  readonly place?: string;
  readonly ground?: string;
  readonly build: (frame: number) => VoxelModel;
  /** What turns with the wind, drawn where it stands, around the middle of its own box. */
  readonly turning?: () => VoxelModel;
}
