/**
 * Décor posé par la carte du monde (plan 253), à la résolution de la carte ×2 comme les icônes : l'Océane sur l'eau
 * de Carmin sur Mer, et la bande de 4 images du panache de fumée du volcan de Cramois'Île (le volcan lui-même est
 * peint dans le relief par `scripts/world-map-relief.ts`).
 */
import { drawShape, drawWall, fillRect, INK, WALLS, WHITE } from "./buildings.js";
import { createSprite, hex, type Rgba, type Sprite, setPixel } from "./sprite-kit.js";

const RED = hex("#d84030");
const RED_LIGHT = hex("#f07060");
const NAVY = hex("#3060b8");
const NAVY_DARK = hex("#204890");
const PORTHOLE = hex("#68b0f0");
const FOAM = hex("#e8f8ff");
const FOAM_SHADE = hex("#a8d8f0");

function funnel(sprite: Sprite, x: number, top: number, height: number): void {
  drawShape(
    sprite,
    x,
    top,
    5,
    height,
    () => true,
    (_x, y, near) => {
      if (y === 1) {
        return INK;
      }
      if (y === 3) {
        return WHITE;
      }
      return near.left ? RED_LIGHT : RED;
    },
  );
}

/** Océane (S.S. Anne) de profil, proue à droite : coque bleue à hublots, deux ponts, deux cheminées, écume. */
function ship(): Sprite {
  const width = 48;
  const sprite = createSprite(width, 24);
  fillRect(sprite, 40, 1, 1, 11, INK);
  fillRect(sprite, 41, 2, 4, 2, RED);
  fillRect(sprite, 8, 4, 1, 8, INK);
  funnel(sprite, 19, 0, 9);
  funnel(sprite, 26, 0, 9);
  drawWall(sprite, 15, 7, 19, 5, WALLS.cream);
  fillRect(sprite, 15, 7, 19, 1, INK);
  for (let x = 17; x < 32; x += 3) {
    fillRect(sprite, x, 9, 2, 1, PORTHOLE);
  }
  drawWall(sprite, 9, 11, 32, 5, WALLS.cream);
  fillRect(sprite, 9, 11, 32, 1, INK);
  for (let x = 11; x < 39; x += 3) {
    fillRect(sprite, x, 13, 2, 1, PORTHOLE);
  }
  const hullTop = 14;
  const left = (y: number) => 1 + y * 0.5;
  const right = (y: number) => width - 1 - y * 1.1;
  drawShape(
    sprite,
    0,
    hullTop,
    width,
    8,
    (x, y) => x >= left(y) - 0.001 && x <= right(y) + 0.001,
    (x, y, near) => {
      if (y <= 1) {
        return WHITE;
      }
      if (y === 2) {
        return INK;
      }
      if (y === 4 && x % 4 === 1 && x > left(y) + 2 && x < right(y) - 2) {
        return WHITE;
      }
      return near.bottom || near.right ? NAVY_DARK : NAVY;
    },
  );
  for (let x = 2; x < width - 1; x++) {
    const wave = (x * 7) % 5;
    setPixel(sprite, x, 21, wave === 0 ? FOAM_SHADE : FOAM);
    if (wave < 2 || x > 38) {
      setPixel(sprite, x, 22, wave === 1 ? FOAM : FOAM_SHADE);
    }
    if (x > 40 && x % 2 === 0) {
      setPixel(sprite, x + 1, 20, FOAM);
    }
  }
  for (const x of [0, 1, 3, 6]) {
    setPixel(sprite, x, 22, FOAM_SHADE);
  }
  for (let x = 6; x < width - 6; x += 5) {
    setPixel(sprite, x, 23, FOAM_SHADE);
  }
  return sprite;
}

const SMOKE_WIDTH = 10;
const SMOKE_HEIGHT = 16;
const SMOKE_FRAMES = 4;
const SMOKE_SPACING = 8;
const SMOKE_LIGHT = hex("#e8e8f0");
const SMOKE_MAIN = hex("#c8c8d4");
const SMOKE_SHADE = hex("#a0a0b0");
const SMOKE_OUTLINE = hex("#78788c");

/**
 * Panache de fumée en bande horizontale de 4 images : des bouffées rondes espacées de 8 pixels montent de 2 pixels
 * par image (l'image 5 retombe sur l'image 1), grossissent, penchent avec le vent et s'effacent en haut.
 */
function smoke(): Sprite {
  const strip = createSprite(SMOKE_WIDTH * SMOKE_FRAMES, SMOKE_HEIGHT);
  for (let frame = 0; frame < SMOKE_FRAMES; frame++) {
    const puffs: { x: number; y: number; r: number }[] = [];
    for (let base = SMOKE_HEIGHT + SMOKE_SPACING; base > -SMOKE_SPACING; base -= SMOKE_SPACING) {
      const y = base - frame * (SMOKE_SPACING / SMOKE_FRAMES) - 1.5;
      const rise = Math.min(1, Math.max(0, 1 - y / SMOKE_HEIGHT));
      puffs.push({ x: 4 + rise * 1.2, y, r: 2.1 + rise * 1.6 });
    }
    const inside = (x: number, y: number) =>
      puffs.some((p) => (x - p.x) ** 2 + (y - p.y) ** 2 <= p.r * p.r);
    const frameSprite = createSprite(SMOKE_WIDTH, SMOKE_HEIGHT);
    drawShape(
      frameSprite,
      0,
      0,
      SMOKE_WIDTH,
      SMOKE_HEIGHT,
      inside,
      (x, _y, near) => {
        if (near.top || near.left) {
          return SMOKE_LIGHT;
        }
        return near.right || near.bottom || x > SMOKE_WIDTH / 2 + 1 ? SMOKE_SHADE : SMOKE_MAIN;
      },
      SMOKE_OUTLINE,
    );
    for (let y = 0; y < SMOKE_HEIGHT; y++) {
      const alpha = Math.round(255 * Math.min(1, 0.35 + (y / SMOKE_HEIGHT) * 1.0));
      for (let x = 0; x < SMOKE_WIDTH; x++) {
        const i = (y * SMOKE_WIDTH + x) * 4;
        if ((frameSprite.data[i + 3] ?? 0) === 0) {
          continue;
        }
        const color: Rgba = [
          frameSprite.data[i] ?? 0,
          frameSprite.data[i + 1] ?? 0,
          frameSprite.data[i + 2] ?? 0,
          alpha,
        ];
        setPixel(strip, frame * SMOKE_WIDTH + x, y, color);
      }
    }
  }
  return strip;
}

export function buildDecor(): Record<string, Sprite> {
  return { ship: ship(), smoke: smoke() };
}
