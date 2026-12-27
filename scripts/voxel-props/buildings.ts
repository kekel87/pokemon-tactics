import { type VoxelColor, VoxelModel } from "../voxel-model.js";
import { grain, type Prop } from "./kit.js";

type Side = "front" | "back" | "left" | "right";

/** Draws on one wall of a box as on a sheet: `u` along the wall from its middle, `z` up. */
function onWall(
  model: VoxelModel,
  side: Side,
  [halfWidth, halfDepth]: readonly [number, number],
  draw: (put: (u: number, z: number, out: number, color: VoxelColor | null) => void) => void,
): void {
  draw((u, z, out, color) => {
    const position = {
      front: [u, -halfDepth - out],
      back: [-u - 1, halfDepth - 1 + out],
      left: [-halfWidth - out, -u - 1],
      right: [halfWidth - 1 + out, u],
    }[side] as [number, number];
    if (color === null) {
      model.remove(position[0], position[1], z);
    } else {
      model.set(position[0], position[1], z, color);
    }
  });
}

/** A framed window, its glass set one voxel back and lit from the upper corner. */
function windowOn(
  model: VoxelModel,
  side: Side,
  half: readonly [number, number],
  at: readonly [number, number],
  size: readonly [number, number],
  frame: VoxelColor,
  glass: readonly [VoxelColor, VoxelColor],
): void {
  onWall(model, side, half, (put) => {
    for (let u = -1; u <= size[0]; u++) {
      for (let z = -1; z <= size[1]; z++) {
        const isFrame = u < 0 || z < 0 || u === size[0] || z === size[1];
        const isBar = u === Math.floor(size[0] / 2) && size[0] > 6;
        const [across, up] = [at[0] + u, at[1] + z];
        if (isFrame) {
          put(across, up, 1, frame);
        } else {
          put(
            across,
            up,
            0,
            isBar ? frame : u + (size[1] - z) < size[1] * 0.9 ? glass[1] : glass[0],
          );
        }
      }
    }
  });
}

/** Rows of tiles following a slope: one row in two is a voxel lower, its edge in the shade. */
function gable(
  model: VoxelModel,
  [halfWidth, halfDepth]: readonly [number, number],
  bottom: number,
  height: number,
  [dark, base, light]: readonly [VoxelColor, VoxelColor, VoxelColor],
  wall: VoxelColor,
): void {
  const eave = 5;
  for (let y = -halfDepth - eave; y < halfDepth + eave; y++) {
    const away = Math.abs(y + 0.5) / (halfDepth + eave);
    // Slightly bent, flatter at the eave: softer than a plain triangle.
    const top = bottom - 4 + Math.round((height + 4) * (1 - away) ** 0.88);
    for (let x = -halfWidth - 3; x < halfWidth + 3; x++) {
      const isGableWall = x >= -halfWidth && x < halfWidth && Math.abs(y + 0.5) < halfDepth;
      for (let z = bottom - 4; z <= top; z++) {
        const isRoof = z > top - 4;
        if (isRoof) {
          const row = Math.floor((halfDepth + eave - Math.abs(y + 0.5)) / 5);
          const inRow = Math.floor(halfDepth + eave - Math.abs(y + 0.5)) % 5;
          const tile = (x + (row % 2) * 4 + 400) % 8;
          const color = inRow === 0 || tile === 0 ? dark : inRow === 4 ? light : base;
          model.set(x, y, z, x < -halfWidth - 1 || x > halfWidth ? light : color);
        } else if (isGableWall && z >= bottom) {
          model.set(x, y, z, wall);
        }
      }
    }
  }
  // The ridge.
  model.box(
    [-halfWidth - 3, -2, bottom + height - 2],
    [halfWidth + 2, 1, bottom + height + 1],
    dark,
  );
}

/** The house of any small town: plaster on a stone foot, wooden corners, a big coloured roof. */
function house(roof: readonly [VoxelColor, VoxelColor, VoxelColor]): VoxelModel {
  const model = new VoxelModel();
  const half = [29, 25] as const;
  const [w, d] = half;
  const wallTop = 34;
  const [plaster, plasterShade] = ["#f3e6c8", "#dcc8a4"] as const;
  const [stone, stoneLight] = ["#8a8f98", "#a7adb2"] as const;
  const [beam, beamDark] = ["#8a5636", "#6b4029"] as const;
  model.box([-w, -d, 0], [w - 1, d - 1, wallTop], plaster);
  gable(model, half, wallTop, 34, roof, plaster);
  model.paint((x, y, z) => {
    const isWall = model.colorAt(x, y, z) === plaster;
    if (!isWall) {
      return null;
    }
    if (z < 7) {
      const row = z >> 2;
      return grain(((x + y + row * 3) >> 3) + 50, row, 2) > 0.55 ? stoneLight : stone;
    }
    const onFront = y === -d || y === d - 1;
    const onSide = x === -w || x === w - 1;
    const isCorner = (x < -w + 4 || x >= w - 4) && (y < -d + 4 || y >= d - 4);
    if (isCorner && z <= wallTop) {
      return beam;
    }
    if ((onFront || onSide) && (z === 7 || z === 8 || (z >= wallTop - 2 && z <= wallTop))) {
      return z === 7 ? beamDark : beam;
    }
    if (onSide && z > wallTop && Math.abs(y + 0.5) < 2) {
      return beam;
    }
    return z > wallTop - 6 && z < wallTop - 2 ? plasterShade : null;
  });
  const glass = ["#6fb7de", "#c9ecfb"] as const;
  for (const side of ["left", "right"] as const) {
    windowOn(model, side, half, [-6, 15], [12, 10], "#fff7e2", glass);
    windowOn(model, side, half, [-4, 41], [8, 8], "#fff7e2", glass);
  }
  windowOn(model, "back", half, [-18, 15], [12, 10], "#fff7e2", glass);
  windowOn(model, "back", half, [6, 15], [12, 10], "#fff7e2", glass);
  windowOn(model, "front", half, [8, 15], [12, 10], "#fff7e2", glass);
  // A flower box under the front window.
  model.box([6, -d - 3, 10], [21, -d - 1, 12], beam);
  for (let x = 6; x <= 21; x++) {
    model.set(x, -d - 2, 13, "#3f9a45");
    if (x % 3 !== 0) {
      model.set(x, -d - 2, 14, x % 2 === 0 ? "#ff6b6b" : "#ffd75e");
    }
  }
  // A door a trainer walks through, wider than it should be.
  onWall(model, "front", half, (put) => {
    for (let u = -18; u < -2; u++) {
      for (let z = 0; z < 25; z++) {
        const arch = z > 18 ? Math.abs(u + 10.5) + (z - 18) * 1.1 > 9 : false;
        if (arch) {
          continue;
        }
        const isFrame = u < -16 || u >= -4 || z > 21;
        put(u, z, isFrame ? 1 : 0, isFrame ? beam : (u + 40) % 4 === 0 ? "#a5502f" : "#c96a3c");
      }
    }
    put(-6, 11, 1, "#ffd75e");
    put(-6, 12, 1, "#ffd75e");
  });
  model.box([-19, -d - 5, 0], [-2, -d - 1, 1], stoneLight);
  // The chimney.
  model.box([13, 6, wallTop + 14], [20, 13, wallTop + 38], "#b5654a");
  model.paint((x, y, z) =>
    model.colorAt(x, y, z) === "#b5654a" && (z % 4 === 0 || (x + y + (z >> 2) * 2) % 5 === 0)
      ? "#94503c"
      : null,
  );
  model.box([12, 5, wallTop + 37], [21, 14, wallTop + 39], stoneLight);
  return model;
}

export const BUILDINGS: readonly Prop[] = [
  {
    id: "maison-rouge",
    name: "Maison de village",
    family: "Bâtiments",
    note: "Un toit aussi haut que les murs, une porte trop large : la maison d'un premier village.",
    footprint: [3, 3],
    height: 3,
    build: () => house(["#a8363a", "#d6504a", "#f07f63"]),
  },
];
