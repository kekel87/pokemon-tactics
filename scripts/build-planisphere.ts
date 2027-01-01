/**
 * Le planisphère du mode Aventure : les quatre cartes du monde réduites sur une même mer. À relancer quand l'une
 * d'elles est repeinte (`pack-world-map.ts`) : `tsx scripts/build-planisphere.ts`.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import sharp from "sharp";
import { CLOUD_CELL, CloudBank } from "../packages/app/src/adventure/world-map/cloud-bank";

const FOLDER = resolve(import.meta.dirname, "../packages/app/public/assets/world-map");
const WIDTH = 960;
const HEIGHT = 540;
/** La mer commune aux quatre atlas. */
const SEA = [0x20, 0x50, 0xa8] as const;
/** En deçà de cet écart, un pixel est encore la mer : le bord d'une carte ne se voit pas. */
const SEA_TOLERANCE = 30;
const COLOURS = 96;

interface Placement {
  readonly scale: number;
  readonly left: number;
  readonly top: number;
}

const ZONES: Readonly<Record<string, Placement>> = {
  japan: { scale: 0.148, left: 352, top: 30 },
  europe: { scale: 0.147, left: -14, top: 2 },
  unova: { scale: 0.115, left: 744, top: 160 },
  alola: { scale: 0.14, left: 722, top: 345 },
};

/** Les nuages se peignent trois fois plus grands, puis se réduisent avec le reste. */
const CLOUD_SCALE = 3;
/** L'est de l'Europe, que personne ne visite, sous les nuages. */
const CLOUDED: readonly (readonly [number, number])[] = [
  [290, -900],
  [276, -60],
  [262, 40],
  [272, 110],
  [262, 180],
  [270, 250],
  [256, 290],
  [254, 345],
  [266, 425],
  [222, 474],
  [150, 494],
  [70, 498],
  [20, 504],
  [-300, 520],
  [-300, 1300],
  [400, 1300],
  [392, 560],
  [380, 450],
  [396, 380],
  [400, 300],
  [372, 230],
  [384, 120],
  [372, 20],
  [384, -900],
];

interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

async function pasteZone(target: Buffer, zone: string, placement: Placement): Promise<void> {
  const { sprites } = JSON.parse(readFileSync(`${FOLDER}/world-map-${zone}.json`, "utf8")) as {
    sprites: { water: Rect; land: Rect };
  };
  const sheet = readFileSync(`${FOLDER}/world-map-${zone}.png`);
  const cut = ({ x, y, w, h }: Rect): Promise<Buffer> =>
    sharp(sheet).extract({ left: x, top: y, width: w, height: h }).png().toBuffer();
  const whole = await sharp(await cut(sprites.water))
    .composite([{ input: await cut(sprites.land) }])
    .png()
    .toBuffer();
  const { data, info } = await sharp(whole)
    .flatten({ background: { r: SEA[0], g: SEA[1], b: SEA[2] } })
    .resize(
      Math.round(sprites.land.w * placement.scale),
      Math.round(sprites.land.h * placement.scale),
    )
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const left = x + placement.left;
      const top = y + placement.top;
      if (left < 0 || top < 0 || left >= WIDTH || top >= HEIGHT) {
        continue;
      }
      const pixel = data.subarray((y * info.width + x) * info.channels).subarray(0, 3);
      const gap = SEA.reduce((sum, channel, index) => {
        return sum + Math.abs((pixel[index] ?? 0) - channel);
      }, 0);
      if (gap >= SEA_TOLERANCE) {
        target.set(pixel, (top * WIDTH + left) * 3);
      }
    }
  }
}

function paintClouds(): Promise<Buffer> {
  const width = WIDTH * CLOUD_SCALE;
  const height = HEIGHT * CLOUD_SCALE;
  const bank = new CloudBank(CLOUDED.map(([x, y]) => [x * CLOUD_SCALE, y * CLOUD_SCALE] as const));
  const pixels = Buffer.alloc(width * height * 4);
  for (let top = 0; top < height; top += CLOUD_CELL) {
    for (let left = 0; left < width; left += CLOUD_CELL) {
      if (bank.cellAt(left, top) === "clear") {
        continue;
      }
      const cell = bank.paintEdge(left, top);
      const columns = Math.min(CLOUD_CELL, width - left);
      for (let y = 0; y < Math.min(CLOUD_CELL, height - top); y++) {
        const start = y * CLOUD_CELL * 4;
        pixels.set(cell.subarray(start, start + columns * 4), ((top + y) * width + left) * 4);
      }
    }
  }
  return sharp(pixels, { raw: { width, height, channels: 4 } })
    .resize(WIDTH, HEIGHT)
    .png()
    .toBuffer();
}

const world = Buffer.alloc(WIDTH * HEIGHT * 3);
for (let index = 0; index < WIDTH * HEIGHT; index++) {
  world.set(SEA, index * 3);
}
for (const [zone, placement] of Object.entries(ZONES)) {
  await pasteZone(world, zone, placement);
}
const png = await sharp(world, { raw: { width: WIDTH, height: HEIGHT, channels: 3 } })
  .composite([{ input: await paintClouds() }])
  .png({ palette: true, colours: COLOURS, dither: 0 })
  .toBuffer();
writeFileSync(`${FOLDER}/planisphere.png`, png);
process.stdout.write(`planisphere.png : ${Math.round(png.length / 1024)} Ko\n`);
