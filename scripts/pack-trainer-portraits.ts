/**
 * Empaquette les portraits de personnages d'Aventure et les icônes d'objets d'Aventure (plan 255) :
 *   - `trainer-portraits.png` + `trainer-portraits.json` : sprites de dresseurs de Pokémon Showdown
 *     (80×80, variantes Gen 3 quand elles existent), `assets-src/sprites/trainer-portraits/<id>.png` ;
 *   - `adventure-items.png` + `adventure-items.json` : icônes PokeAPI/sprites, `assets-src/sprites/adventure-items/<id>.png`.
 * Les sources restent hors git ; seuls les atlas sont commités.
 *
 * Format JSON : `{ imageHash, cell?, frames: { <id>: { x, y, w, h } }, credits: { <id>: "<source>" } }`.
 *
 * Usage : pnpm pack-trainer-portraits
 */
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";
import { contentHash } from "./content-hash.js";

const ROOT = resolve(import.meta.dirname, "..");
const SOURCES = join(ROOT, "assets-src/sprites");
const OUT_DIR = join(ROOT, "packages/app/public/assets/sprites");
const PORTRAIT_SIZE = 80;
const PORTRAIT_COLS = 6;
const ITEM_CELL = 32;
const ITEM_COLS = 8;
const GAME_FREAK = "Game Freak (via Pokémon Showdown)";
/** Artistes crédités par Showdown (`sprites/trainers/index.php`) ; sans entrée, le sprite vient du jeu. */
const PORTRAIT_ARTISTS: Readonly<Record<string, string>> = {
  charon: "kyledove (via Pokémon Showdown)",
  clerk: "kyledove (via Pokémon Showdown, sprite de Beni)",
  elm: "kyledove (via Pokémon Showdown)",
  mom: "kyledove (via Pokémon Showdown)",
  "mr-briney": "kyledove (via Pokémon Showdown)",
  nurse: "kyledove (via Pokémon Showdown)",
  rowan: "kyledove (via Pokémon Showdown)",
  nemona: "Pokémon Showdown",
  arven: "Pokémon Showdown",
  penny: "Pokémon Showdown",
  clavell: "Pokémon Showdown",
  jacq: "Pokémon Showdown",
  geeta: "Pokémon Showdown",
  katy: "Pokémon Showdown",
  brassius: "Pokémon Showdown",
  iono: "Pokémon Showdown",
  kofu: "Pokémon Showdown",
  larry: "Pokémon Showdown",
  ryme: "Pokémon Showdown",
  tulip: "Pokémon Showdown",
  grusha: "Pokémon Showdown",
  rika: "Pokémon Showdown",
  poppy: "Pokémon Showdown",
  hassel: "Pokémon Showdown",
  giacomo: "Pokémon Showdown",
  mela: "Pokémon Showdown",
  atticus: "Pokémon Showdown",
  ortega: "Pokémon Showdown",
  eri: "Pokémon Showdown",
  "sada-ai": "Pokémon Showdown",
  "star-grunt": "Pokémon Showdown",
  bea: "Brumirage (via Pokémon Showdown)",
  bede: "Brumirage (via Pokémon Showdown)",
  gordie: "Brumirage (via Pokémon Showdown)",
  hop: "Brumirage (via Pokémon Showdown)",
  kabu: "Brumirage (via Pokémon Showdown)",
  leon: "Brumirage (via Pokémon Showdown)",
  magnolia: "Brumirage (via Pokémon Showdown)",
  marnie: "Brumirage (via Pokémon Showdown)",
  milo: "Brumirage (via Pokémon Showdown)",
  nessa: "Brumirage (via Pokémon Showdown)",
  oleana: "Brumirage (via Pokémon Showdown)",
  opal: "Brumirage (via Pokémon Showdown)",
  piers: "Brumirage (via Pokémon Showdown)",
  raihan: "Brumirage (via Pokémon Showdown)",
  rose: "Brumirage (via Pokémon Showdown)",
  sonia: "Brumirage (via Pokémon Showdown)",
  sordward: "Brumirage (via Pokémon Showdown)",
  "yell-grunt": "Brumirage (via Pokémon Showdown)",
  doctor: "Brumirage (via Pokémon Showdown)",
  cabbie: "kyledove (via Pokémon Showdown)",
  postman: "kyledove (via Pokémon Showdown)",
  "backpacker-galar": "kyledove (via Pokémon Showdown)",
  "dancer-galar": "kyledove (via Pokémon Showdown)",
  "fisher-galar": "kyledove (via Pokémon Showdown)",
  model: "kyledove (via Pokémon Showdown)",
  musician: "kyledove (via Pokémon Showdown)",
  "rail-staff": "kyledove (via Pokémon Showdown)",
  "gym-trainer": "kyledove (via Pokémon Showdown, sprite d'un employé de la Ligue)",
};
const ITEM_CREDIT = "PokeAPI/sprites";

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function listIds(directory: string): string[] {
  if (!existsSync(directory)) {
    throw new Error(`source manquante : ${directory}`);
  }
  return readdirSync(directory)
    .filter((file) => file.endsWith(".png"))
    .map((file) => file.slice(0, -4))
    .sort();
}

async function writeSheet(
  name: string,
  cells: { id: string; input: Buffer }[],
  cell: number,
  cols: number,
): Promise<{ frames: Record<string, Rect>; imageHash: string }> {
  const rows = Math.ceil(cells.length / cols);
  const frames: Record<string, Rect> = {};
  const composites = cells.map(({ id, input }, index) => {
    const left = (index % cols) * cell;
    const top = Math.floor(index / cols) * cell;
    frames[id] = { x: left, y: top, w: cell, h: cell };
    return { input, left, top };
  });
  const sheet = await sharp({
    create: {
      width: cols * cell,
      height: rows * cell,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(composites)
    .png({ compressionLevel: 9 })
    .toBuffer();
  writeFileSync(join(OUT_DIR, `${name}.png`), sheet);
  return { frames, imageHash: contentHash(sheet) };
}

async function packPortraits(): Promise<number> {
  const directory = join(SOURCES, "trainer-portraits");
  const cells: { id: string; input: Buffer }[] = [];
  const credits: Record<string, string> = {};
  for (const id of listIds(directory)) {
    const input = await sharp(join(directory, `${id}.png`))
      .ensureAlpha()
      .png()
      .toBuffer();
    const { width, height } = await sharp(input).metadata();
    if (width !== PORTRAIT_SIZE || height !== PORTRAIT_SIZE) {
      throw new Error(
        `portrait ${id} : ${width}×${height}, ${PORTRAIT_SIZE}×${PORTRAIT_SIZE} attendu`,
      );
    }
    cells.push({ id, input });
    credits[id] = PORTRAIT_ARTISTS[id] ?? GAME_FREAK;
  }
  const { frames, imageHash } = await writeSheet(
    "trainer-portraits",
    cells,
    PORTRAIT_SIZE,
    PORTRAIT_COLS,
  );
  writeFileSync(
    join(OUT_DIR, "trainer-portraits.json"),
    JSON.stringify({ imageHash, frames, credits }),
  );
  return cells.length;
}

/** Icône centrée dans une cellule de `ITEM_CELL` px ; les images plus grandes sont réduites. */
async function itemCell(file: string): Promise<Buffer> {
  const resized = await sharp(file)
    .ensureAlpha()
    .resize(ITEM_CELL, ITEM_CELL, { fit: "inside", withoutEnlargement: true, kernel: "lanczos3" })
    .png()
    .toBuffer();
  return sharp({
    create: {
      width: ITEM_CELL,
      height: ITEM_CELL,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: resized, gravity: "centre" }])
    .png()
    .toBuffer();
}

async function packItems(): Promise<number> {
  const directory = join(SOURCES, "adventure-items");
  const cells: { id: string; input: Buffer }[] = [];
  const credits: Record<string, string> = {};
  for (const id of listIds(directory)) {
    cells.push({ id, input: await itemCell(join(directory, `${id}.png`)) });
    credits[id] = ITEM_CREDIT;
  }
  const { frames, imageHash } = await writeSheet("adventure-items", cells, ITEM_CELL, ITEM_COLS);
  writeFileSync(
    join(OUT_DIR, "adventure-items.json"),
    JSON.stringify({ imageHash, cell: ITEM_CELL, frames, credits }),
  );
  return cells.length;
}

async function main(): Promise<void> {
  const portraits = await packPortraits();
  const items = await packItems();
  console.log(
    `${portraits} portraits → trainer-portraits.png, ${items} icônes → adventure-items.png`,
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
