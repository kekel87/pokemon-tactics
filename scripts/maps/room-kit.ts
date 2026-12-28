import { CROWD_GROUPS, VoxelPart } from "../../packages/view-core/src/voxel-parts.js";
/** What the rooms of the towns share: their walls, and the stands of the Gyms. */
import { type VoxelColor, VoxelModel } from "../voxel-model.js";
import { partOf } from "../voxel-parts.js";
import { blob, grain, type Prop } from "../voxel-props/kit.js";
import { WallSheet } from "../voxel-props/sheet.js";
import type { MapDrawing } from "./map-kit.js";

export const CELL = 24;
const WALL_THICK = 7;
/** How far the stands go behind the edge of the floor. */
export const STAND_DEPTH = 42;

export interface WallLook {
  readonly height: number;
  /** Top of the wall: what stays above the ground once it is down. */
  readonly cap: readonly VoxelColor[];
  /** `along`: voxels from the left end of the floor; negative past it. */
  readonly paint: (along: number, up: number) => VoxelColor;
}

/** A wall seen from the room. `corners`: voxels it goes on for past both ends of the floor. */
export function plainWall(cells: number, corners: number, look: WallLook): VoxelModel {
  const model = new VoxelModel();
  const half = (cells * CELL) / 2;
  const { height, cap, paint } = look;
  for (let x = -half - corners; x < half + corners; x++) {
    for (let z = 0; z < height; z++) {
      const color = cap[z - height + cap.length] ?? paint(x + half, z);
      model.box([x, 0, z], [x, WALL_THICK - 1, z], color);
    }
  }
  return model;
}

type Edge = "x-min" | "y-min" | "x-max" | "y-max";

export function roomWalls(
  mapId: string,
  keep: number,
  sides: Readonly<Record<Edge, readonly [id: string, name: string, build: () => VoxelModel]>>,
): Required<Pick<MapDrawing, "walls">>["walls"] {
  return Object.fromEntries(
    Object.entries(sides).map(([edge, [id, name, build]]) => {
      const prop: Prop = {
        id: `${mapId}-${id}`,
        name,
        family: "Murs",
        note: "",
        footprint: [1, 1],
        height: 3,
        build,
      };
      return [edge, { prop, keep, offset: 0 }];
    }),
  );
}

const SHIRTS: readonly VoxelColor[] = ["#e2504a", "#f2c14e", "#5fb6e8", "#7ccf7a", "#b48be0"];
const HAIRS: readonly VoxelColor[] = ["#5a3a2a", "#2f2c3a", "#c98a3c", "#a4482f", "#e0c070"];
const SKINS: readonly VoxelColor[] = ["#f6cfa8", "#d99f6f", "#8f5d3d"];

/** One seated person, 9 voxels wide. */
function spectator(model: VoxelModel, x: number, y: number, z: number, seed: number): void {
  const ink = "#35405a";
  const pick = (list: readonly VoxelColor[], salt: number): VoxelColor =>
    list[Math.floor(grain(seed, salt, 5) * list.length)] ?? ink;
  const group = VoxelPart.Crowd + (seed % CROWD_GROUPS);
  const shirt = partOf(pick(SHIRTS, 1), group);
  const skin = partOf(pick(SKINS, 3), group);
  const eye = partOf(ink, group);
  model.box([x - 4, y - 2, z], [x + 3, y + 2, z + 7], shirt);
  model.box([x - 4, y - 5, z], [x + 3, y - 3, z + 2], eye);
  blob(model, [x, y, z + 12], [4.4, 4, 4.6], partOf(pick(HAIRS, 2), group));
  model.box([x - 3, y - 4, z + 9], [x + 2, y - 3, z + 13], skin);
  model.box([x - 2, y - 4, z + 11], [x - 2, y - 4, z + 11], eye);
  model.box([x + 1, y - 4, z + 11], [x + 1, y - 4, z + 11], eye);
  if (grain(seed, 7, 1) > 0.7) {
    // Arms up.
    model.box([x - 6, y - 1, z + 5], [x - 5, y, z + 15], shirt);
    model.box([x + 4, y - 1, z + 5], [x + 5, y, z + 15], shirt);
  }
}

export interface StandLook {
  /** The painted parapet in front of the first row, 15 voxels high. */
  readonly parapet: (along: number, up: number) => VoxelColor;
  readonly step: readonly [side: VoxelColor, top: VoxelColor];
  readonly seat: readonly [seat: VoxelColor, back: VoxelColor];
  /** The wall behind the last row, with its own cap. */
  readonly wall: WallLook;
}

/** Three rows of seats, their crowd and the wall behind them. */
export function stand(cells: number, look: StandLook, seed: number): VoxelModel {
  const model = new VoxelModel();
  const length = cells * CELL;
  const half = length / 2;
  const { parapet, step, seat, wall } = look;
  model.box([-half, 1, 0], [half - 1, 3, 14], step[0]);
  new WallSheet(model, 0).rect(-half, 0, length, 15, parapet);
  for (const [row, top] of [12, 22, 32].entries()) {
    const y = 4 + row * 12;
    model.box([-half, y, 0], [half - 1, y + 11, top - 2], step[0]);
    model.box([-half, y, top - 1], [half - 1, y + 11, top - 1], step[1]);
    for (let slot = 0; slot < length / 14 - 1; slot++) {
      const x = Math.round(-half + 14 + slot * 14 + (row % 2) * 5);
      if (x > half - 7) {
        continue;
      }
      // Two stairways, left empty.
      if (Math.abs(Math.abs(x) - half / 2) < 9) {
        model.box([x - 5, y, top], [x + 4, y + 5, top + 3], step[1]);
        continue;
      }
      model.box([x - 5, y + 7, top], [x + 4, y + 10, top + 3], seat[0]);
      model.box([x - 5, y + 10, top], [x + 4, y + 11, top + 8], seat[1]);
      if (grain(slot, row, seed) > 0.32) {
        spectator(model, x, y + 7, top + 3, seed * 100 + row * 40 + slot);
      }
    }
  }
  const { height, cap, paint } = wall;
  for (let x = -half - WALL_THICK; x < half + WALL_THICK; x++) {
    for (let z = 0; z < height; z++) {
      const color = cap[z - height + cap.length] ?? paint(x + half, z);
      model.box([x, 40, z], [x, STAND_DEPTH - 1, z], color);
    }
  }
  return model;
}
