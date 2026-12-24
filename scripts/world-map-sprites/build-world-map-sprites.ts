/**
 * Sprites de la carte du monde, Kanto et Johto (plan 253, étape 3 ; plan 322) : arbres repris de la P10 (sapins complétés), nuages,
 * icônes de villes et de lieux, décor posé par la carte (`decor/` : Océane, fumée du volcan en bande de 4 images), et la planche de contrôle à ×3 sur herbe (routes par-dessus) et sur mer.
 *
 * Source (hors git) : `assets-src/references/aventure/poc-carte/iterations/p10-kanto/sprites/arbres/`.
 * Chaque ville écrit aussi `towns/<id>-lights.png` (vitres en jaune chaud, même taille) et `planche-nuit.png`.
 * Sortie (hors git) : `assets-src/references/aventure/poc-carte/iterations/p11-kanto/sprites/`, lue par le paquet.
 *
 * Usage : npx tsx scripts/world-map-sprites/build-world-map-sprites.ts
 */
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import sharp from "sharp";
import { P10_DIR, P11_SPRITES_DIR } from "../world-map-frame.js";
import { glassMask } from "./buildings.js";
import { buildClouds } from "./clouds.js";
import { buildDecor } from "./decor.js";
import { buildPlaces } from "./places.js";
import {
  blit,
  createSprite,
  getPixel,
  hex,
  readPng,
  type Sprite,
  scale,
  setPixel,
  writePng,
} from "./sprite-kit.js";
import { buildTowns } from "./towns.js";

const ROOT = resolve(import.meta.dirname, "../..");
const TREES_SOURCE = resolve(ROOT, P10_DIR, "sprites/arbres");
const OUTPUT = resolve(ROOT, P11_SPRITES_DIR);

const TREES = {
  "snowy-pine": "sapin-enneige",
  pine: "sapin",
  broadleaf: "feuillu",
  "round-broadleaf": "feuillu-rond",
  palm: "palmier",
} as const;

/**
 * Le sapin P10 vient de deux metatiles dont l'étage bas manque : la couronne s'arrête net sur la rangée 19.
 * On referme l'étage en deux rangées qui rentrent vers le tronc, avec un dessous ombré, en reprenant les
 * couleurs du sprite (lettres = ordre d'apparition des couleurs dans le fichier, identique pour les deux sapins).
 */
const PINE_BASE_ROWS: Record<number, string> = {
  20: ".acdcdbbbbbbbbbbbbdcdca.",
  21: "...aaccccddddddccccaa...",
  22: ".....aaaaeeffeeaaaa.....",
};

function completePine(source: Sprite): Sprite {
  const out = createSprite(source.width, source.height);
  blit(out, source, 0, 0);
  const letters = new Map<string, readonly [number, number, number, number]>();
  const order = "abcdef";
  for (let y = 0; y < source.height; y++) {
    for (let x = 0; x < source.width; x++) {
      const color = getPixel(source, x, y);
      if (color[3] === 0) {
        continue;
      }
      const key = color.join(",");
      if (![...letters.values()].some((c) => c.join(",") === key)) {
        const letter = order[letters.size];
        if (letter) {
          letters.set(letter, color);
        }
      }
    }
  }
  for (const [row, pattern] of Object.entries(PINE_BASE_ROWS)) {
    const y = Number(row);
    [...pattern].forEach((char, x) => {
      const color = char === "." ? undefined : letters.get(char);
      setPixel(out, x, y, color ?? [0, 0, 0, 0]);
    });
  }
  return out;
}

async function buildTrees(): Promise<Record<string, Sprite>> {
  const trees: Record<string, Sprite> = {};
  for (const [id, source] of Object.entries(TREES)) {
    const sprite = await readPng(resolve(TREES_SOURCE, `${source}.png`));
    trees[id] = id === "pine" || id === "snowy-pine" ? completePine(sprite) : sprite;
  }
  return trees;
}

const BOARD_SCALE = 3;
const GAP = 16;
const LABEL_HEIGHT = 18;
const BACKGROUNDS = { herbe: hex("#78b850"), mer: hex("#3f86c8") };
const ROAD = hex("#e0c890");
/** Largeur d'une route et hauteur du nœud au-dessus du pied, en pixels de carte. */
const ROAD_WIDTH = 4;
const NODE_ABOVE_FOOT = 4;
/** Passage libre attendu au milieu du bas des villes, en pixels de carte. */
const PASSAGE = 6;

interface Entry {
  label: string;
  sprite: Sprite;
  road: boolean;
}

const slotWidth = (entry: Entry) =>
  Math.max(entry.sprite.width * BOARD_SCALE, Math.ceil((entry.label.length + 7) * 6.5)) + 24;

/**
 * Une rangée par groupe, sur herbe à gauche et sur mer à droite. Sur l'herbe, une route en croix passe PAR-DESSUS
 * chaque icône au niveau du nœud (un peu au-dessus du pied), comme sur la carte.
 */
async function buildBoard(groups: readonly (readonly Entry[])[]): Promise<Buffer> {
  const panelWidth = Math.max(
    ...groups.map((group) => group.reduce((sum, e) => sum + slotWidth(e) + GAP, GAP)),
  );
  const margin = (ROAD_WIDTH + 4) * BOARD_SCALE;
  const rowHeights = groups.map(
    (group) =>
      Math.max(...group.map((e) => e.sprite.height * BOARD_SCALE)) + margin + LABEL_HEIGHT + GAP,
  );
  const panelHeight = rowHeights.reduce((a, b) => a + b, GAP);
  const board = createSprite(panelWidth * 2 + GAP, panelHeight);
  const labels: string[] = [];

  Object.values(BACKGROUNDS).forEach((background, panel) => {
    const originX = panel * (panelWidth + GAP);
    for (let y = 0; y < panelHeight; y++) {
      for (let x = 0; x < panelWidth; x++) {
        setPixel(board, originX + x, y, background);
      }
    }
    let top = GAP;
    groups.forEach((group, row) => {
      const rowHeight = rowHeights[row] ?? 0;
      const foot = top + rowHeight - LABEL_HEIGHT - GAP - margin;
      let left = originX + GAP;
      for (const entry of group) {
        const slot = slotWidth(entry);
        const width = entry.sprite.width * BOARD_SCALE;
        const height = entry.sprite.height * BOARD_SCALE;
        const axis = left + Math.floor(slot / 2);
        blit(board, scale(entry.sprite, BOARD_SCALE), axis - Math.floor(width / 2), foot - height);
        if (entry.road && panel === 0) {
          const node = foot - NODE_ABOVE_FOOT * BOARD_SCALE;
          const half = (ROAD_WIDTH * BOARD_SCALE) / 2;
          for (let y = foot - height - margin; y < foot + margin; y++) {
            for (let x = axis - half; x < axis + half; x++) {
              setPixel(board, x, y, ROAD);
            }
          }
          for (let y = node - half; y < node + half; y++) {
            for (let x = left; x < left + slot; x++) {
              setPixel(board, x, y, ROAD);
            }
          }
        }
        labels.push(
          `<text x="${axis}" y="${foot + margin + 13}" text-anchor="middle">${entry.label} ${entry.sprite.width}×${entry.sprite.height}</text>`,
        );
        left += slot + GAP;
      }
      top += rowHeight;
    });
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${board.width}" height="${board.height}"><style>text{font:11px 'Liberation Sans',sans-serif;fill:#fff;paint-order:stroke;stroke:#203020;stroke-width:3px}</style>${labels.join("")}</svg>`;
  return sharp(Buffer.from(board.data), {
    raw: { width: board.width, height: board.height, channels: 4 },
  })
    .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
    .png()
    .toBuffer();
}

/** Villes dont un bâtiment occupe le passage du bas, sur l'axe : la route le recouvrira. */
function blockedPassages(towns: Record<string, Sprite>): string[] {
  return Object.entries(towns).flatMap(([id, sprite]) => {
    const axis = sprite.width / 2;
    for (let y = sprite.height - PASSAGE; y < sprite.height; y++) {
      for (let x = axis - PASSAGE / 2; x < axis + PASSAGE / 2; x++) {
        if (getPixel(sprite, x, y)[3] > 0) {
          return [`${id} : passage occupé en (${x}, ${y})`];
        }
      }
    }
    return [];
  });
}

const NIGHT_TINT = [88, 104, 168] as const;
const NIGHT_GRASS = hex("#78b850");
const NIGHT_COLUMNS = 4;

/** Villes assombries (teinte nuit multipliée) avec leur masque de lumière par-dessus, à ×3, sur herbe de nuit. */
async function buildNightBoard(
  towns: Record<string, Sprite>,
  masks: Record<string, Sprite>,
): Promise<Buffer> {
  const entries = Object.entries(towns);
  const cellWidth = Math.max(...entries.map(([, s]) => s.width)) * BOARD_SCALE + GAP * 2;
  const cellHeight =
    Math.max(...entries.map(([, s]) => s.height)) * BOARD_SCALE + GAP + LABEL_HEIGHT;
  const rows = Math.ceil(entries.length / NIGHT_COLUMNS);
  const board = createSprite(cellWidth * NIGHT_COLUMNS, cellHeight * rows + GAP);
  const grass = NIGHT_GRASS.map((v, i) =>
    i < 3 ? Math.round((v * (NIGHT_TINT[i] ?? 255)) / 255) : v,
  );
  for (let y = 0; y < board.height; y++) {
    for (let x = 0; x < board.width; x++) {
      setPixel(board, x, y, [grass[0] ?? 0, grass[1] ?? 0, grass[2] ?? 0, 255]);
    }
  }
  const labels: string[] = [];
  entries.forEach(([id, sprite], index) => {
    const night = createSprite(sprite.width, sprite.height);
    for (let y = 0; y < sprite.height; y++) {
      for (let x = 0; x < sprite.width; x++) {
        const [r, g, b, a] = getPixel(sprite, x, y);
        setPixel(night, x, y, [
          Math.round((r * NIGHT_TINT[0]) / 255),
          Math.round((g * NIGHT_TINT[1]) / 255),
          Math.round((b * NIGHT_TINT[2]) / 255),
          a,
        ]);
      }
    }
    const mask = masks[id];
    if (mask) {
      blit(night, mask, 0, 0);
    }
    const originX = (index % NIGHT_COLUMNS) * cellWidth;
    const bottom =
      Math.floor(index / NIGHT_COLUMNS) * cellHeight + GAP + (cellHeight - GAP - LABEL_HEIGHT);
    const big = scale(night, BOARD_SCALE);
    blit(board, big, originX + Math.floor((cellWidth - big.width) / 2), bottom - big.height);
    labels.push(
      `<text x="${originX + cellWidth / 2}" y="${bottom + 13}" text-anchor="middle">${id}</text>`,
    );
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${board.width}" height="${board.height}"><style>text{font:11px 'Liberation Sans',sans-serif;fill:#fff;paint-order:stroke;stroke:#101830;stroke-width:3px}</style>${labels.join("")}</svg>`;
  return sharp(Buffer.from(board.data), {
    raw: { width: board.width, height: board.height, channels: 4 },
  })
    .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
    .png()
    .toBuffer();
}

async function main(): Promise<void> {
  for (const dir of ["trees", "clouds", "towns", "places", "decor"]) {
    mkdirSync(resolve(OUTPUT, dir), { recursive: true });
  }
  const trees = await buildTrees();
  const clouds = buildClouds();
  const towns = buildTowns();
  const places = buildPlaces();
  const decor = buildDecor();
  const written: string[] = [];
  for (const [folder, sprites] of Object.entries({ trees, clouds, towns, places, decor })) {
    for (const [id, sprite] of Object.entries(sprites)) {
      await writePng(resolve(OUTPUT, folder, `${id}.png`), sprite);
      written.push(`${folder}/${id}.png ${sprite.width}×${sprite.height}`);
    }
  }
  const masks: Record<string, Sprite> = {};
  for (const [id, sprite] of Object.entries(towns)) {
    const mask = glassMask(sprite);
    masks[id] = mask;
    await writePng(resolve(OUTPUT, "towns", `${id}-lights.png`), mask);
  }
  await sharp(await buildNightBoard(towns, masks)).toFile(resolve(OUTPUT, "planche-nuit.png"));
  const entries = (sprites: Record<string, Sprite>): Entry[] =>
    Object.entries(sprites).map(([label, sprite]) => ({ label, sprite, road: true }));
  const townEntries = entries(towns);
  const placeEntries = entries(places);
  const board = await buildBoard([
    townEntries.slice(0, 4),
    townEntries.slice(4, 7),
    townEntries.slice(7, 9),
    townEntries.slice(9, 11),
    ...[11, 14, 17].map((from) => townEntries.slice(from, from + 3)),
    townEntries.slice(20),
    placeEntries.slice(0, 4),
    placeEntries.slice(4),
    Object.entries(decor).map(([label, sprite]) => ({ label, sprite, road: false })),
  ]);
  await sharp(board).toFile(resolve(OUTPUT, "planche.png"));
  console.log(written.join("\n"));
  console.log(blockedPassages(towns).join("\n") || "passages libres");
  console.log(`planche.png → ${OUTPUT}`);
}

await main();
