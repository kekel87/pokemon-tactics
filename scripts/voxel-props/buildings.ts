import { type VoxelColor, VoxelModel } from "../voxel-model.js";
import { blob, grain, limb, type Prop } from "./kit.js";

type Tones = readonly [VoxelColor, VoxelColor, VoxelColor];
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

const GLASS = ["#6fb7de", "#c9ecfb"] as const;
const WHITE: VoxelColor = "#f7f3ea";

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

/** Columns, steps and a heavy pediment: where a badge is won. */
function gym(accent: Tones): VoxelModel {
  const model = new VoxelModel();
  const half = [40, 27] as const;
  const stone: VoxelColor = "#d9cfc0";
  for (let step = 0; step < 4; step++) {
    roundedBox(
      model,
      [46 - step * 2, 35 - step * 2],
      [step * 2, step * 2 + 1],
      2,
      step % 2 === 0 ? "#a7a29a" : "#c4beb3",
    );
  }
  model.box([-half[0], -half[1] + 8, 8], [half[0] - 1, half[1] - 1, 42], stone);
  model.paint((x, y, z) =>
    model.colorAt(x, y, z) === stone && (z % 8 === 0 || (x + y + (z >> 3) * 6 + 300) % 12 === 0)
      ? "#bfb4a4"
      : null,
  );
  for (const x of [-36, -21, 20, 35]) {
    for (let z = 8; z <= 42; z++) {
      const wide = z < 11 || z > 39 ? 4.6 : 3.4;
      blob(
        model,
        [x + 0.5, -half[1] + 2, z + 0.5],
        [wide, wide, 0.6],
        z < 11 || z > 39 ? "#c4beb3" : WHITE,
      );
    }
  }
  model.box([-half[0] - 3, -half[1] - 4, 43], [half[0] + 2, half[1] + 1, 48], WHITE);
  model.box([-half[0] - 3, -half[1] - 4, 45], [half[0] + 2, half[1] + 1, 46], accent[1]);
  // The pediment runs front to back.
  for (let x = -half[0] - 3; x < half[0] + 3; x++) {
    const rise = Math.round(24 * (1 - Math.abs(x + 0.5) / (half[0] + 3)));
    for (let z = 0; z <= rise; z++) {
      for (let y = -half[1] - 3; y <= half[1]; y++) {
        const isRoof = z > rise - 4;
        const stripe = (y + 60) % 6 === 0 ? accent[0] : z === rise ? accent[2] : accent[1];
        model.set(x, y, 49 + z, isRoof ? stripe : stone);
      }
    }
  }
  const wall = [half[0], half[1] - 8] as const;
  onWall(model, "front", wall, (put) => {
    for (let u = -11; u < 11; u++) {
      for (let z = 8; z < 36; z++) {
        const arch = z > 26 && Math.hypot(u + 0.5, z - 26) > 11;
        if (!arch) {
          const isFrame = Math.abs(u + 0.5) > 9 || Math.hypot(u + 0.5, Math.max(0, z - 26)) > 9;
          put(
            u,
            z,
            isFrame ? 1 : 0,
            isFrame ? accent[1] : u === -1 || u === 0 ? "#5a3a2a" : "#7d5236",
          );
        }
      }
    }
  });
  ballOn(model, [half[0], half[1] + 3], [0, 58], 8, accent[1]);
  for (const [x, y] of [
    [-42, -31],
    [41, -31],
  ] as const) {
    limb(model, [x, y, 2], [x, y, 34], 0.9, 0.9, "#8a8f98");
    for (let z = 20; z < 34; z++) {
      model.box(
        [x, y - 8, z],
        [x, y - 1, z],
        z > 31 || (z < 23 && z % 2 === 0) ? accent[2] : accent[1],
      );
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

function lighthouse(): VoxelModel {
  const model = new VoxelModel();
  tower(model, [0, 8], [21, 20], (z) => (z % 4 === 0 ? "#6d727c" : "#8a8f98"));
  tower(model, [8, 86], [16, 10], (z) => (Math.floor((z - 8) / 13) % 2 === 0 ? WHITE : "#d6504a"));
  tower(model, [86, 89], [14, 14], () => "#6d727c");
  tower(model, [89, 101], [8, 8], (z, angle) =>
    Math.floor(((angle + Math.PI) * 6) / Math.PI) % 3 === 0
      ? "#6d727c"
      : z > 92 && z < 98
        ? "#fff2a8"
        : "#ffd75e",
  );
  tower(model, [101, 112], [11, 1], (z) => (z < 103 ? "#f07f63" : "#a8363a"));
  for (let i = 0; i < 20; i++) {
    const angle = (i * Math.PI) / 10;
    const [x, y] = [Math.round(Math.cos(angle) * 13 - 0.5), Math.round(Math.sin(angle) * 13 - 0.5)];
    model.box([x, y, 89], [x, y, 92], i % 2 === 0 ? WHITE : "#c7ccd0");
  }
  for (const z of [34, 60]) {
    model.box([-3, -16, z], [2, -9, z + 8], WHITE);
    model.box([-2, -16, z + 1], [1, -16, z + 7], "#6fb7de");
  }
  model.box([-6, -21, 0], [5, -14, 21], "#8a5636");
  model.box([-4, -21, 0], [3, -21, 18], "#c96a3c");
  model.set(2, -22, 9, "#ffd75e");
  return model;
}

/** Four sails on a plaster tower. */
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
  for (let sail = 0; sail < 4; sail++) {
    const angle = 0.5 + (sail * Math.PI) / 2;
    for (let along = 3; along < 36; along++) {
      for (let across = -1; across <= 9; across++) {
        const isWood = across === 0 || (along > 8 && (along % 6 === 0 || across === 9));
        const isCloth = along > 8 && across > 0;
        if (isWood || isCloth) {
          for (const nudge of [0, 0.5]) {
            const [u, w] = [
              Math.cos(angle) * (along + nudge) - Math.sin(angle) * across,
              Math.sin(angle) * (along + nudge) + Math.cos(angle) * across,
            ];
            model.set(Math.round(u), -25, Math.round(60 + w), isWood ? "#8a5636" : "#fff7e2");
          }
        }
      }
    }
  }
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
    name: "Arène",
    note: "Marches, colonnes et fronton. Ses bandes prennent la couleur du type.",
    footprint: [4, 3],
    height: 3.5,
    build: () => gym(["#a8622a", "#e0913a", "#ffc866"]),
  }),
  building({
    id: "phare",
    name: "Phare",
    note: "Celui d'une ville de la côte, lanterne allumée.",
    footprint: [2, 2],
    height: 5,
    build: lighthouse,
  }),
  building({
    id: "moulin",
    name: "Moulin",
    note: "Pour les champs de fleurs. Ses ailes pourraient tourner.",
    footprint: [2, 2],
    height: 4,
    build: windmill,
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
