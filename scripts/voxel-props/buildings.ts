import { type VoxelColor, VoxelModel } from "../voxel-model.js";
import { homeGlass } from "../voxel-parts.js";
import { blob, boulder, grain, limb, type Prop } from "./kit.js";

type Tones = readonly [VoxelColor, VoxelColor, VoxelColor];
const GLASS = ["#6fb7de", "#c9ecfb"] as const;
const WHITE: VoxelColor = "#f7f3ea";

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
  const panes = homeGlass(glass, at[0], at[1], side.length);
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
            isBar ? frame : u + (size[1] - z) < size[1] * 0.9 ? panes[1] : panes[0],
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
  [dark, base, light]: Tones,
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

/** A door a trainer walks through, wider than it should be; `centre` along the front wall. */
function arched(model: VoxelModel, half: readonly [number, number], centre: number): void {
  onWall(model, "front", half, (put) => {
    for (let u = -8; u < 8; u++) {
      for (let z = 0; z < 25; z++) {
        if (z > 18 && Math.abs(u + 0.5) + (z - 18) * 1.1 > 9) {
          continue;
        }
        const isFrame = u < -6 || u >= 6 || z > 21;
        const plank = (u + 40) % 4 === 0 ? "#a5502f" : "#c96a3c";
        put(centre + u, z, isFrame ? 1 : 0, isFrame ? "#8a5636" : plank);
      }
    }
    put(centre + 4, 11, 1, "#ffd75e");
    put(centre + 4, 12, 1, "#ffd75e");
  });
}

/** The house of any small town: plaster on a stone foot, wooden corners, a big coloured roof. */
function house(
  roof: Tones,
  [plaster, plasterShade]: readonly [VoxelColor, VoxelColor] = ["#f3e6c8", "#dcc8a4"],
): VoxelModel {
  const model = new VoxelModel();
  const half = [29, 25] as const;
  const [w, d] = half;
  const wallTop = 34;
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
  for (const side of ["left", "right"] as const) {
    windowOn(model, side, half, [-6, 15], [12, 10], "#fff7e2", GLASS);
    windowOn(model, side, half, [-4, 41], [8, 8], "#fff7e2", GLASS);
  }
  windowOn(model, "back", half, [-18, 15], [12, 10], "#fff7e2", GLASS);
  windowOn(model, "back", half, [6, 15], [12, 10], "#fff7e2", GLASS);
  windowOn(model, "front", half, [8, 15], [12, 10], "#fff7e2", GLASS);
  // A flower box under the front window.
  model.box([6, -d - 3, 10], [21, -d - 1, 12], beam);
  for (let x = 6; x <= 21; x++) {
    model.set(x, -d - 2, 13, "#3f9a45");
    if (x % 3 !== 0) {
      model.set(x, -d - 2, 14, x % 2 === 0 ? "#ff6b6b" : "#ffd75e");
    }
  }
  arched(model, half, -10);
  model.box([-19, -d - 5, 0], [-2, -d - 1, 1], stoneLight);
  // The chimney.
  model.chimney([17, 10, wallTop + 40]);
  model.box([13, 6, wallTop + 14], [20, 13, wallTop + 38], "#b5654a");
  model.paint((x, y, z) =>
    model.colorAt(x, y, z) === "#b5654a" && (z % 4 === 0 || (x + y + (z >> 2) * 2) % 5 === 0)
      ? "#94503c"
      : null,
  );
  model.box([12, 5, wallTop + 37], [21, 14, wallTop + 39], stoneLight);
  return model;
}

/** Narrow and tall: a stone shop floor, and above it a timbered storey that juts out. */
function townHouse(roof: Tones): VoxelModel {
  const model = new VoxelModel();
  const low = [21, 21] as const;
  const high = [24, 24] as const;
  const plaster: VoxelColor = "#f3e6c8";
  model.box([-21, -21, 0], [20, 20, 29], "#a7adb2");
  model.paint((x, y, z) => {
    const row = z >> 2;
    const isJoint = z % 4 === 0 || (x + y + row * 5 + 200) % 9 === 0;
    return isJoint
      ? "#8a8f98"
      : grain(((x + y + row * 5 + 200) / 9) | 0, row, 6) > 0.7
        ? "#c4c9ca"
        : null;
  });
  model.box([-24, -24, 30], [23, 23, 58], plaster);
  gable(model, high, 58, 30, roof, plaster);
  model.paint((x, y, z) => {
    if (model.colorAt(x, y, z) !== plaster) {
      return null;
    }
    const along = Math.abs(y + 0.5) > 23 ? x : y;
    const isFrame = z < 33 || (z > 55 && z < 59) || Math.abs(along + 0.5) > 21;
    const isPost = Math.abs(Math.abs(along + 0.5) - 1) < 1.2 && z < 60;
    // Braces: the crossed timbers one knows such a house by.
    const isBrace = z > 32 && z < 44 && Math.abs(Math.abs(along + 0.5) - 20 + (z - 33)) < 1.6;
    return isFrame || isPost || isBrace ? "#7d4a30" : null;
  });
  arched(model, low, -8);
  windowOn(model, "front", low, [6, 11], [9, 10], "#fff7e2", GLASS);
  for (const side of ["front", "back", "left", "right"] as const) {
    windowOn(model, side, high, [-14, 44], [8, 9], "#fff7e2", GLASS);
    windowOn(model, side, high, [6, 44], [8, 9], "#fff7e2", GLASS);
  }
  // A sign hung over the street.
  model.box([18, -31, 29], [19, -25, 30], "#6b4029");
  model.box([18, -31, 20], [19, -26, 27], roof[1]);
  model.box([17, -30, 22], [20, -27, 25], "#ffd75e");
  model.box([8, 6, 74], [14, 12, 92], "#b5654a");
  model.box([7, 5, 91], [15, 13, 93], "#a7adb2");
  return model;
}

/** Low walls lost under a thick straw roof, rounded like a loaf. */
function thatchedHouse(): VoxelModel {
  const model = new VoxelModel();
  const half = [27, 22] as const;
  const wall: VoxelColor = "#f3e6c8";
  model.box([-27, -22, 0], [26, 21, 30], wall);
  model.paint((x, y, z) =>
    z < 6
      ? grain((x + y + 100) >> 2, z >> 1, 8) > 0.5
        ? "#a7adb2"
        : "#8a8f98"
      : (Math.abs(x + 0.5) > 24 && Math.abs(y + 0.5) > 19) || z === 6
        ? "#8a5636"
        : null,
  );
  arched(model, half, -8);
  for (const side of ["left", "right"] as const) {
    windowOn(model, side, half, [-5, 11], [10, 8], "#8a5636", GLASS);
  }
  windowOn(model, "front", half, [7, 11], [11, 8], "#8a5636", GLASS);
  windowOn(model, "back", half, [-6, 11], [11, 8], "#8a5636", GLASS);
  for (let x = -34; x < 34; x++) {
    for (let y = -30; y < 30; y++) {
      const away = (Math.abs(x + 0.5) / 34) ** 4 + (Math.abs(y + 0.5) / 30) ** 2;
      if (away > 1) {
        continue;
      }
      const top = 26 + Math.round(32 * (1 - away) ** 0.6);
      // The eave lifts over the door.
      const lift = y < -20 ? Math.max(0, 7 - Math.abs(x + 8) * 0.45) : 0;
      for (let z = Math.max(24 + Math.round(lift), top - 7); z <= top; z++) {
        const layer = (z + Math.floor(grain(x >> 1, y >> 1, 4) * 2.5)) % 9;
        model.set(
          x,
          y,
          z,
          layer < 2 ? "#a8803a" : grain(x >> 1, y >> 2, z >> 2) > 0.72 ? "#f0d587" : "#d9b25a",
        );
      }
    }
  }
  // A plaited ridge.
  for (let x = -24; x < 24; x++) {
    const top = 27 + Math.round(32 * (1 - (Math.abs(x + 0.5) / 34) ** 4) ** 0.6);
    model.box([x, -3, top - 1], [x, 2, top], (x + 48) % 6 < 3 ? "#8a6128" : "#b98f42");
  }
  model.box([-26, -26, 0], [-20, -24, 5], "#8a5636");
  for (let x = -26; x <= -20; x++) {
    model.box([x, -26, 6], [x, -24, x % 2 === 0 ? 8 : 7], x % 3 === 0 ? "#ff6b6b" : "#3f9a45");
  }
  return model;
}

/** Two whitewashed cubes, a terrace and a striped awning: the hot towns by the sea. */
function terraceHouse(): VoxelModel {
  const model = new VoxelModel();
  const half = [30, 24] as const;
  const clay: VoxelColor = "#f0d9b5";
  model.box([-30, -24, 0], [29, 23, 32], clay);
  model.box([-30, -24, 33], [29, 23, 36], "#fbeed2");
  model.box([-27, -21, 34], [26, 20, 36], "#000001");
  for (const [x, y, z] of model.positions()) {
    if (model.colorAt(x, y, z) === "#000001") {
      model.remove(x, y, z);
    }
  }
  model.box([-27, -21, 33], [26, 20, 33], "#c9825a");
  const upper = [14, 17] as const;
  const shift = 13;
  const hut = new VoxelModel();
  hut.box([-14, -17, 34], [13, 16, 58], clay);
  hut.box([-15, -18, 59], [14, 17, 61], "#c9825a");
  windowOn(hut, "front", upper, [-6, 42], [11, 9], "#3f7f9a", GLASS);
  windowOn(hut, "right", upper, [-5, 42], [10, 9], "#3f7f9a", GLASS);
  windowOn(hut, "back", upper, [-6, 42], [11, 9], "#3f7f9a", GLASS);
  for (const [x, y, z] of hut.positions()) {
    model.set(x + shift, y + 3, z, hut.colorAt(x, y, z) ?? clay);
  }
  model.paint((x, y, z) =>
    model.colorAt(x, y, z) === clay && z < 5
      ? "#c9825a"
      : model.colorAt(x, y, z) === clay && grain((x + y) >> 2, z >> 2, 3) > 0.86
        ? "#dfc297"
        : null,
  );
  arched(model, half, -10);
  for (const side of ["left", "right"] as const) {
    windowOn(model, side, half, [-15, 13], [10, 10], "#3f7f9a", GLASS);
    windowOn(model, side, half, [5, 13], [10, 10], "#3f7f9a", GLASS);
  }
  windowOn(model, "front", half, [8, 12], [13, 10], "#3f7f9a", GLASS);
  // Beam ends under the terrace, then the awning.
  for (let x = -26; x < 28; x += 8) {
    model.box([x, -27, 29], [x + 1, -25, 30], "#8a5636");
  }
  for (let y = 0; y < 9; y++) {
    for (let x = -21; x < 1; x++) {
      const color = Math.floor((x + 21) / 4) % 2 === 0 ? "#e2604a" : WHITE;
      model.box([x, -25 - y, 27 - (y >> 1)], [x, -25 - y, 28 - (y >> 1)], color);
    }
  }
  // Pots on the terrace.
  for (const x of [-24, -14]) {
    blob(model, [x, -14, 36], [3, 3, 3], "#b5522f");
    blob(model, [x, -14, 41], [4, 4, 4], "#3f9a45");
    blob(model, [x - 1, -15, 43], [2, 2, 2], "#74c24a");
  }
  return model;
}

/** A box whose four upright edges are rounded by `round`. */
function roundedBox(
  model: VoxelModel,
  [halfWidth, halfDepth]: readonly [number, number],
  [bottom, top]: readonly [number, number],
  round: number,
  color: VoxelColor,
): void {
  for (let x = -halfWidth; x < halfWidth; x++) {
    for (let y = -halfDepth; y < halfDepth; y++) {
      const u = Math.max(0, Math.abs(x + 0.5) - (halfWidth - round));
      const v = Math.max(0, Math.abs(y + 0.5) - (halfDepth - round));
      if (Math.hypot(u, v) <= round) {
        model.box([x, y, bottom], [x, y, top], color);
      }
    }
  }
}

/** A capture ball seen flat: two halves, a belt and a button. */
function ballOn(
  model: VoxelModel,
  half: readonly [number, number],
  [centre, height]: readonly [number, number],
  radius: number,
  color: VoxelColor,
): void {
  onWall(model, "front", half, (put) => {
    for (let u = -radius; u < radius; u++) {
      for (let z = -radius; z < radius; z++) {
        const far = Math.hypot(u + 0.5, z + 0.5);
        if (far > radius) {
          continue;
        }
        const button = far < radius * 0.22 ? WHITE : far < radius * 0.42 ? "#3b4252" : null;
        const belt = Math.abs(z + 0.5) < 1 ? "#3b4252" : null;
        const rim = far > radius - 1 ? "#3b4252" : null;
        put(centre + u, height + z, 1, button ?? belt ?? rim ?? (z > 0 ? color : WHITE));
      }
    }
  });
}

/** Sliding glass doors under a lit frame, with a mat in front. */
function glassDoors(model: VoxelModel, half: readonly [number, number], mat: VoxelColor): void {
  onWall(model, "front", half, (put) => {
    for (let u = -11; u < 11; u++) {
      for (let z = 0; z < 23; z++) {
        const isFrame = u < -9 || u >= 9 || z > 20;
        const isJoint = u === -1 || u === 0;
        const shine = u + z > 8 && u + z < 14 ? GLASS[1] : GLASS[0];
        put(u, z, isFrame ? 1 : 0, isFrame ? WHITE : isJoint ? "#4d7f9e" : shine);
      }
    }
  });
  model.box([-10, -half[1] - 6, 0], [9, -half[1] - 1, 0], mat);
}

/** The two public houses of every town: same body, a roof that swells, and their own sign. */
function publicHouse(roof: Tones, sign: "care" | "shop"): VoxelModel {
  const model = new VoxelModel();
  const half = [32, 26] as const;
  roundedBox(model, half, [0, 32], 5, WHITE);
  model.paint((x, y, z) => {
    if (model.colorAt(x, y, z) !== WHITE) {
      return null;
    }
    return z < 5 ? "#8a8f98" : z < 7 ? "#c7ccd0" : z > 28 ? "#d9d4c8" : null;
  });
  // The roof: a cushion, lighter on top, with a pale rim.
  for (let step = 0; step <= 15; step++) {
    const inset = Math.round(9 * (1 - Math.sqrt(1 - (step / 16) ** 2)) + (step > 12 ? 5 : 0));
    const color = step < 2 ? roof[2] : step % 5 === 0 ? roof[0] : roof[1];
    roundedBox(model, [half[0] + 3 - inset, half[1] + 3 - inset], [32 + step, 32 + step], 7, color);
  }
  roundedBox(model, [half[0] - 14, half[1] - 13], [47, 50], 4, WHITE);
  roundedBox(model, [half[0] - 16, half[1] - 15], [51, 51], 3, roof[2]);
  glassDoors(model, half, roof[1]);
  for (const side of ["left", "right"] as const) {
    windowOn(model, side, half, [-15, 12], [12, 11], "#d9d4c8", GLASS);
    windowOn(model, side, half, [4, 12], [12, 11], "#d9d4c8", GLASS);
  }
  for (const at of [-27, 16]) {
    windowOn(model, "front", half, [at, 12], [11, 10], "#d9d4c8", GLASS);
    windowOn(model, "back", half, [at, 12], [11, 10], "#d9d4c8", GLASS);
  }
  // The porch and its sign, high enough to be read over a Pokemon.
  model.box([-14, -half[1] - 6, 24], [13, -half[1] - 1, 26], roof[1]);
  model.box([-14, -half[1] - 6, 27], [13, -half[1] - 1, 27], roof[2]);
  const front = [half[0], half[1] + 4] as const;
  if (sign === "care") {
    model.box([-10, -front[1], 30], [9, -front[1] + 6, 46], roof[1]);
    ballOn(model, front, [0, 38], 8, "#e2403a");
  } else {
    model.box([-17, -front[1], 30], [16, -front[1] + 6, 43], WHITE);
    onWall(model, "front", front, (put) => {
      const letters = [
        "#...#.##..###.###",
        "##.##.#.#.#.#..#.",
        "#.#.#.###.##...#.",
        "#...#.#.#.#.#..#.",
      ];
      for (const [row, line] of letters.entries()) {
        for (const [column, cell] of [...line].entries()) {
          if (cell === "#") {
            for (const [du, dz] of [
              [0, 0],
              [0, 1],
            ] as const) {
              put(-14 + Math.round(column * 1.7) + du, 40 - row * 2 - dz, 1, roof[0]);
            }
          }
        }
      }
    });
  }
  return model;
}

/** Of a gym, from its middle (0) to its rim (1). */
const domeHeight = (away: number): number => Math.round(15 * Math.sqrt(1 - away ** 2));

type GymKind = "rock" | "water" | "electric";

/**
 * A round hall under a wide coloured dome, glass doors and the Ball above them. The body never
 * changes: the colour and what grows on the roof tell the type.
 */
function gym(accent: Tones, kind: GymKind): VoxelModel {
  const model = new VoxelModel();
  const [w, d] = [42, 31];
  roundedBox(model, [w + 3, d + 3], [0, 2], 12, "#a7adb2");
  roundedBox(model, [w, d], [3, 30], 11, WHITE);
  model.paint((x, y, z) => {
    if (model.colorAt(x, y, z) !== WHITE) {
      return null;
    }
    const isPillar = (Math.abs(x + 0.5) + 2) % 14 < 3;
    return z < 7
      ? "#6d727c"
      : z > 25
        ? accent[1]
        : z === 25
          ? accent[0]
          : isPillar
            ? "#d5d6d2"
            : z > 13 && z < 21
              ? x + z - y > 4 && (x + z - y + 600) % 17 < 5
                ? GLASS[1]
                : GLASS[0]
              : null;
  });
  // The dome: two rings and a pale crown.
  for (let x = -w - 2; x < w + 2; x++) {
    for (let y = -d - 2; y < d + 2; y++) {
      const square =
        ((Math.abs(x + 0.5) / (w + 2)) ** 3.4 + (Math.abs(y + 0.5) / (d + 2)) ** 3.4) ** (1 / 3.4);
      if (square > 1) {
        continue;
      }
      const top = 31 + domeHeight(square);
      const isJoint = Math.abs(square - 0.62) < 0.03 || Math.abs(square - 0.3) < 0.03;
      const color =
        square < 0.27 ? WHITE : isJoint ? accent[0] : square < 0.62 ? accent[2] : accent[1];
      model.box([x, y, 31], [x, y, top], color);
    }
  }
  // The gatehouse in front, tall enough for the sign.
  const front = [15, d + 5] as const;
  model.box([-15, -d - 5, 0], [14, -d + 8, 40], WHITE);
  model.box([-16, -d - 6, 41], [15, -d + 9, 43], accent[0]);
  model.box([-15, -d - 5, 0], [-13, -d - 4, 40], accent[1]);
  model.box([12, -d - 5, 0], [14, -d - 4, 40], accent[1]);
  glassDoors(model, front, accent[1]);
  ballOn(model, front, [0, 32], 7, accent[1]);
  if (kind === "rock") {
    for (const [x, y, size, seed] of [
      [-24, -4, 12, 5],
      [24, 6, 14, 9],
      [-6, 16, 10, 14],
      [30, -15, 8, 19],
    ] as const) {
      const stone = new VoxelModel();
      boulder(stone, [0, 0], [size, size, size * 1.7], ["#6b5a4c", "#94806a", "#c9b494"], { seed });
      for (const [u, v, t] of stone.positions()) {
        model.set(x + u, y + v, 36 + t, stone.colorAt(u, v, t) ?? WHITE);
      }
    }
  } else if (kind === "water") {
    // Water runs from the crown to the rim on both sides, into two basins.
    for (const side of [-1, 1]) {
      for (let x = 12; x < w + 8; x++) {
        for (let y = -5; y < 5; y++) {
          const square = Math.min(1, (x + 0.5) / (w + 2));
          const z = x < w + 2 ? 32 + domeHeight(square) : 31;
          const color = (x * 2 + y * 5 + 100) % 11 < 3 ? "#e6faff" : "#8fd0f0";
          if (x < w + 2) {
            model.set(side < 0 ? -x - 1 : x, y, z, color);
          } else if (x < w + 4) {
            model.box([side < 0 ? -x - 1 : x, y, 3], [side < 0 ? -x - 1 : x, y, 32], color);
          }
        }
      }
    }
    blob(model, [0, 0, 46], [12, 10, 3], "#8fd0f0");
    blob(model, [0, 0, 51], [3, 3, 8], "#e6faff");
  } else {
    // A mast with its two coils, and a bolt on top.
    for (const x of [-26, 26]) {
      limb(model, [x, 0, 40], [x, 0, 66], 2.4, 2, "#6d727c");
      for (const z of [50, 55, 60]) {
        blob(model, [x, 0, z], [5, 5, 1.4], accent[2]);
      }
      blob(model, [x, 0, 68], [4, 4, 4], "#fff8d8");
    }
    const bolt = [
      "...###",
      "..###.",
      ".###..",
      "######",
      "..###.",
      ".###..",
      ".##...",
      "##....",
      "#.....",
    ];
    for (const [row, line] of bolt.entries()) {
      for (const [column, cell] of [...line].entries()) {
        if (cell === "#") {
          const [x, z] = [(column - 3) * 4, 82 - row * 4];
          model.box([x, -2, z], [x + 3, 1, z + 3], row < 3 ? "#fff2a8" : "#ffd75e");
        }
      }
    }
  }
  return model;
}

/** A round tower tapering up; `paint` gives the wall its bands. */
function tower(
  model: VoxelModel,
  [bottom, top]: readonly [number, number],
  [from, to]: readonly [number, number],
  paint: (z: number, angle: number) => VoxelColor,
): void {
  for (let z = bottom; z < top; z++) {
    const slope = (to - from) / (top - bottom);
    const exact = from + slope * (z - bottom);
    // A wall that barely leans steps in by whole rings: a lone voxel here and there would be noise.
    const radius = Math.abs(slope) < 0.3 ? Math.round(exact / 2) * 2 + 0.3 : exact;
    for (let x = -Math.ceil(radius); x < radius; x++) {
      for (let y = -Math.ceil(radius); y < radius; y++) {
        if (Math.hypot(x + 0.5, y + 0.5) <= radius) {
          model.set(x, y, z, paint(z, Math.atan2(y + 0.5, x + 0.5)));
        }
      }
    }
  }
}

/** The small light at the end of a pier: a striped drum, a gallery and its lantern. */
function harbourLight(): VoxelModel {
  const model = new VoxelModel();
  tower(model, [0, 5], [11.5, 11.5], (z) => (z === 4 ? "#a7adb2" : "#8a8f98"));
  tower(model, [5, 35], [8.4, 6.4], (z) =>
    Math.floor((z - 5) / 10) % 2 === 0 ? WHITE : "#d6504a",
  );
  tower(model, [35, 37], [9.4, 9.4], () => "#6d727c");
  tower(model, [37, 46], [4.6, 4.6], (z, angle) =>
    Math.floor(((angle + Math.PI) * 4) / Math.PI) % 2 === 0 && (z < 39 || z > 43)
      ? "#6d727c"
      : z > 39 && z < 44
        ? "#fff8d8"
        : "#ffd75e",
  );
  tower(model, [46, 53], [7, 1], (z) => (z < 48 ? "#f07f63" : "#a8363a"));
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6;
    const [x, y] = [
      Math.round(Math.cos(angle) * 8.4 - 0.5),
      Math.round(Math.sin(angle) * 8.4 - 0.5),
    ];
    model.box([x, y, 37], [x, y, 39], WHITE);
  }
  model.box([-4, -11, 5], [3, -7, 17], "#8a5636");
  model.box([-3, -11, 5], [2, -11, 15], "#c96a3c");
  model.set(1, -12, 10, "#ffd75e");
  return model;
}

/** A plaster tower and its axle; the sails turn on their own. */
function windmill(): VoxelModel {
  const model = new VoxelModel();
  tower(model, [0, 10], [22, 21], (z) => (z % 5 === 0 ? "#6d727c" : "#9a9fa6"));
  tower(model, [10, 62], [19, 13], (z) =>
    z === 10 || z === 34 || z === 35 ? "#8a5636" : "#f3e6c8",
  );
  tower(model, [62, 82], [17, 2], (z) =>
    z % 5 === 0 ? "#3a5f8f" : z % 5 === 4 ? "#86b6df" : "#4f83bb",
  );
  model.box([-7, -23, 0], [6, -17, 23], "#8a5636");
  model.box([-5, -23, 0], [4, -23, 20], "#c96a3c");
  model.set(3, -24, 10, "#ffd75e");
  model.box([-4, -17, 40], [3, -13, 49], "#fff7e2");
  model.box([-3, -17, 41], [2, -17, 48], "#6fb7de");
  limb(model, [0, -10, 60], [0, -26, 60], 2.6, 2.6, "#6b4029");
  return model;
}

/** Four sails, drawn upright and the same all around the axle: their middle is where they turn. */
function windmillSails(): VoxelModel {
  const model = new VoxelModel();
  for (let along = 0; along < 36; along++) {
    for (let across = 0; across < 10; across++) {
      const isCloth = along > 8;
      const isWood = across < 2 || (isCloth && (along % 6 === 5 || across === 9));
      if (!(isWood || isCloth)) {
        continue;
      }
      let [u, w] = [along, across];
      for (let sail = 0; sail < 4; sail++) {
        model.set(u, -25, 60 + w, isWood ? "#8a5636" : "#fff7e2");
        [u, w] = [-w - 1, u];
      }
    }
  }
  model.box([-3, -26, 57], [2, -25, 62], "#6b4029");
  return model;
}

/** Five storeys, each under its own curved roof, and a gold spire: Johto's old tower. */
function pagoda(): VoxelModel {
  const model = new VoxelModel();
  roundedBox(model, [33, 33], [0, 4], 1, "#a7a29a");
  let bottom = 5;
  for (let storey = 0; storey < 5; storey++) {
    const half = 25 - storey * 3.5;
    const [body, eave] = [Math.round(half), Math.round(half + 8)];
    const height = 15 - storey;
    model.box([-body, -body, bottom], [body - 1, body - 1, bottom + height], "#f3e6c8");
    model.paint((x, y, z) => {
      if (z < bottom || model.colorAt(x, y, z) !== "#f3e6c8") {
        return null;
      }
      const along = Math.abs(y + 0.5) > body - 1 ? x : y;
      const post = (Math.abs(along + 0.5) + 0.5) % 9 < 2 || Math.abs(along + 0.5) > body - 2;
      return post || z > bottom + height - 2 || z < bottom + 2 ? "#b5402f" : null;
    });
    for (let x = -eave; x < eave; x++) {
      for (let y = -eave; y < eave; y++) {
        const [u, v] = [Math.abs(x + 0.5), Math.abs(y + 0.5)];
        const edge = Math.max(u, v);
        const along = (eave - edge) / (eave - body + 5);
        if (along > 1) {
          continue;
        }
        // Corners curl up.
        const curl = 5 * (Math.min(u, v) / eave) ** 5 * (edge / eave) ** 4;
        const z = Math.round(bottom + height + 9 * along ** 1.3 + curl);
        const rib = Math.floor(Math.min(u, v)) % 4 === 0;
        model.box(
          [x, y, z - 1],
          [x, y, z],
          edge > eave - 1.5 ? "#e8b54a" : rib ? "#39495f" : "#566b86",
        );
      }
    }
    bottom += height + 5;
  }
  tower(model, [bottom, bottom + 8], [9, 2], (z) => (z % 3 === 0 ? "#39495f" : "#566b86"));
  for (let ring = 0; ring < 5; ring++) {
    blob(model, [0, 0, bottom + 10 + ring * 3], [3 - ring * 0.35, 3 - ring * 0.35, 1], "#ffd75e");
  }
  limb(model, [0, 0, bottom + 6], [0, 0, bottom + 28], 0.9, 0.5, "#c99a35");
  onWall(model, "front", [25, 25], (put) => {
    for (let u = -7; u < 7; u++) {
      for (let z = 5; z < 19; z++) {
        put(
          u,
          z,
          1,
          u === -7 || u === 6 || z === 18 ? "#e8b54a" : u === -1 || u === 0 ? "#5a3a2a" : "#7d3328",
        );
      }
    }
  });
  return model;
}

/** A ridge tent and its fire, for a stop between two towns. */
function tent(cloth: Tones): VoxelModel {
  const model = new VoxelModel();
  for (let y = -10; y < 22; y++) {
    for (let x = -20; x < 20; x++) {
      const top = Math.round(27 * (1 - (Math.abs(x + 0.5) / 20) ** 1.15));
      for (let z = 0; z <= top; z++) {
        const isCloth = z > top - 2 || y > 19;
        const isStripe = (y + 10) % 11 < 3;
        if (isCloth) {
          model.set(
            x,
            y,
            z,
            z === top && Math.abs(x) < 2
              ? cloth[2]
              : isStripe
                ? WHITE
                : Math.abs(x) > 12
                  ? cloth[0]
                  : cloth[1],
          );
        }
      }
    }
  }
  // Flaps tied open on a dark inside.
  for (let x = -19; x < 19; x++) {
    const top = Math.round(27 * (1 - (Math.abs(x + 0.5) / 20) ** 1.15)) - 1;
    for (let z = 0; z <= top; z++) {
      const isOpen = Math.abs(x + 0.5) < 9 * (1 - z / 25);
      model.set(x, isOpen ? 4 : -9, z, isOpen ? "#4a3a4a" : cloth[1]);
    }
  }
  model.box([-1, -13, 0], [0, -12, 29], "#8a5636");
  for (let i = 0; i < 9; i++) {
    const angle = (i * 2 * Math.PI) / 9;
    blob(
      model,
      [13 + Math.cos(angle) * 5, -18 + Math.sin(angle) * 5, 1],
      [1.7, 1.7, 1.6],
      i % 2 === 0 ? "#8a8f98" : "#a7adb2",
    );
  }
  limb(model, [10, -20, 1], [16, -16, 2], 1, 1, "#6b4029");
  limb(model, [10, -16, 1], [16, -20, 2], 1, 1, "#8a5636");
  blob(model, [13, -18, 4], [2.6, 2.6, 4], "#ff7a2f");
  blob(model, [13, -18, 6], [1.5, 1.5, 4], "#ffd75e");
  return model;
}

const building = (sheet: Omit<Prop, "family">): Prop => ({ family: "Bâtiments", ...sheet });

export const BUILDINGS: readonly Prop[] = [
  building({
    id: "maison-rouge",
    name: "Maison de village",
    note: "Un toit aussi haut que les murs, une porte trop large : la maison d'un premier village.",
    footprint: [3, 3],
    height: 3,
    build: () => house(["#a8363a", "#d6504a", "#f07f63"]),
  }),
  building({
    id: "maison-etage",
    name: "Maison à étage",
    note: "Étroite et haute, rez-de-chaussée en pierre, colombages et enseigne. Pour une rue commerçante.",
    footprint: [2, 2],
    height: 4,
    redone: "Première variante de la maison de village.",
    build: () => townHouse(["#3f6b4f", "#5a9468", "#93c48a"]),
  }),
  building({
    id: "chaumiere",
    name: "Chaumière",
    note: "Des murs bas sous un gros toit de paille. Pour les hameaux de Johto, Sinnoh ou Galar.",
    footprint: [3, 3],
    height: 2.5,
    redone: "Deuxième variante de la maison de village.",
    build: thatchedHouse,
  }),
  building({
    id: "maison-sud",
    name: "Maison à terrasse",
    note: "Deux cubes clairs, un auvent rayé, des pots sur le toit. Pour Hoenn, Alola et Paldea.",
    footprint: [3, 2],
    height: 2.5,
    redone: "Troisième variante de la maison de village.",
    build: terraceHouse,
  }),
  building({
    id: "maison-bleue",
    name: "Maison du port",
    note: "La même charpente, tuiles bleues et murs blanchis par le sel.",
    footprint: [3, 3],
    height: 3,
    build: () => house(["#35588f", "#4f83bb", "#86b6df"], ["#f7f3ea", "#d8dce0"]),
  }),
  building({
    id: "centre-pokemon",
    name: "Centre Pokémon",
    note: "Toit rouge gonflé, portes vitrées et la Ball au fronton : on le reconnaît de l'autre bout de la carte.",
    footprint: [3, 3],
    height: 2.5,
    build: () => publicHouse(["#a8363a", "#e2504a", "#ff8a6b"], "care"),
  }),
  building({
    id: "boutique",
    name: "Boutique",
    note: "Le pendant bleu du Centre, avec son enseigne.",
    footprint: [3, 3],
    height: 2.5,
    build: () => publicHouse(["#2f5fa8", "#4a86d6", "#8fc0f5"], "shop"),
  }),
  building({
    id: "arene",
    name: "Arène Roche",
    note: "Le bâtiment commun à toutes les Arènes : un dôme, des vitres, la Ball. Ici des rochers percent le toit.",
    footprint: [4, 3],
    height: 3,
    redone: "Plus de style grec. Le même bâtiment change de couleur et de décor selon le type.",
    build: () => gym(["#6e4f3a", "#a87a52", "#d9ab78"], "rock"),
  }),
  building({
    id: "arene-eau",
    name: "Arène Eau",
    note: "Le même bâtiment, une cascade de chaque côté du dôme.",
    footprint: [4, 3],
    height: 3,
    redone: "Le même bâtiment, décliné pour le type Eau.",
    build: () => gym(["#2f5fa8", "#3f8fd6", "#86c6f2"], "water"),
  }),
  building({
    id: "arene-electrik",
    name: "Arène Électrik",
    note: "Le même bâtiment, deux bobines et un éclair au-dessus de l'entrée.",
    footprint: [4, 3],
    height: 3,
    redone: "Le même bâtiment, décliné pour le type Électrik.",
    build: () => gym(["#a8751f", "#e8b02e", "#ffe07a"], "electric"),
  }),
  building({
    id: "phare",
    name: "Feu de port",
    note: "Un petit phare de bout de jetée, sur une seule case : il se pose au bord d'un combat sur la côte.",
    footprint: [1, 1],
    height: 2,
    redone: "Une case au lieu de quatre, et deux fois moins haut.",
    build: harbourLight,
  }),
  building({
    id: "moulin",
    name: "Moulin",
    note: "Pour les champs de fleurs. Ses ailes tournent avec le vent.",
    footprint: [2, 2],
    height: 4,
    build: windmill,
    turning: windmillSails,
  }),
  building({
    id: "tour",
    name: "Tour de Johto",
    note: "Cinq étages aux toits recourbés, une flèche dorée.",
    footprint: [3, 3],
    height: 5,
    build: pagoda,
  }),
  building({
    id: "tente",
    name: "Tente de dresseur",
    note: "Un campement entre deux villes, feu allumé.",
    footprint: [2, 2],
    height: 1,
    build: () => tent(["#b5522f", "#e8803c", "#ffc27a"]),
  }),
];
