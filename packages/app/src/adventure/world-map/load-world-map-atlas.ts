import { manifestUrl } from "../../utils/manifest-url";
import { WORLD_MAP_ATLAS_DIR } from "./constants";
import type { WorldMapAtlas, WorldMapAtlasRect } from "./world-map-atlas";

/** L'atlas chargé : l'image et ses rectangles, lus par nom. */
export interface LoadedWorldMapAtlas {
  readonly image: ImageBitmap;
  /** Le rectangle d'un sprite ; lève une erreur s'il manque, l'atlas et le code ont divergé. */
  rect(name: string): WorldMapAtlasRect;
  has(name: string): boolean;
  /** Noms des sprites qui commencent par `prefix`, triés. */
  names(prefix: string): string[];
}

export async function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

/**
 * Décode hors du fil principal, une seule fois : Chrome redécode une `HTMLImageElement`, même passée par
 * `decode()`, à la première lecture de ses pixels (80 ms de gel sur un ordinateur pour l'Europe).
 */
async function loadBitmap(url: string): Promise<ImageBitmap> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`world map image not found: ${response.status}`);
  }
  return createImageBitmap(await response.blob());
}

/** Charge l'atlas d'une région (`RegionMapLook.atlas`) et son manifeste, à l'ouverture de la carte (jamais au démarrage du jeu). */
export async function loadWorldMapAtlas(name: string): Promise<LoadedWorldMapAtlas> {
  const path = `${WORLD_MAP_ATLAS_DIR}/${name}`;
  const response = await fetch(manifestUrl(`${path}.json`));
  if (!response.ok) {
    throw new Error(`world map manifest not found: ${response.status}`);
  }
  const { imageHash, sprites } = (await response.json()) as WorldMapAtlas;
  const image = await loadBitmap(`${path}.png?v=${imageHash}`);
  return {
    image,
    rect(name) {
      const found = sprites[name];
      if (!found) {
        throw new Error(`world map atlas has no sprite ${name}`);
      }
      return found;
    },
    has: (name) => sprites[name] !== undefined,
    names: (prefix) =>
      Object.keys(sprites)
        .filter((name) => name.startsWith(prefix))
        .sort((first, second) => first.localeCompare(second, "en", { numeric: true })),
  };
}

/** Pixels de carte par pixel de ce sprite. */
export const scaleOf = (rect: WorldMapAtlasRect): number => rect.scale ?? 1;

/**
 * Copie un sprite de l'atlas sur son propre canvas (calques à analyser, silhouettes). `settings` fixe
 * le contexte à sa création (`willReadFrequently` pour lire les pixels) : il est ignoré ensuite.
 */
export function spriteCanvas(
  atlas: LoadedWorldMapAtlas,
  name: string,
  settings?: CanvasRenderingContext2DSettings,
): HTMLCanvasElement {
  const rect = atlas.rect(name);
  const canvas = document.createElement("canvas");
  canvas.width = rect.w;
  canvas.height = rect.h;
  canvas
    .getContext("2d", settings)
    ?.drawImage(atlas.image, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);
  return canvas;
}
