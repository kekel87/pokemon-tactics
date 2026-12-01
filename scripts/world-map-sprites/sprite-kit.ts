/**
 * Outils de pixel art pour les sprites de la carte du monde (plan 253) : image RGBA en mémoire, cartes de pixels
 * en texte, collage, lecture et écriture PNG par `sharp`. Une case = un pixel de carte, jamais d'anticrénelage.
 */
import sharp from "sharp";

export interface Sprite {
  width: number;
  height: number;
  data: Uint8Array;
}

export type Rgba = readonly [number, number, number, number];
export type Palette = Readonly<Record<string, Rgba>>;

export function hex(value: string, alpha = 255): Rgba {
  const n = Number.parseInt(value.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, alpha];
}

export function createSprite(width: number, height: number, fill: Rgba = [0, 0, 0, 0]): Sprite {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data.set(fill, i * 4);
  }
  return { width, height, data };
}

export function setPixel(sprite: Sprite, x: number, y: number, color: Rgba): void {
  if (x < 0 || y < 0 || x >= sprite.width || y >= sprite.height) {
    return;
  }
  sprite.data.set(color, (y * sprite.width + x) * 4);
}

export function getPixel(sprite: Sprite, x: number, y: number): Rgba {
  const i = (y * sprite.width + x) * 4;
  return [
    sprite.data[i] ?? 0,
    sprite.data[i + 1] ?? 0,
    sprite.data[i + 2] ?? 0,
    sprite.data[i + 3] ?? 0,
  ];
}

/** Carte de pixels : une ligne par rangée, `.` = transparent, toute autre lettre doit exister dans la palette. */
export function pixelMap(rows: readonly string[], palette: Palette): Sprite {
  const width = Math.max(...rows.map((row) => row.length));
  const sprite = createSprite(width, rows.length);
  rows.forEach((row, y) => {
    [...row].forEach((char, x) => {
      if (char === ".") {
        return;
      }
      const color = palette[char];
      if (!color) {
        throw new Error(`Couleur inconnue « ${char} » (rangée ${y} : ${row})`);
      }
      setPixel(sprite, x, y, color);
    });
  });
  return sprite;
}

/** Colle `source` dans `target` en (x, y), alpha « source over » (les pixels opaques remplacent). */
export function blit(target: Sprite, source: Sprite, x: number, y: number): void {
  for (let sy = 0; sy < source.height; sy++) {
    for (let sx = 0; sx < source.width; sx++) {
      const [r, g, b, a] = getPixel(source, sx, sy);
      if (a === 0) {
        continue;
      }
      const tx = x + sx;
      const ty = y + sy;
      if (tx < 0 || ty < 0 || tx >= target.width || ty >= target.height) {
        continue;
      }
      if (a === 255) {
        setPixel(target, tx, ty, [r, g, b, a]);
        continue;
      }
      const [tr, tg, tb, ta] = getPixel(target, tx, ty);
      const alpha = a / 255;
      const outAlpha = alpha + (ta / 255) * (1 - alpha);
      const mix = (s: number, t: number) =>
        Math.round((s * alpha + t * (ta / 255) * (1 - alpha)) / (outAlpha || 1));
      setPixel(target, tx, ty, [mix(r, tr), mix(g, tg), mix(b, tb), Math.round(outAlpha * 255)]);
    }
  }
}

export function scale(sprite: Sprite, factor: number): Sprite {
  const out = createSprite(sprite.width * factor, sprite.height * factor);
  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      setPixel(out, x, y, getPixel(sprite, Math.floor(x / factor), Math.floor(y / factor)));
    }
  }
  return out;
}

export async function readPng(path: string): Promise<Sprite> {
  const { data, info } = await sharp(path)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data: new Uint8Array(data) };
}

export async function writePng(path: string, sprite: Sprite): Promise<void> {
  await sharp(Buffer.from(sprite.data), {
    raw: { width: sprite.width, height: sprite.height, channels: 4 },
  })
    .png({ compressionLevel: 9, palette: false })
    .toFile(path);
}
