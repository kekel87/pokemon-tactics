import {
  type AtlasFrame,
  getResolvedAtlas,
  hasSprite,
  loadSprites,
} from "@pokemon-tactic/view-core";
import { loadImage } from "./load-world-map-atlas";
import { flyingAnimation, restingAnimation, type SpriteAnimation } from "./pokemon-stills";

/** Cadence des durées PMD, en unités par seconde. */
const TICKS_PER_SECOND = 60;
const DEFAULT_TICKS = 8;

/** Le sprite de combat d'une espèce au repos, de face, ses images côte à côte et rognées à son contour. */
export interface RestingSprite {
  readonly strip: HTMLCanvasElement;
  /** Taille d'une image. */
  readonly width: number;
  readonly height: number;
  /** L'image à montrer à `time` secondes. */
  frameAt(time: number): number;
}

/** Délai avant de retenter un chargement échoué : la carte redemande le sprite à chaque image. */
const RETRY_MS = 5000;

type Pose = (frames: Readonly<Record<string, AtlasFrame>>, species: string) => SpriteAnimation;

/** Les sprites d'une pose, chargés à la demande ; `null` : en cours, espèce sans sprite, ou échec récent. */
function spritesOf(pose: Pose): (species: string) => RestingSprite | null {
  const sprites = new Map<string, RestingSprite | null>();
  return (species) => {
    const known = sprites.get(species);
    if (known === undefined) {
      sprites.set(species, null);
      loadSprite(species, pose)
        .then((sprite) => sprites.set(species, sprite))
        .catch((error: unknown) => {
          // biome-ignore lint/suspicious/noConsole: un Pokémon invisible sur la carte doit laisser une trace
          console.error(`world map: sprite of ${species} failed to load`, error);
          setTimeout(() => sprites.delete(species), RETRY_MS);
        });
    }
    return known ?? null;
  };
}

/** Le sprite au repos, de face. */
export const restingSprite = spritesOf(restingAnimation);
/** Le sprite qui vole, vers la droite. */
export const flyingSprite = spritesOf(flyingAnimation);

async function loadSprite(species: string, pose: Pose): Promise<RestingSprite | null> {
  if (!hasSprite(species)) {
    return null;
  }
  await loadSprites([species]);
  const { atlasBlobUrl, atlasJson } = getResolvedAtlas(species);
  const { name, frames } = pose(atlasJson.frames, species);
  const first = frames[0];
  if (first === undefined) {
    return null;
  }
  const image = await loadImage(atlasBlobUrl);
  const cell = { w: first.frame.w, h: first.frame.h };
  const sheet = document.createElement("canvas");
  sheet.width = cell.w * frames.length;
  sheet.height = cell.h;
  const context = sheet.getContext("2d", { willReadFrequently: true });
  if (context === null) {
    return null;
  }
  frames.forEach(({ frame }, index) => {
    context.drawImage(
      image,
      frame.x,
      frame.y,
      frame.w,
      frame.h,
      index * cell.w,
      0,
      frame.w,
      frame.h,
    );
  });
  const pixels = context.getImageData(0, 0, sheet.width, sheet.height).data;
  const { left, top, right, bottom } = outline(pixels, sheet.width, cell.w);
  const width = right - left + 1;
  const height = bottom - top + 1;
  const strip = document.createElement("canvas");
  strip.width = width * frames.length;
  strip.height = height;
  const target = strip.getContext("2d");
  frames.forEach((_frame, index) => {
    target?.drawImage(
      sheet,
      index * cell.w + left,
      top,
      width,
      height,
      index * width,
      0,
      width,
      height,
    );
  });
  const durations = atlasJson.meta.animations?.[name]?.durations ?? [];
  const ticks = frames.map((_frame, index) => durations[index] ?? DEFAULT_TICKS);
  const cycle = ticks.reduce((sum, tick) => sum + tick, 0);
  return {
    strip,
    width,
    height,
    frameAt: (time) => {
      let rest = (time * TICKS_PER_SECOND) % cycle;
      const index = ticks.findIndex((tick) => {
        rest -= tick;
        return rest < 0;
      });
      return Math.max(0, index);
    },
  };
}

/** Le plus petit cadre, commun à toutes les images de la bande, qui contient leurs pixels visibles. */
function outline(
  pixels: Uint8ClampedArray,
  sheetWidth: number,
  cellWidth: number,
): { left: number; top: number; right: number; bottom: number } {
  const box = { left: cellWidth - 1, top: pixels.length, right: 0, bottom: 0 };
  for (let index = 0; index * 4 < pixels.length; index++) {
    if ((pixels[index * 4 + 3] ?? 0) === 0) {
      continue;
    }
    const x = (index % sheetWidth) % cellWidth;
    const y = Math.floor(index / sheetWidth);
    box.left = Math.min(box.left, x);
    box.right = Math.max(box.right, x);
    box.top = Math.min(box.top, y);
    box.bottom = Math.max(box.bottom, y);
  }
  return box;
}
