/**
 * Empaquette la carte du monde de chaque région (plans 253 et 322) : un atlas PNG et son manifeste JSON, seuls
 * commités (les sources restent hors git, `decision-1222`).
 *
 * Sources :
 *   - calques du prototype P17 pour le Japon (`P17_JAPAN_DIR/layers`), ceux de Kanto retouchés par `world-map-relief.ts`
 *     (volcan de Cramois'Île, lac de la Caverne Azurée) ;
 *   - Red à pied et à vélo, Surf et Goélise du P10 (`P10_DIR/sprites`) ;
 *   - arbres, nuages, icônes de villes et de lieux, décor refaits pour le jeu (`P11_SPRITES_DIR`,
 *     `scripts/world-map-sprites/`) ;
 *   - Pokémon du décor tirés des sprites PMD déjà empaquetés (`sprites-<fichier>.bin`, `PMD_STRIPS`).
 *
 * Les calques sont recadrés puis agrandis ×`WORLD_MAP_SCALE` au plus proche voisin : la carte grandit, les
 * sprites gardent leur taille.
 *
 * Usage : pnpm pack-world-map          (toutes les régions)
 *         pnpm pack-world-map unova    (une seule ; johto refait la carte commune du Japon)
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import sharp from "sharp";
import {
  isInJapan,
  JAPAN_REGIONS,
  JAPAN_ZONE,
} from "../packages/app/src/adventure/world-map/japan-map.js";
import {
  CINNABAR_CRATER,
  JAPAN_ATLAS,
  REGION_MAP_LOOKS,
} from "../packages/app/src/adventure/world-map/region-map-look.js";
import type {
  WorldMapAtlas,
  WorldMapAtlasRect,
} from "../packages/app/src/adventure/world-map/world-map-atlas.js";
import type { WorldMap } from "../packages/core/src/index.js";
import { WorldMapNodeKind } from "../packages/core/src/index.js";
import {
  AdventureRegionId,
  loadAlolaWorldMap,
  loadGalarWorldMap,
  loadHoennWorldMap,
  loadJohtoWorldMap,
  loadKalosWorldMap,
  loadKantoWorldMap,
  loadPaldeaWorldMap,
  loadSinnohWorldMap,
  loadUnovaWorldMap,
} from "../packages/data/src/index.js";
import { contentHash } from "./content-hash.js";
import {
  ALOLA_FRAME,
  GALAR_FRAME,
  HOENN_FRAME,
  JOHTO_FRAME,
  KALOS_FRAME,
  KANTO_FRAME,
  P10_DIR,
  P11_SPRITES_DIR,
  P12_UNOVA_DIR,
  P13_KALOS_DIR,
  P14_ALOLA_DIR,
  P15_GALAR_DIR,
  P16_PALDEA_DIR,
  P17_JAPAN_DIR,
  PALDEA_FRAME,
  SINNOH_FRAME,
  UNOVA_FRAME,
  WORLD_MAP_SCALE,
} from "./world-map-frame.js";
import {
  carveLake,
  fillLake,
  Relief,
  type ReliefLayer,
  raiseShore,
  raiseVolcano,
} from "./world-map-relief.js";

const ROOT = resolve(import.meta.dirname, "..");
const OUT_DIR = resolve(ROOT, "packages/app/public/assets/world-map");
const SPRITES_DIR = resolve(ROOT, "packages/app/public/assets/sprites");
const PADDING = 1;

interface Piece {
  name: string;
  png: Buffer;
  w: number;
  h: number;
  frames: number;
  scale?: number;
}

async function piece(name: string, input: Buffer | string, frames = 1): Promise<Piece> {
  const png = await sharp(input).png().toBuffer();
  const { width, height } = await sharp(png).metadata();
  if (!width || !height) {
    throw new Error(`image vide : ${name}`);
  }
  return { name, png, w: width, h: height, frames };
}

function requireFile(path: string): string {
  if (!existsSync(path)) {
    throw new Error(`source manquante : ${path}`);
  }
  return path;
}

interface Frame {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Un calque P10 recadré sur la région, en RGBA brut à la résolution du prototype. */
async function frameLayer(file: string, frame: Frame, sources = P10_DIR): Promise<ReliefLayer> {
  const { data, info } = await sharp(requireFile(resolve(ROOT, sources, "layers", file)))
    .extract({
      left: frame.x,
      top: frame.y,
      width: frame.width,
      height: frame.height,
    })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/** Un calque retouché, agrandi ×`WORLD_MAP_SCALE` au plus proche voisin. */
async function layer(name: string, raw: ReliefLayer): Promise<Piece> {
  const png = await sharp(raw.data, { raw: { width: raw.width, height: raw.height, channels: 4 } })
    .resize({
      width: raw.width * WORLD_MAP_SCALE,
      height: raw.height * WORLD_MAP_SCALE,
      kernel: "nearest",
    })
    .png()
    .toBuffer();
  return piece(name, png);
}

/**
 * Retouches du relief de Kanto (recettes du 2026-12-01) : le volcan de Cramois'Île s'élève au nord-ouest de la ville, son
 * cratère sous le panache ; un lac s'étend devant la Caverne Azurée, entre la Route 4 et l'entrée.
 */
function retouchKanto(water: ReliefLayer, land: ReliefLayer): void {
  const relief = new Relief(water, land, KANTO_FRAME);
  raiseVolcano(relief, {
    x: CINNABAR_CRATER.x / WORLD_MAP_SCALE,
    y: CINNABAR_CRATER.y / WORLD_MAP_SCALE,
    craterRadius: 3,
    rim: 2100,
    crater: 500,
    // l'île grandit au nord-ouest, côté libre : l'étape d'eau de la Route 21 (413,7 ; 622,4) reste en mer
    widen: [
      { x: 398, y: 627, radiusX: 12, radiusY: 17 },
      { x: 405, y: 630, radiusX: 6, radiusY: 3.5 },
    ],
  });
  carveLake(relief, { x: 659.4, y: 333, radiusX: 10, radiusY: 6.5 });
}

/**
 * Le prototype creuse un lac sous chaque ville posée dans un creux de la Carte d'Émeraude, et en pose trois à cheval
 * sur la côte (Clémenti-Ville, Lavandia, Nénucrique) : terre ferme ici.
 */
function retouchHoenn(water: ReliefLayer, land: ReliefLayer): void {
  const relief = new Relief(water, land, HOENN_FRAME);
  for (const [x, y] of [
    [339, 2297],
    [399, 2297],
    [489, 2297],
    [579, 2327],
    [669, 2267],
  ] as const) {
    fillLake(relief, { x: x - HOENN_FRAME.x, y: y - HOENN_FRAME.y });
  }
  raiseShore(relief, { x: 398, y: 123, radiusX: 19, radiusY: 13 });
  raiseShore(relief, { x: 481, y: 350, radiusX: 13, radiusY: 14 });
  raiseShore(relief, { x: 569, y: 647, radiusX: 11, radiusY: 15 });
}

interface RegionAtlas {
  /** Dossier des calques, quand ce n'est pas celui du P10. */
  readonly sources?: string;
  readonly frame: Frame;
  readonly loadMap: () => Promise<WorldMap>;
  readonly retouch?: (water: ReliefLayer, land: ReliefLayer) => void;
  /** Décor posé par la carte (`region-map-look.ts`) : l'Océane, la fumée du volcan. */
  readonly decor: readonly string[];
}

const REGION_ATLASES: Readonly<Record<AdventureRegionId, RegionAtlas>> = {
  [AdventureRegionId.Kanto]: {
    frame: KANTO_FRAME,
    loadMap: loadKantoWorldMap,
    retouch: retouchKanto,
    decor: ["ship", "smoke"],
  },
  [AdventureRegionId.Johto]: { frame: JOHTO_FRAME, loadMap: loadJohtoWorldMap, decor: [] },
  [AdventureRegionId.Hoenn]: {
    frame: HOENN_FRAME,
    loadMap: loadHoennWorldMap,
    retouch: retouchHoenn,
    decor: ["smoke"],
  },
  [AdventureRegionId.Sinnoh]: { frame: SINNOH_FRAME, loadMap: loadSinnohWorldMap, decor: [] },
  [AdventureRegionId.Unova]: {
    sources: P12_UNOVA_DIR,
    frame: UNOVA_FRAME,
    loadMap: loadUnovaWorldMap,
    decor: [],
  },
  [AdventureRegionId.Kalos]: {
    sources: P13_KALOS_DIR,
    frame: KALOS_FRAME,
    loadMap: loadKalosWorldMap,
    decor: [],
  },
  [AdventureRegionId.Alola]: {
    sources: P14_ALOLA_DIR,
    frame: ALOLA_FRAME,
    loadMap: loadAlolaWorldMap,
    decor: [],
  },
  [AdventureRegionId.Paldea]: {
    sources: P16_PALDEA_DIR,
    frame: PALDEA_FRAME,
    loadMap: loadPaldeaWorldMap,
    decor: [],
  },
  [AdventureRegionId.Galar]: {
    sources: P15_GALAR_DIR,
    frame: GALAR_FRAME,
    loadMap: loadGalarWorldMap,
    decor: [],
  },
};

async function terrainLayers({ frame, retouch, sources }: RegionAtlas): Promise<Piece[]> {
  const water = await frameLayer("01-eau.png", frame, sources);
  const land = await frameLayer("02-terre.png", frame, sources);
  retouch?.(water, land);
  return Promise.all([layer("water", water), layer("land", land)]);
}

/**
 * Les PNG d'un dossier de sprites, `keep` choisissant ceux qui partent au paquet ; `frames` donne le nombre
 * d'images d'une bande.
 */
async function folder(
  prefix: string,
  dir: string,
  { keep = () => true, frames = {} }: FolderOptions = {},
): Promise<Piece[]> {
  const path = resolve(ROOT, P11_SPRITES_DIR, dir);
  const names = readdirSync(requireFile(path))
    .filter((file) => file.endsWith(".png"))
    .map((file) => basename(file, ".png"))
    .filter(keep)
    .sort();
  return Promise.all(
    names.map((name) => piece(`${prefix}-${name}`, join(path, `${name}.png`), frames[name] ?? 1)),
  );
}

interface FolderOptions {
  readonly keep?: (name: string) => boolean;
  readonly frames?: Readonly<Record<string, number>>;
}

/** Les villes et les styles de lieu des cartes : les seules icônes de son atlas. */
function siteIcons(maps: readonly WorldMap[]): {
  towns: ReadonlySet<string>;
  styles: ReadonlySet<string>;
} {
  const nodes = maps.flatMap((map) => map.nodes);
  const towns = nodes.filter((node) => node.kind === WorldMapNodeKind.Town);
  return {
    towns: new Set(towns.map(({ id }) => id)),
    styles: new Set(nodes.flatMap((node) => ("style" in node ? (node.style ?? []) : []))),
  };
}

/** Images d'une bande : la fumée du volcan de Cramois'Île. */
const DECOR_FRAMES: Readonly<Record<string, number>> = { smoke: 4 };

/** Le paquet de sprites PMD déjà empaqueté (plan 267) : son manifeste, puis chaque fichier lu à la demande. */
interface PmdSprites {
  readonly manifest: {
    files: Record<string, { json: [number, number] }>;
    atlas: Record<string, { file: string; image: [number, number] }>;
  };
  /** Octets et JSON (bloc gzip décompressé) de chaque fichier déjà lu. */
  readonly files: Map<string, { bytes: Buffer; jsonById: Record<string, unknown> }>;
}

function readPmdSprites(): PmdSprites {
  return {
    manifest: JSON.parse(readFileSync(join(SPRITES_DIR, "sprites-manifest.json"), "utf8")),
    files: new Map(),
  };
}

/** L'atlas WebP et le JSON d'une espèce, lus dans `sprites-<fichier>.bin`. */
function pmdAtlas(
  { manifest, files }: PmdSprites,
  species: string,
): { image: Buffer; json: unknown } {
  const entry = manifest.atlas[species];
  const descriptor = entry ? manifest.files[entry.file] : undefined;
  if (!(entry && descriptor)) {
    throw new Error(`espèce absente du paquet de sprites : ${species}`);
  }
  let file = files.get(entry.file);
  if (!file) {
    const bytes = readFileSync(join(SPRITES_DIR, `sprites-${entry.file}.bin`));
    const [offset, length] = descriptor.json;
    const jsonById = JSON.parse(
      gunzipSync(bytes.subarray(offset, offset + length)).toString("utf8"),
    );
    file = { bytes, jsonById };
    files.set(entry.file, file);
  }
  const [offset, length] = entry.image;
  return { image: file.bytes.subarray(offset, offset + length), json: file.jsonById[species] };
}

/** Une image d'une animation PMD : animation, direction, indice. */
type PmdFrame = readonly [animation: string, direction: string, index: number];

/**
 * Pokémon du décor tirés des sprites PMD : images choisies à l'œil sur une planche agrandie (vol de côté,
 * Taupiqueur qui creuse puis se montre, Magicarpe qui saute).
 */
const PMD_STRIPS: readonly { name: string; species: string; frames: readonly PmdFrame[] }[] = [
  {
    name: "bird-pidgeotto",
    species: "pidgeotto",
    frames: [
      ["FlapAround", "East", 0],
      ["FlapAround", "East", 1],
    ],
  },
  {
    name: "bird-butterfree",
    species: "butterfree",
    frames: [
      ["FlapAround", "East", 0],
      ["FlapAround", "East", 1],
      ["FlapAround", "East", 2],
    ],
  },
  {
    name: "bird-zubat",
    species: "zubat",
    frames: [0, 1, 2, 3].map((index) => ["Hover", "East", index] as const),
  },
  {
    name: "critter-diglett",
    species: "diglett",
    frames: [
      ["Walk", "South", 0],
      ["Walk", "South", 1],
      ["Walk", "South", 2],
      ["Idle", "South", 0],
      ["Idle", "South", 1],
    ],
  },
  {
    name: "sleeper-snorlax",
    species: "snorlax",
    frames: [
      ["Sleep", "South", 0],
      ["Sleep", "South", 1],
    ],
  },
  {
    name: "critter-magikarp",
    species: "magikarp",
    frames: [1, 2, 3, 4, 5, 6, 7, 8].map((index) => ["Hop", "East", index] as const),
  },
  ...["wailmer", "lapras", "wailord"].map((species) => ({
    name: `swimmer-${species}`,
    species,
    frames: [0, 1, 2, 3].map((index) => ["Walk", "East", index] as const),
  })),
];

/**
 * Une bande d'images PMD de même taille : chaque cellule est centrée sur un cadre commun (les cellules PMD
 * partagent leur centre, même d'une animation à l'autre), puis la bande est rognée à la boîte de leurs pixels opaques.
 */
async function pmdStrip(
  pmd: PmdSprites,
  name: string,
  species: string,
  frames: readonly PmdFrame[],
): Promise<Piece> {
  const { image: atlasImage, json } = pmdAtlas(pmd, species);
  const atlasJson = json as {
    frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }>;
  };
  const rects = frames.map(([animation, direction, index]) => {
    const frame = atlasJson.frames[`${animation}-${direction}-${index}`]?.frame;
    if (!frame) {
      throw new Error(`${species} : image ${animation}-${direction}-${index} absente`);
    }
    return frame;
  });
  const cellW = Math.max(...rects.map((rect) => rect.w));
  const cellH = Math.max(...rects.map((rect) => rect.h));
  const cells = await Promise.all(
    rects.map(async (rect) =>
      sharp({ create: { width: cellW, height: cellH, channels: 4, background: "#0000" } })
        .composite([
          {
            input: await sharp(atlasImage)
              .extract({ left: rect.x, top: rect.y, width: rect.w, height: rect.h })
              .png()
              .toBuffer(),
            left: Math.floor((cellW - rect.w) / 2),
            top: Math.floor((cellH - rect.h) / 2),
          },
        ])
        .png()
        .toBuffer(),
    ),
  );
  // boîte commune des pixels opaques, pour que les images restent alignées
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = -1;
  let bottom = -1;
  for (const cell of cells) {
    const { data, info } = await sharp(cell).raw().toBuffer({ resolveWithObject: true });
    for (let y = 0; y < info.height; y++) {
      for (let x = 0; x < info.width; x++) {
        if ((data[(y * info.width + x) * info.channels + 3] ?? 0) === 0) {
          continue;
        }
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
      }
    }
  }
  const w = right - left + 1;
  const h = bottom - top + 1;
  const strip = await sharp({
    create: { width: w * cells.length, height: h, channels: 4, background: "#0000" },
  })
    .composite(
      await Promise.all(
        cells.map(async (cell, index) => ({
          input: await sharp(cell).extract({ left, top, width: w, height: h }).png().toBuffer(),
          left: index * w,
          top: 0,
        })),
      ),
    )
    .png()
    .toBuffer();
  return piece(name, strip, cells.length);
}

/** Rangement en étagères, du plus haut au plus bas, sur la largeur des calques. */
function shelfPack(
  pieces: Piece[],
  width: number,
): { placed: Map<string, WorldMapAtlasRect>; height: number } {
  const placed = new Map<string, WorldMapAtlasRect>();
  let x = 0;
  let y = 0;
  let shelf = 0;
  for (const p of [...pieces].sort((a, b) => b.h - a.h)) {
    if (p.w > width) {
      throw new Error(`${p.name} plus large que l'atlas`);
    }
    if (x + p.w > width) {
      x = 0;
      y += shelf + PADDING;
      shelf = 0;
    }
    placed.set(p.name, {
      x,
      y,
      w: p.w,
      h: p.h,
      frames: p.frames,
      ...(p.scale === undefined ? {} : { scale: p.scale }),
    });
    x += p.w + PADDING;
    shelf = Math.max(shelf, p.h);
  }
  return { placed, height: y + shelf };
}

/** Un atlas à écrire : ses calques de terrain, et les cartes dont il porte les icônes. */
interface AtlasSource {
  readonly name: string;
  readonly width: number;
  readonly terrain: () => Promise<Piece[]>;
  readonly loadMaps: readonly (() => Promise<WorldMap>)[];
  readonly decor: readonly string[];
}

function regionSource(id: AdventureRegionId): AtlasSource {
  const region = REGION_ATLASES[id];
  return {
    name: REGION_MAP_LOOKS[id].atlas,
    width: region.frame.width * WORLD_MAP_SCALE,
    terrain: () => terrainLayers(region),
    loadMaps: [region.loadMap],
    decor: region.decor,
  };
}

/** Le terrain des quatre régions d'un seul tenant, retouches comprises ; le jeu l'agrandit, l'atlas serait trop grand. */
async function japanLayers(): Promise<Piece[]> {
  const zone = { x: 0, y: 0, ...JAPAN_ZONE };
  const water = await frameLayer("01-eau.png", zone, P17_JAPAN_DIR);
  const land = await frameLayer("02-terre.png", zone, P17_JAPAN_DIR);
  for (const { frame, retouch } of JAPAN_REGIONS.map((id) => REGION_ATLASES[id])) {
    if (retouch) {
      const parts = [water, land].map((whole) => ({ whole, part: cutLayer(whole, frame) }));
      const [cutWater, cutLand] = parts.map(({ part }) => part);
      if (cutWater && cutLand) {
        retouch(cutWater, cutLand);
      }
      for (const { whole, part } of parts) {
        pasteLayer(whole, part, frame);
      }
    }
  }
  const layers = await Promise.all(
    Object.entries({ water, land }).map(async ([name, { data, width, height }]) => ({
      ...(await piece(
        name,
        await sharp(data, { raw: { width, height, channels: 4 } })
          .png()
          .toBuffer(),
      )),
      scale: WORLD_MAP_SCALE,
    })),
  );
  // Le bateau et le train des lignes entre régions ; le train de Cristal est assemblé par le `assemble.py` voisin.
  const ship = requireFile(resolve(ROOT, P10_DIR, "sprites/aquaria.png"));
  const train = requireFile(
    resolve(ROOT, "assets-src/references/aventure/train-magnetique/train.png"),
  );
  return [...layers, await piece("aquaria", ship), await piece("magnet-train", train)];
}

function cutLayer({ data, width }: ReliefLayer, frame: Frame): ReliefLayer {
  const part = Buffer.alloc(frame.width * frame.height * 4);
  for (let row = 0; row < frame.height; row++) {
    const start = ((frame.y + row) * width + frame.x) * 4;
    part.set(data.subarray(start, start + frame.width * 4), row * frame.width * 4);
  }
  return { data: part, width: frame.width, height: frame.height };
}

function pasteLayer({ data, width }: ReliefLayer, part: ReliefLayer, frame: Frame): void {
  for (let row = 0; row < frame.height; row++) {
    const start = row * frame.width * 4;
    data.set(
      part.data.subarray(start, start + frame.width * 4),
      ((frame.y + row) * width + frame.x) * 4,
    );
  }
}

const JAPAN_SOURCE: AtlasSource = {
  name: JAPAN_ATLAS,
  width: JAPAN_ZONE.width,
  terrain: japanLayers,
  loadMaps: JAPAN_REGIONS.map((id) => REGION_ATLASES[id].loadMap),
  decor: [...new Set(JAPAN_REGIONS.flatMap((id) => REGION_ATLASES[id].decor))],
};

async function packAtlas({ name, width, terrain, loadMaps, decor }: AtlasSource): Promise<void> {
  const { towns, styles } = siteIcons(await Promise.all(loadMaps.map((loadMap) => loadMap())));
  const sprites = resolve(ROOT, P10_DIR, "sprites");
  const pmd = readPmdSprites();
  const groups = await Promise.all([
    Promise.all([
      ...(await terrain()),
      piece("red", requireFile(join(sprites, "red.png")), 9),
      piece("red-bike", requireFile(join(sprites, "red-bike.png")), 9),
      piece("surf", requireFile(join(sprites, "surf.png")), 6),
      piece("seagull", requireFile(join(sprites, "goelise.png")), 6),
      ...PMD_STRIPS.map((strip) => pmdStrip(pmd, strip.name, strip.species, strip.frames)),
    ]),
    folder("tree", "trees"),
    folder("cloud", "clouds"),
    folder("town", "towns", { keep: (name) => towns.has(name.replace(/-lights$/, "")) }),
    folder("place", "places", { keep: (name) => styles.has(name) }),
    folder("decor", "decor", {
      keep: (file) => decor.includes(file),
      frames: DECOR_FRAMES,
    }),
  ]);
  const pieces = groups.flat();
  const { placed, height } = shelfPack(pieces, width);
  const atlas = await sharp({
    create: { width, height, channels: 4, background: "#0000" },
  })
    .composite(
      pieces.map((p) => {
        const rect = placed.get(p.name);
        if (!rect) {
          throw new Error(`${p.name} non placé`);
        }
        return { input: p.png, left: rect.x, top: rect.y };
      }),
    )
    .png({ compressionLevel: 9, palette: false })
    .toBuffer();
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(join(OUT_DIR, `${name}.png`), atlas);
  const manifest: WorldMapAtlas = {
    imageHash: contentHash(atlas),
    sprites: Object.fromEntries([...placed].sort(([a], [b]) => a.localeCompare(b))),
  };
  writeFileSync(join(OUT_DIR, `${name}.json`), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(
    `${name} : ${pieces.length} pièces, atlas ${width} × ${height}, ${(atlas.length / 1024).toFixed(0)} Ko → ${OUT_DIR}`,
  );
}

const asked = process.argv.slice(2);
const regions = Object.values(AdventureRegionId).filter(
  (id) => asked.length === 0 || asked.includes(id),
);
if (regions.length === 0) {
  throw new Error(`région inconnue : ${asked.join(", ")}`);
}
const outside = regions.filter((id) => !isInJapan(id)).map(regionSource);
for (const source of regions.some(isInJapan) ? [JAPAN_SOURCE, ...outside] : outside) {
  await packAtlas(source);
}
