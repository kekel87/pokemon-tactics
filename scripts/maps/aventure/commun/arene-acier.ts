import { type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import { blob, grain, limb, type Prop, type Ramp } from "../../../voxel-props/kit.js";
import { WallSheet } from "../../../voxel-props/sheet.js";
import { halfTurn, kit, type MapSheet, rectangle } from "../../map-kit.js";
import { CELL, plainWall, roomWalls, STAND_DEPTH, type StandLook, stand } from "../../room-kit.js";

const [WIDTH, HEIGHT] = [14, 16];
const WALL_HEIGHT = 70;
/** The floor stands half a block higher than in the other Gyms, so that the pit goes a block down. */
const [FLOOR, PIT] = [3, 1];
const LIFT = 12;
const STEEL: Ramp = ["#56657a", "#8a9bb0", "#c6d3df"];
const DARK: Ramp = ["#28323f", "#3d4a5a", "#566577"];
const WHITE = "#e9eff3";
const PANEL: Ramp = ["#a9b8c4", "#c3d0d9", "#dbe4ea"];
const TEAL: Ramp = ["#1f5a66", "#2f7f8c", "#5fb0b8"];
const RUST: Ramp = ["#8c4a30", "#b96a40", "#dc9a66"];
const SKYLIGHT = ["#dff3fa", "#b7dcea", "#8fbfd3"] as const;
const INK = "#1b232e";
const CAP: readonly VoxelColor[] = [DARK[1], STEEL[1], STEEL[2], WHITE];
/** A grey barely cold, which the warm light of the game evens out: its blue and its red stand out on it. */
const PLATE = ["#b3bbc4", "#a5aeb8"] as const;
const SEAM = "#788390";

const wrap = (value: number, size: number): number => ((value % size) + size) % size;

/** The outline of a gear: `teeth` flat teeth of `tall` voxels around `radius`. */
function gearReach(angle: number, radius: number, teeth: number, tall: number): number {
  const share = wrap((angle * teeth) / (2 * Math.PI), 1);
  return radius + (share < 0.5 ? tall : 0);
}

/** A beam painted flat: two flanges, a web, a rivet here and there. */
function beam(across: number, along: number, wide: number): VoxelColor {
  if (across < 2 || across > wide - 3) {
    return across === 0 || across === wide - 1 ? DARK[1] : STEEL[1];
  }
  const isBrace = Math.abs(wrap(along, 20) - 10 - (across - wide / 2) * 1.6) < 1.5;
  return isBrace ? STEEL[1] : DARK[1];
}

/** Ribbed sheets between braced beams, a strip of skylight under the roof. */
function works(a: number, b: number): VoxelColor {
  const beat = wrap(a, 56);
  if (beat < 9) {
    return beam(beat, b, 9);
  }
  if (b < 15) {
    const isRivet = b === 11 && wrap(beat, 8) < 2;
    return b > 13 ? STEEL[2] : b < 2 ? INK : isRivet ? TEAL[2] : TEAL[1];
  }
  if (b > 46 && b < 62) {
    const isBar = wrap(beat - 9, 12) === 11 || b === 47 || b === 61 || b === 54;
    return isBar ? DARK[1] : wrap(a + 62 - b, 31) > 23 ? SKYLIGHT[0] : SKYLIGHT[1];
  }
  return wrap(beat, 6) < 1 ? PANEL[0] : wrap(beat, 6) < 3 ? PANEL[2] : PANEL[1];
}

const STAND: StandLook = {
  parapet: (a, b) => {
    const beat = wrap(a, 24);
    const isRivet = (beat === 3 || beat === 20) && (b === 4 || b === 10);
    return b > 12 ? STEEL[2] : b < 2 ? INK : beat === 0 ? TEAL[0] : isRivet ? TEAL[2] : TEAL[1];
  },
  step: [PANEL[0], PANEL[2]],
  seat: [DARK[2], DARK[1]],
  wall: { height: WALL_HEIGHT, cap: CAP, paint: works },
};

const endWall = (): VoxelModel =>
  plainWall(WIDTH, STAND_DEPTH, { height: WALL_HEIGHT, cap: CAP, paint: works });

/** A gear against the wall, five holes in its web. */
function wallGear(
  sheet: WallSheet,
  [u, z]: readonly [number, number],
  radius: number,
  teeth: number,
  turn: number,
  [rim, web]: readonly [VoxelColor, VoxelColor],
  out: number,
): void {
  const size = radius + 5;
  sheet.rect(
    u - size,
    z - size,
    size * 2,
    size * 2,
    (a, b) => {
      const [x, y] = [a - size + 0.5, b - size + 0.5];
      const far = Math.hypot(x, y);
      const angle = Math.atan2(y, x) + turn;
      if (far > gearReach(angle, radius, teeth, 4)) {
        return null;
      }
      if (far < radius * 0.2) {
        return far < radius * 0.1 ? INK : RUST[1];
      }
      const hole = (wrap((angle * 5) / (2 * Math.PI), 1) - 0.5) * ((2 * Math.PI) / 5) * far;
      if (Math.hypot(hole, far - radius * 0.53) < radius * 0.19) {
        return null;
      }
      return far > radius * 0.78 ? (far > radius ? rim : x + y < 0 ? rim : DARK[2]) : web;
    },
    out,
  );
}

/** The way in: a sliding gate of riveted plates on its rail, a gear over it. */
function doorWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-38, 0, 76, 54, DARK[1], 3);
  for (const u of [-33, 1]) {
    sheet.rect(
      u,
      0,
      32,
      49,
      (a, b) => {
        const isEdge = a < 2 || a > 29 || b < 2 || b > 46;
        const isBrace = Math.abs(wrap(b, 24) - Math.abs(u < 0 ? a : 31 - a) * 0.72 - 1) < 1.6;
        const isHandle = (u < 0 ? a > 24 && a < 28 : a > 3 && a < 7) && b > 18 && b < 30;
        return isHandle ? DARK[0] : isEdge ? STEEL[2] : isBrace ? STEEL[2] : STEEL[1];
      },
      5,
    );
  }
  sheet.rect(-58, 50, 116, 4, (a) => (wrap(a, 12) < 2 ? STEEL[2] : DARK[0]), 8);
  wallGear(sheet, [0, 46], 11, 10, 0, [RUST[1], RUST[0]], 11);
  for (const u of [-138, 96]) {
    // Tools hung in order of size.
    sheet.rect(u, 18, 42, 26, DARK[1], 2);
    for (let slot = 0; slot < 4; slot++) {
      const [x, high] = [u + 5 + slot * 10, 20 - slot * 3];
      sheet.rect(x, 40 - high, 3, high, slot % 2 === 0 ? STEEL[2] : RUST[1], 4);
      sheet.rect(x - 2, 39, 7, 3, STEEL[1], 4);
    }
  }
  for (const u of [-82, 82]) {
    wallGear(sheet, [u, 30], 12, 9, 0.2, [STEEL[1], STEEL[0]], 4);
  }
  return model;
}

/** Behind the champion: a train of gears as tall as the wall, and a press on each side. */
function gearWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(
    -78,
    0,
    156,
    60,
    (a, b) => {
      const isEdge = a < 3 || a > 152 || b > 56;
      const isRivet = (a < 3 || a > 152) && wrap(b, 9) === 4;
      return isRivet ? WHITE : isEdge ? STEEL[1] : DARK[0];
    },
    2,
  );
  wallGear(sheet, [-6, 31], 23, 14, 0, [STEEL[2], STEEL[1]], 6);
  wallGear(sheet, [37, 20], 15, 10, 0.16, [RUST[1], RUST[0]], 5);
  wallGear(sheet, [-50, 40], 15, 10, 0.1, [TEAL[2], TEAL[1]], 5);
  wallGear(sheet, [62, 42], 11, 8, 0.3, [STEEL[2], STEEL[0]], 6);
  wallGear(sheet, [-58, 11], 9, 7, 0.1, [STEEL[1], STEEL[0]], 6);
  sheet.rect(-82, 0, 164, 5, (a, b) => (b > 3 ? WHITE : wrap(a, 14) < 2 ? STEEL[2] : TEAL[1]), 11);
  for (const side of [-1, 1]) {
    const u = side * 122;
    // A press: two columns, a piston, the plate under it.
    for (const away of [-25, 18]) {
      sheet.rect(u + away, 0, 7, 58, (a, b) => beam(a, b, 7), 7);
    }
    sheet.rect(
      u - 27,
      50,
      54,
      11,
      (a, b) => (b > 8 ? WHITE : a % 9 === 4 && b === 4 ? WHITE : TEAL[1]),
      9,
    );
    sheet.rect(u - 5, 30, 10, 20, (a) => (a < 3 ? WHITE : a > 7 ? STEEL[0] : STEEL[2]), 6);
    sheet.rect(u - 16, 23, 32, 8, (_, b) => (b > 5 ? STEEL[2] : STEEL[0]), 9);
    sheet.rect(u - 18, 0, 36, 12, (_, b) => (b > 9 ? STEEL[2] : DARK[2]), 9);
    sheet.rect(u - 11, 12, 22, 4, RUST[2], 8);
  }
  return model;
}

/** What the plan reads: one letter a cell, `.` the floor, `=` a rail, `-` the pit, `/` a ramp. */
const PLAN = halfTurn([
  "..............",
  "..............",
  "..............",
  "..............",
  "..............",
  "..............",
  "--++/---......",
  "/=++====......",
]);
const planAt = (x: number, y: number): string => PLAN[y]?.[x] ?? ".";
const HEIGHTS = PLAN.map((row) =>
  [...row].map((mark) => (mark === "/" ? PIT + 1 : "-=".includes(mark) ? PIT : FLOOR)).join(""),
);
const heightAt = (x: number, y: number): number => Number(HEIGHTS[y]?.[x] ?? FLOOR);

const half = CELL / 2;

/** Lays one cell, `paint` given in voxels from its back left corner as the map is drawn. */
function laid(paint: (x: number, y: number) => VoxelColor): VoxelModel {
  const model = new VoxelModel();
  for (let x = 0; x < CELL; x++) {
    for (let y = 0; y < CELL; y++) {
      model.set(x - half, half - 1 - y, 0, paint(x, y));
    }
  }
  return model;
}

/** Riveted plates, a teal lip along the edge of the pit. */
const plates = (sides: readonly boolean[], isBridge: boolean): VoxelModel =>
  laid((x, y) => {
    const edge = Math.min(
      ...[y, CELL - 1 - x, CELL - 1 - y, x].map((far, at) => (sides[at] ? far : CELL)),
    );
    if (edge < 3) {
      return edge === 2 ? TEAL[0] : TEAL[2];
    }
    if (x === 0 || y === 0) {
      return SEAM;
    }
    if (isBridge) {
      // Chequered plate: short bars, one way then the other.
      const [u, v] = [Math.floor(x / 6), Math.floor(y / 6)];
      const isBar = (u + v) % 2 === 0 ? y % 6 === 3 && x % 6 > 1 : x % 6 === 3 && y % 6 > 1;
      return isBar ? "#b3bec6" : "#8d9aa4";
    }
    const [u, v] = [Math.min(x, CELL - x), Math.min(y, CELL - y)];
    return u === 4 && v === 4 ? "#d5dde4" : (PLATE[x < 12 === y < 12 ? 0 : 1] ?? PLATE[0]);
  });

const PIT_FLOOR = ["#a19e97", "#97948d"] as const;

/** The bottom of the pit, with or without its rails. */
const pitFloor = (hasRail: boolean): VoxelModel => {
  const model = laid((x, y) => {
    const isSleeper = hasRail && x % 8 > 1 && x % 8 < 6 && y > 2 && y < 21;
    return x === 0 || y === 0
      ? "#77756f"
      : isSleeper
        ? "#7f6a58"
        : (PIT_FLOOR[grain(x >> 2, y >> 2, 3) > 0.8 ? 1 : 0] ?? PIT_FLOOR[0]);
  });
  if (hasRail) {
    for (const y of [-7, 5]) {
      model.box([-half, y, 1], [half - 1, y + 1, 1], STEEL[2]);
    }
  }
  return model;
};

/** A ribbed plate on the way out of the pit. */
const ramp = (): VoxelModel =>
  laid((x, y) =>
    x < 2 || x > CELL - 3 ? TEAL[2] : y % 6 === 0 ? "#dfe2e2" : y % 6 === 5 ? SEAM : "#b4b8b9",
  );

const own = (
  id: string,
  name: string,
  height: number,
  build: () => VoxelModel,
  footprint: Prop["footprint"] = [1, 1],
): Prop => ({
  id: `arene-acier-${id}`,
  name,
  family: "Arène",
  note: "",
  footprint,
  height,
  build,
  ...(height === 0 ? { stand: "on" as const } : {}),
});

const PLATES = new Map<string, Prop>();
const PIT_PROP = own("fosse", "Fond de fosse", 0, () => pitFloor(false));
const RAIL_PROP = own("rails", "Rails", 0, () => pitFloor(true));
const RAMP_PROP = own("rampe", "Rampe", 0, ramp);

/** What lies on a cell: one model for all those that look alike. */
function layerAt(x: number, y: number): Prop {
  const mark = planAt(x, y);
  if (mark === "/") {
    return RAMP_PROP;
  }
  if (mark === "-" || mark === "=") {
    return mark === "-" ? PIT_PROP : RAIL_PROP;
  }
  const sides = [
    [x, y - 1],
    [x + 1, y],
    [x, y + 1],
    [x - 1, y],
  ].map(([u = 0, v = 0]) => heightAt(u, v) < FLOOR);
  const key = `${mark === "+" ? "pont" : "sol"}-${sides.map(Number).join("")}`;
  const known =
    PLATES.get(key) ?? own(`plaques-${key}`, "Plaques", 0, () => plates(sides, mark === "+"));
  PLATES.set(key, known);
  return known;
}

/** An ore wagon at rest on its rails, full to the brim. */
function wagon(): VoxelModel {
  const model = new VoxelModel();
  for (const x of [-7, 6]) {
    for (const y of [-7, 6]) {
      for (let a = -4; a < 4; a++) {
        for (let b = -4; b < 4; b++) {
          const far = Math.hypot(a + 0.5, b + 0.5);
          if (far < 4) {
            model.box([x + a, y - 1, 5 + b], [x + a, y, 5 + b], far < 1.6 ? RUST[1] : DARK[0]);
          }
        }
      }
    }
  }
  model.box([-10, -5, 6], [9, 4, 8], DARK[1]);
  for (let z = 9; z < 23; z++) {
    const spread = Math.floor((z - 9) / 5);
    const [wide, deep] = [8 + spread, 6 + spread];
    for (let x = -wide; x < wide; x++) {
      for (let y = -deep; y < deep; y++) {
        const isSide = x === -wide || x === wide - 1 || y === -deep || y === deep - 1;
        if (!isSide && z > 9) {
          if (z < 20) {
            model.set(x, y, z, DARK[0]);
          }
          continue;
        }
        const isRib = wrap(x, 6) === 0 || z > 20;
        model.set(x, y, z, isRib ? TEAL[2] : TEAL[1]);
      }
    }
  }
  for (let lump = 0; lump < 18; lump++) {
    const angle = lump * 2.39996;
    const reach = Math.sqrt(lump / 18);
    const size = 2.4 + grain(lump, 2, 2) * 1.4;
    blob(
      model,
      [Math.cos(angle) * reach * 7, Math.sin(angle) * reach * 5, 20 + (1 - reach) * 5],
      [size, size, size],
      lump % 4 === 0 ? RUST[1] : lump % 2 === 0 ? STEEL[1] : STEEL[0],
      3,
    );
  }
  return model;
}

/** A swinging crane: a braced mast, its arm, and a hook on a chain. */
function crane(): VoxelModel {
  const model = new VoxelModel();
  model.box([-9, -6, 0], [8, 11, 2], DARK[1]);
  model.box([-8, -5, 3], [7, 10, 3], DARK[2]);
  for (const [x, y] of [
    [-5, 0],
    [3, 0],
    [-5, 8],
    [3, 8],
  ] as const) {
    model.box([x, y, 4], [x + 1, y + 1, 44], RUST[1]);
  }
  for (let z = 4; z < 44; z++) {
    const slant = Math.abs(wrap(z, 16) - 8);
    for (const y of [0, 9]) {
      model.box([-5 + slant, y, z], [-4 + slant, y, z], RUST[0]);
    }
    for (const x of [-5, 4]) {
      model.box([x, slant, z], [x, slant + 1, z], RUST[0]);
    }
  }
  model.box([-6, -1, 44], [5, 10, 46], RUST[2]);
  // The arm, over the cell in front.
  model.box([-3, -20, 47], [2, 11, 49], RUST[1]);
  model.box([-3, -20, 50], [2, 11, 50], RUST[2]);
  limb(model, [0, -16, 50], [0, 2, 57], 0.9, 0.9, DARK[2]);
  limb(model, [0, 2, 57], [0, 10, 50], 0.9, 0.9, DARK[2]);
  model.box([-4, 7, 44], [3, 14, 52], DARK[1]);
  for (let link = 0; link < 7; link++) {
    const z = 44 - link * 3;
    const isFlat = link % 2 === 0;
    model.box(
      [isFlat ? -2 : -1, isFlat ? -17 : -18, z],
      [isFlat ? 1 : 0, isFlat ? -16 : -15, z + 2],
      STEEL[1],
    );
  }
  blob(model, [0, -16, 24], [3, 2.4, 2.4], DARK[2], 3);
  for (let turn = 0; turn <= 14; turn++) {
    const angle = Math.PI * 0.5 - (turn / 14) * Math.PI * 1.4;
    blob(model, [Math.cos(angle) * 4, -16, 18 + Math.sin(angle) * 4], [1.3, 1.3, 1.3], STEEL[2]);
  }
  return model;
}

/** A great gear stood in its cradle, thick enough to hide behind. */
function standingGear(): VoxelModel {
  const model = new VoxelModel();
  model.box([-11, -6, 0], [10, 5, 2], DARK[1]);
  model.box([-11, -6, 3], [-7, 5, 7], DARK[2]);
  model.box([6, -6, 3], [10, 5, 7], DARK[2]);
  const [radius, middle] = [10, 15];
  for (let x = -14; x < 14; x++) {
    for (let z = 2; z < middle + 14; z++) {
      const [u, v] = [x + 0.5, z + 0.5 - middle];
      const far = Math.hypot(u, v);
      const angle = Math.atan2(v, u);
      if (far > gearReach(angle + 0.15, radius, 10, 3)) {
        continue;
      }
      const isRim = far > radius * 0.7;
      const isHub = far < 3.6;
      if (!isRim && !isHub && Math.abs(u) > 1.6 && Math.abs(v) > 1.6) {
        continue;
      }
      const deep = isRim ? 4 : isHub ? 5 : 2;
      const tone = isHub
        ? far < 1.8
          ? INK
          : RUST[1]
        : isRim
          ? v > 4
            ? STEEL[2]
            : STEEL[1]
          : STEEL[0];
      model.box([x, -deep, z], [x, deep - 1, z], tone);
    }
  }
  return model;
}

/** Beams laid one on the other: one leans on them or shoots over. */
function beams(): VoxelModel {
  const model = new VoxelModel();
  for (const x of [-16, 12]) {
    model.box([x, -9, 0], [x + 3, 8, 1], "#7f6a58");
  }
  const bar = (y: number, z: number, from: number, to: number, ramp: Ramp): void => {
    model.box([from, y, z], [to, y + 6, z], ramp[0]);
    model.box([from, y + 2, z + 1], [to, y + 4, z + 3], ramp[0]);
    model.box([from, y, z + 4], [to, y + 6, z + 4], ramp[2]);
    model.box([from, y, z], [to, y, z], ramp[1]);
  };
  bar(-9, 2, -22, 20, STEEL);
  bar(1, 2, -20, 22, RUST);
  bar(-4, 7, -21, 19, STEEL);
  return model;
}

/** A chain wound on its drum, one end left on the floor. */
function chainDrum(): VoxelModel {
  const model = new VoxelModel();
  for (const x of [-10, 8]) {
    for (let y = -8; y < 8; y++) {
      for (let z = 0; z < 16; z++) {
        const far = Math.hypot(y + 0.5, z - 7.5);
        if (far < 8) {
          model.box([x, y, z], [x + 1, y, z], far > 6.4 ? TEAL[2] : far < 2 ? INK : TEAL[1]);
        }
      }
    }
  }
  for (let x = -8; x < 8; x++) {
    for (let y = -6; y < 6; y++) {
      for (let z = 1; z < 14; z++) {
        const far = Math.hypot(y + 0.5, z - 7.5);
        const isGroove = wrap(x, 4) === 3;
        if (far < (isGroove ? 4.6 : 6)) {
          const angle = Math.atan2(z - 7.5, y + 0.5);
          const isLink = wrap(Math.floor((angle * 7) / Math.PI) + (x >> 2), 2) === 0;
          model.set(x, y, z, isGroove ? DARK[0] : isLink ? STEEL[2] : STEEL[0]);
        }
      }
    }
  }
  for (let link = 0; link < 4; link++) {
    model.box(
      [1 - link, -8 - link, 0],
      [3 - link, -8 - link, 1],
      link % 2 === 0 ? STEEL[2] : STEEL[0],
    );
  }
  return model;
}

/** An upright beam with a lamp on it, in the corners of the hall. */
function lampBeam(): VoxelModel {
  const model = new VoxelModel();
  model.box([-8, -8, 0], [7, 7, 2], DARK[1]);
  for (const x of [-7, 6]) {
    for (const y of [-7, 6]) {
      model.set(x, y, 3, STEEL[2]);
    }
  }
  model.box([-5, -5, 3], [4, -4, 36], STEEL[1]);
  model.box([-5, 3, 3], [4, 4, 36], STEEL[1]);
  model.box([-1, -3, 3], [0, 2, 36], STEEL[0]);
  model.box([-6, -6, 37], [5, 5, 38], TEAL[1]);
  blob(model, [0, 0, 42], [5, 5, 4.6], SKYLIGHT[0], 3);
  model.box([-5, -1, 39], [4, 0, 44], DARK[1]);
  model.box([-1, -5, 39], [0, 4, 44], DARK[1]);
  model.box([-4, -4, 46], [3, 3, 47], TEAL[1]);
  return model;
}

const lifted = (build: () => VoxelModel) => (): VoxelModel => build().movedBy([0, 0, LIFT]);
const BEAMS = own("poutrelles", "Poutrelles", 0.5, beams, [2, 1]);

/**
 * A workshop cut across by the pit of its rails. One jumps in anywhere but only climbs out by four
 * ramps: crossing straight is quick and leaves one below everybody, the two bridges stay level and
 * narrow.
 */
export const sheet: MapSheet = {
  id: "arene-acier",
  isShipped: true,
  name: "Arène Acier",
  region: "Lieux communs",
  place: "Les Arènes de type Acier de toutes les régions.",
  intent:
    "Un atelier coupé en deux par la fosse de ses rails. On y saute de n'importe où, mais on n'en remonte que par quatre rampes : couper tout droit met en contrebas de tout le monde, les deux ponts restent de niveau et se défendent à deux.",
  cast: [
    ["pikachu", 5, 5, 0, "south"],
    ["magnemite", 3, 6, 0, "south"],
    ["bulbasaur", 9, 6, 0, "south"],
    ["steelix", 9, 10, 1, "north"],
    ["scizor", 7, 8, 1, "north"],
    ["skarmory", 4, 9, 1, "north"],
  ],
  draw: () => ({
    margin: 2,
    around: () => ({ block: "slab", halves: FLOOR }),
    grounds: PLAN.map((row) => "C".repeat(row.length)),
    heights: HEIGHTS,
    objects: [
      "..............",
      "l............l",
      "..............",
      "..g......c....",
      ".....d.....k..",
      ".......b......",
      "..........a...",
      ".....w........",
      "........w.....",
      "...a..........",
      ".....b........",
      "..m.....d.....",
      "....c......g..",
      "..............",
      "l............l",
      "..............",
    ],
    legend: {
      l: { prop: own("lampe", "Poutre à lampe", 1.5, lampBeam) },
      g: { prop: own("engrenage", "Grand engrenage", 1, standingGear) },
      k: { prop: own("grue", "Grue", 2, crane) },
      m: { prop: own("grue", "Grue", 2, crane), turns: 2 },
      a: { prop: kit("arene-acier") },
      b: { prop: BEAMS },
      c: { prop: own("chaine", "Treuil à chaîne", 0.5, chainDrum) },
      d: { prop: own("engrenage", "Grand engrenage", 1, standingGear), turns: 1 },
      w: { prop: own("wagonnet", "Wagonnet", 1, wagon) },
    },
    // Laid as scenery: the objects stand on these plates, and the game paints its colours over them.
    scenery: rectangle(0, 0, WIDTH, HEIGHT).map(({ x, y }) => ({ x, y, prop: layerAt(x, y) })),
    // What stays above the ground once a wall is down has to clear the raised floor as well.
    walls: roomWalls("arene-acier", LIFT + 4, {
      "x-min": ["gradins-ouest", "Gradins ouest", lifted(() => stand(HEIGHT, STAND, 14))],
      "y-min": ["entree", "Entrée", lifted(doorWall)],
      "x-max": ["gradins-est", "Gradins est", lifted(() => stand(HEIGHT, STAND, 31))],
      "y-max": ["engrenages", "Train d'engrenages", lifted(gearWall)],
    }),
    spawns: { 2: [rectangle(3, 0, 8, 2), rectangle(3, 14, 8, 2)] },
  }),
};
