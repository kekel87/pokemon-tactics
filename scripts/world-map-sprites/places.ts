/**
 * Icônes des lieux (plans 253 et 322), une par style de lieu, au style des villes : fond transparent, sans socle,
 * pied = bas centre posé un peu sous le nœud. Remplacent les losanges dessinés en code par `place-glyphs.ts`.
 */
import {
  building,
  drawRoundTree,
  drawShape,
  drawWindow,
  fillRect,
  INK,
  stamp,
  WALLS,
} from "./buildings.js";
import {
  createSprite,
  getPixel,
  hex,
  type Palette,
  type Rgba,
  type Sprite,
  setPixel,
} from "./sprite-kit.js";
import { pokemonTower } from "./towns.js";

const DARK = hex("#282030");
const DEEP = hex("#181420");

interface RockTone {
  light: Rgba;
  main: Rgba;
  dark: Rgba;
}

const BROWN_ROCK: RockTone = {
  light: hex("#c8b498"),
  main: hex("#a08868"),
  dark: hex("#6e5c48"),
};

const ICE_ROCK: RockTone = {
  light: hex("#c8d4e8"),
  main: hex("#8c98b4"),
  dark: hex("#5c6680"),
};

/** Bosse de rocher : demi-ellipse posée sur sa base, éclairée en haut à gauche, une corniche sombre. */
function drawRock(
  sprite: Sprite,
  x0: number,
  y0: number,
  w: number,
  h: number,
  tone: RockTone,
  cap?: Rgba,
): void {
  const cx = (w - 1) / 2;
  drawShape(
    sprite,
    x0,
    y0,
    w,
    h,
    (x, y) => ((x - cx) / (w / 2)) ** 2 + ((y - (h - 1)) / (h - 0.5)) ** 2 <= 1,
    (x, y, near) => {
      if (cap && y < h * 0.3 + (x % 3 === 0 ? 1 : 0)) {
        return near.right ? tone.light : cap;
      }
      if (near.top || near.left || (x - cx) / cx < -0.45) {
        return tone.light;
      }
      if (y === Math.round(h * 0.55) && (x + y) % 4 !== 0) {
        return tone.dark;
      }
      if ((x * 7 + y * 3) % 11 === 0) {
        return tone.dark;
      }
      if ((x * 5 + y * 7) % 13 === 0 && (x - cx) / cx < 0.3) {
        return tone.light;
      }
      return (x - cx) / cx > 0.3 || near.bottom ? tone.dark : tone.main;
    },
  );
}

/** Entrée de grotte : rocher brun, bouche en arc sombre au pied, deux éboulis. */
function cave(): Sprite {
  const sprite = createSprite(28, 22);
  drawRock(sprite, 0, 0, 28, 22, BROWN_ROCK);
  drawShape(
    sprite,
    9,
    11,
    10,
    11,
    (x, y) => y >= 3 || ((x - 4.5) / 5) ** 2 + ((y - 3) / 3.5) ** 2 <= 1,
    (x, y) => (Math.abs(x - 4.5) < 2.5 && y > 2 ? DEEP : DARK),
  );
  drawRock(sprite, 1, 16, 7, 6, BROWN_ROCK);
  drawRock(sprite, 21, 17, 6, 5, BROWN_ROCK);
  return sprite;
}

/** Bosquet dense : trois arbres derrière, trois devant. */
function forest(): Sprite {
  const sprite = createSprite(30, 26);
  drawRoundTree(sprite, 7, 7, 6);
  drawRoundTree(sprite, 22, 7, 6);
  drawRoundTree(sprite, 14, 5, 6);
  drawRoundTree(sprite, 5, 15, 5);
  drawRoundTree(sprite, 24, 15, 5);
  drawRoundTree(sprite, 14, 14, 6);
  return sprite;
}

const BOLT_PALETTE: Palette = { k: INK, y: hex("#f8d030"), Y: hex("#fff4a0") };

const BOLT = [
  ".....kkkk",
  "....kYyyk",
  "...kYyyk.",
  "..kYyyk..",
  ".kYyyykkk",
  "kYyyyyyyk",
  "kkkkyyyk.",
  "...kYyk..",
  "..kYyk...",
  ".kYyk....",
  ".kyk.....",
  ".kk......",
];

/** Centrale : bâtiment d'acier, cheminée, grand éclair jaune en façade. */
function powerPlant(): Sprite {
  const sprite = createSprite(30, 24);
  drawShape(
    sprite,
    3,
    0,
    6,
    10,
    () => true,
    (_x, y, near) => (y === 1 ? DARK : near.left ? WALLS.stone.main : WALLS.stone.shade),
  );
  const plant = building({
    width: 30,
    roofHeight: 5,
    roofTop: 28,
    wallHeight: 15,
    roof: "slate",
    wall: WALLS.steel,
    shingles: false,
    decorate: (s, wall) => {
      drawWindow(s, 3, wall.y + 3, 5, 4);
      drawWindow(s, 22, wall.y + 3, 5, 4);
      fillRect(s, 3, wall.y + 9, 5, 4, INK);
      fillRect(s, 4, wall.y + 10, 3, 3, DARK);
      stamp(s, BOLT, BOLT_PALETTE, 10, wall.y + 2);
    },
  });
  for (let y = 0; y < plant.height; y++) {
    for (let x = 0; x < plant.width; x++) {
      const color = getPixel(plant, x, y);
      if (color[3] > 0) {
        setPixel(sprite, x, y + 5, color);
      }
    }
  }
  return sprite;
}

const BEAM = hex("#6a4a30");
const VINE = hex("#4c8c38");

/** Encre tout pixel opaque qui touche le vide : referme le contour après une cassure. */
function reoutline(sprite: Sprite): void {
  const transparent = (x: number, y: number) =>
    x < 0 || y < 0 || x >= sprite.width || y >= sprite.height || getPixel(sprite, x, y)[3] === 0;
  const edges: [number, number][] = [];
  for (let y = 0; y < sprite.height; y++) {
    for (let x = 0; x < sprite.width; x++) {
      if (
        !transparent(x, y) &&
        (transparent(x - 1, y) || transparent(x + 1, y) || transparent(x, y - 1))
      ) {
        edges.push([x, y]);
      }
    }
  }
  for (const [x, y] of edges) {
    setPixel(sprite, x, y, INK);
  }
}

/** Manoir en ruine : toit d'ardoise éventré, poutres à nu, fenêtres sans vitres, lézardes, lierre, gravats. */
function ruins(): Sprite {
  const sprite = building({
    width: 30,
    roofHeight: 7,
    roofTop: 22,
    wallHeight: 17,
    roof: "slate",
    wall: WALLS.stone,
    decorate: (s, wall) => {
      for (const floor of [0, 6]) {
        for (const x of [3, 9, 17, 23]) {
          fillRect(s, x, wall.y + 3 + floor, 4, 4, INK);
          fillRect(s, x + 1, wall.y + 4 + floor, 2, 3, DARK);
        }
      }
      fillRect(s, 12, wall.y + 9, 5, 7, INK);
      fillRect(s, 13, wall.y + 10, 3, 6, DEEP);
      const cracks = [
        [21, wall.y + 2],
        [22, wall.y + 3],
        [22, wall.y + 4],
        [21, wall.y + 5],
        [8, wall.y + 10],
        [7, wall.y + 11],
        [8, wall.y + 12],
        [8, wall.y + 13],
      ] as const;
      for (const [x, y] of cracks) {
        setPixel(s, x, y, INK);
      }
    },
  });
  const bite = [0, 1, 2, 3, 3, 4, 5, 6, 6, 7, 6, 7, 8, 9, 9];
  bite.forEach((depth, i) => {
    for (let y = 0; y < depth; y++) {
      setPixel(sprite, 15 + i, y, [0, 0, 0, 0]);
    }
  });
  for (let x = 17; x < 29; x++) {
    const depth = bite[x - 15] ?? 0;
    for (let y = depth; y < 7; y++) {
      setPixel(sprite, x, y, x % 3 === 0 || y === 6 ? BEAM : DARK);
    }
  }
  reoutline(sprite);
  for (const [x, y] of [
    [2, 18],
    [2, 19],
    [3, 20],
    [2, 21],
    [3, 17],
    [4, 21],
    [3, 22],
  ] as const) {
    setPixel(sprite, x, y, VINE);
  }
  const out = createSprite(30, 24);
  for (let y = 0; y < sprite.height; y++) {
    for (let x = 0; x < sprite.width; x++) {
      const color = getPixel(sprite, x, y);
      if (color[3] > 0) {
        setPixel(out, x, y + 1, color);
      }
    }
  }
  drawRock(out, 23, 19, 6, 5, {
    light: WALLS.stone.main,
    main: WALLS.stone.shade,
    dark: WALLS.stone.shadow,
  });
  return out;
}

const FOAM = hex("#ffffff");
const FOAM_BLUE = hex("#b8e4f8");

/** Îles Écume : trois rochers aux sommets glacés, collier d'écume au pied. */
function island(): Sprite {
  const sprite = createSprite(30, 20);
  const ice = hex("#f0f8ff");
  drawRock(sprite, 1, 7, 10, 10, ICE_ROCK, ice);
  drawRock(sprite, 19, 8, 10, 9, ICE_ROCK, ice);
  drawRock(sprite, 7, 0, 16, 17, ICE_ROCK, ice);
  const foam = [
    "..wwbw.bwwwbbwwwbwwwbwwbwbww..",
    ".wbwwbwwbwwwwbbwwwwbbwwwbwwbw.",
    "..bw..wbb.wwbw..bwwb.wwb..wb..",
  ];
  foam.forEach((row, y) => {
    [...row].forEach((char, x) => {
      if (char === "w") {
        setPixel(sprite, x, 16 + y, FOAM);
      } else if (char === "b") {
        setPixel(sprite, x, 16 + y, FOAM_BLUE);
      }
    });
  });
  return sprite;
}

const LAKE = { light: hex("#78b8f0"), main: hex("#4890e0"), deep: hex("#3070c0") };
const LAKE_SHORE = hex("#e8d8a0");

/** Lac : une nappe d'eau cerclée de sable, deux reflets, des arbres sur l'autre rive. */
function lake(): Sprite {
  const sprite = createSprite(36, 26);
  drawRoundTree(sprite, 6, 6, 5);
  drawRoundTree(sprite, 29, 6, 5);
  drawRoundTree(sprite, 17, 4, 4);
  drawShape(
    sprite,
    0,
    8,
    36,
    18,
    (x, y) => ((x - 17.5) / 18) ** 2 + ((y - 8.5) / 9) ** 2 <= 1,
    (x, y) => {
      const depth = ((x - 17.5) / 18) ** 2 + ((y - 8.5) / 9) ** 2;
      if (depth > 0.72) {
        return LAKE_SHORE;
      }
      if ((y === 6 && x > 9 && x < 16) || (y === 11 && x > 19 && x < 27)) {
        return FOAM;
      }
      return depth > 0.5 ? LAKE.light : depth > 0.18 ? LAKE.main : LAKE.deep;
    },
  );
  return sprite;
}

export function buildPlaces(): Record<string, Sprite> {
  return {
    cave: cave(),
    forest: forest(),
    tower: pokemonTower(3),
    plant: powerPlant(),
    ruins: ruins(),
    island: island(),
    lake: lake(),
  };
}
