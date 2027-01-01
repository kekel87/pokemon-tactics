/**
 * Red sur sa monture, pour la carte du monde : son buste (`red.png`) posé sur les sprites PMD du Pokémon, en neuf
 * images rangées comme `red-bike`. Koraidon n'a pas de sprite à quatre pattes : le corps de Motorizard, passé au
 * rouge, porte sa tête. Cases et hauteurs d'assise choisies à l'œil sur une planche agrandie.
 */
import sharp from "sharp";

const CELL = 48;
/** Le sol, en bas de la case : les pieds de la première image de chaque direction s'y posent. */
const GROUND = CELL;
const RED_WIDTH = 16;
const BUST_HEIGHT = 14;

type Direction = "South" | "North" | "West";

interface Seat {
  /** Images de la marche : à l'arrêt, puis les deux du trajet. */
  readonly frames: readonly [number, number, number];
  /** Décalage du buste vers la croupe, et hauteur de son bas au-dessus du sol. */
  readonly right: number;
  readonly up: number;
}

/** Une tête prise à une autre espèce : sa hauteur, et sa place par rapport au haut du corps. */
interface BorrowedHead {
  readonly species: string;
  readonly crop: Readonly<Record<Direction, { height: number; x: number | "centered"; y: number }>>;
}

interface Mount {
  readonly name: string;
  readonly body: string;
  readonly head?: BorrowedHead;
  readonly seats: Readonly<Record<Direction, Seat>>;
}

const MOUNTS: readonly Mount[] = [
  {
    name: "red-tauros",
    body: "tauros",
    seats: {
      South: { frames: [0, 5, 3], right: 0, up: 21 },
      North: { frames: [0, 1, 5], right: 0, up: 14 },
      West: { frames: [0, 1, 4], right: 2, up: 15 },
    },
  },
  {
    name: "red-koraidon",
    body: "cyclizar",
    head: {
      species: "koraidon",
      crop: {
        South: { height: 19, x: "centered", y: -5 },
        North: { height: 14, x: "centered", y: -1 },
        West: { height: 20, x: -4, y: -7 },
      },
    },
    seats: {
      South: { frames: [0, 1, 2], right: 0, up: 29 },
      North: { frames: [0, 1, 2], right: 0, up: 13 },
      West: { frames: [0, 1, 2], right: 3, up: 13 },
    },
  },
];

/** L'ordre de `red-bike` : les trois arrêts, puis deux images de trajet par direction. */
const ORDER: readonly (readonly [Direction, 0 | 1 | 2])[] = [
  ["South", 0],
  ["North", 0],
  ["West", 0],
  ["South", 1],
  ["South", 2],
  ["North", 1],
  ["North", 2],
  ["West", 1],
  ["West", 2],
];
const RED_FRAMES: Readonly<Record<Direction, number>> = { South: 0, North: 1, West: 2 };

interface Picture {
  readonly data: Uint8Array;
  readonly width: number;
  readonly height: number;
}

/** L'atlas PMD d'une espèce : son image et la boîte de chaque case (`Walk-South-0`). */
export interface SpeciesAtlas {
  readonly image: Buffer;
  readonly frameBox: (frame: string) => { x: number; y: number; w: number; h: number };
}

async function decode(image: Buffer | string): Promise<Picture> {
  const { data, info } = await sharp(image)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

function crop(source: Picture, x: number, y: number, width: number, height: number): Picture {
  const data = new Uint8Array(width * height * 4);
  for (let row = 0; row < height; row++) {
    const start = ((y + row) * source.width + x) * 4;
    data.set(source.data.subarray(start, start + width * 4), row * width * 4);
  }
  return { data, width, height };
}

/** La boîte des pixels dessinés. */
function bounds({ data, width, height }: Picture) {
  const box = { left: width, top: height, right: 0, bottom: 0 };
  for (let index = 0; index < width * height; index++) {
    if (data[index * 4 + 3] !== 0) {
      const x = index % width;
      const y = Math.floor(index / width);
      box.left = Math.min(box.left, x);
      box.top = Math.min(box.top, y);
      box.right = Math.max(box.right, x + 1);
      box.bottom = Math.max(box.bottom, y + 1);
    }
  }
  return box;
}

/** Pose les pixels pleins de `part` ; ce qui dépasse de la case est perdu. */
function paste(cell: Picture, part: Picture, left: number, top: number): void {
  for (let index = 0; index < part.width * part.height; index++) {
    const x = left + (index % part.width);
    const y = top + Math.floor(index / part.width);
    const inside = x >= 0 && x < cell.width && y >= 0 && y < cell.height;
    if (inside && part.data[index * 4 + 3] !== 0) {
      cell.data.set(part.data.subarray(index * 4, index * 4 + 4), (y * cell.width + x) * 4);
    }
  }
}

/** Le vert de Motorizard devient le rouge de Koraidon, du plus sombre au plus clair. */
function reddened({ data, width, height }: Picture): Picture {
  const painted = Uint8Array.from(data);
  for (let index = 0; index < painted.length; index += 4) {
    const [red = 0, green = 0, blue = 0] = painted.subarray(index, index + 3);
    if (green > red + 12 && green >= blue) {
      const light = (red + green + blue) / 765;
      painted.set([Math.min(255, 120 + light * 230), 20 + light * 90, 20 + light * 80], index);
    }
  }
  return { data: painted, width, height };
}

/** Les bandes `red-<monture>`, neuf images de `CELL` pixels de côté. */
export async function mountStrips(
  redStrip: string,
  atlasOf: (species: string) => SpeciesAtlas,
): Promise<{ name: string; png: Buffer; frames: number }[]> {
  const red = await decode(redStrip);
  const walkOf = async (species: string) => {
    const { image, frameBox } = atlasOf(species);
    const sheet = await decode(image);
    return (direction: Direction, index: number): Picture => {
      const { x, y, w, h } = frameBox(`Walk-${direction}-${index}`);
      return crop(sheet, x, y, w, h);
    };
  };
  const bustOf = (direction: Direction): Picture => {
    const whole = crop(red, RED_FRAMES[direction] * RED_WIDTH, 0, RED_WIDTH, red.height);
    return crop(whole, 0, bounds(whole).top, RED_WIDTH, BUST_HEIGHT);
  };

  return Promise.all(
    MOUNTS.map(async ({ name, body, head, seats }) => {
      const walk = await walkOf(body);
      const headWalk = head === undefined ? null : await walkOf(head.species);
      const strip: Picture = {
        data: new Uint8Array(CELL * ORDER.length * CELL * 4),
        width: CELL * ORDER.length,
        height: CELL,
      };
      ORDER.forEach(([direction, step], slot) => {
        const seat = seats[direction];
        const still = bounds(walk(direction, seat.frames[0]));
        const frame = walk(direction, seat.frames[step]);
        const box = bounds(frame);
        const cell: Picture = {
          data: new Uint8Array(CELL * CELL * 4),
          width: CELL,
          height: CELL,
        };
        const left = CELL / 2 - Math.floor((still.left + still.right) / 2);
        const top = GROUND - still.bottom;
        const drawBody = () => paste(cell, head ? reddened(frame) : frame, left, top);
        const drawHead = () => {
          if (head === undefined || headWalk === null) {
            return;
          }
          const { height, x, y } = head.crop[direction];
          const whole = headWalk(direction, 0);
          const drawn = bounds(whole);
          const part = crop(whole, drawn.left, drawn.top, drawn.right - drawn.left, height);
          const headLeft =
            x === "centered" ? Math.floor((CELL - part.width) / 2) : left + box.left + x;
          paste(cell, part, headLeft, top + box.top + y);
        };
        // Red suit la moitié du bond : ni soudé à la bête, ni assis dans le vide.
        const bounce = Math.trunc((box.top - still.top) / 2);
        const drawRed = () =>
          paste(
            cell,
            bustOf(direction),
            (CELL - RED_WIDTH) / 2 + seat.right,
            GROUND - seat.up - BUST_HEIGHT + bounce,
          );
        const order = {
          South: [drawRed, drawBody, drawHead],
          North: [drawHead, drawBody, drawRed],
          West: [drawBody, drawHead, drawRed],
        } as const;
        for (const draw of order[direction]) {
          draw();
        }
        paste(strip, cell, slot * CELL, 0);
      });
      const { width, height } = strip;
      const png = await sharp(strip.data, { raw: { width, height, channels: 4 } })
        .png()
        .toBuffer();
      return { name, png, frames: ORDER.length };
    }),
  );
}
