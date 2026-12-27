import {
  type BlockDefinition,
  DECORATION_CATALOG,
  type PlaceableDecorationKind,
} from "@pokemon-tactic/data";

const TEXTURE_BASE = "assets/tilesets/terrain-3d";
/** Looks with a side of their own; the others show their top, darkened (as in the scene). */
const OWN_SIDE = new Set(["herbe", "tall_grass", "sable", "snow", "water", "dry_grass"]);
const TEXTURE_SIZE = 24;
/** Two screen pixels per texture pixel on the slanted faces: sharp without being heavy. */
const FACE_WIDTH = 28;
const FACE_RISE = 14;
const CUBE_HEIGHT = 30;
const RIGHT_SHADE = 0.72;
const LEFT_SHADE = 0.88;

const images = new Map<string, Promise<HTMLImageElement>>();

function loadImage(url: string): Promise<HTMLImageElement> {
  const cached = images.get(url);
  if (cached !== undefined) {
    return cached;
  }
  const image = new Image();
  image.src = url;
  const loaded = image.decode().then(() => image);
  images.set(url, loaded);
  return loaded;
}

async function drawBlock(canvas: HTMLCanvasElement, block: BlockDefinition): Promise<void> {
  const side = OWN_SIDE.has(block.texture) ? "side" : "top";
  const [top, wall] = await Promise.all([
    loadImage(`${TEXTURE_BASE}/${block.texture}-top.png`),
    loadImage(`${TEXTURE_BASE}/${block.texture}-${side}.png`),
  ]);
  const context = canvas.getContext("2d");
  if (context === null) {
    return;
  }
  const height = CUBE_HEIGHT * block.height;
  // A half cube sits on the ground of its thumbnail: that is what tells it from a full one.
  const topY = CUBE_HEIGHT - height;
  context.imageSmoothingEnabled = false;
  const scale = 1 / TEXTURE_SIZE;
  const wallRows = TEXTURE_SIZE * block.height;

  context.setTransform(
    FACE_WIDTH * scale,
    FACE_RISE * scale,
    -FACE_WIDTH * scale,
    FACE_RISE * scale,
    FACE_WIDTH,
    topY,
  );
  context.drawImage(top, 0, 0);

  const drawWall = (slant: number, x: number, y: number, shade: number): void => {
    context.setTransform(
      FACE_WIDTH * scale,
      slant * FACE_RISE * scale,
      0,
      CUBE_HEIGHT * scale,
      x,
      y,
    );
    context.filter = `brightness(${shade})`;
    context.drawImage(
      wall,
      0,
      TEXTURE_SIZE - wallRows,
      TEXTURE_SIZE,
      wallRows,
      0,
      0,
      TEXTURE_SIZE,
      wallRows,
    );
    context.filter = "none";
  };
  drawWall(1, 0, topY + FACE_RISE, LEFT_SHADE);
  drawWall(-1, FACE_WIDTH, topY + 2 * FACE_RISE, RIGHT_SHADE);
}

/** A block as it looks in the scene, drawn from its own textures. */
export function blockThumbnail(block: BlockDefinition): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.className = "me-thumbnail";
  canvas.width = 2 * FACE_WIDTH;
  canvas.height = 2 * FACE_RISE + CUBE_HEIGHT;
  drawBlock(canvas, block).catch((error) => {
    // biome-ignore lint/suspicious/noConsole: une vignette absente doit laisser une trace, le nom du bloc reste lisible
    console.error("block thumbnail failed", block.id, error);
  });
  return canvas;
}

type DecorationPictures = ReadonlyMap<PlaceableDecorationKind, string>;

let decorationPictures: Promise<DecorationPictures> | null = null;
let areDecorationsPictured = false;

/**
 * Has `take` picture the models, once per visit of the game. Asked again until it succeeds: leaving
 * the editor takes away the scene the pictures were being taken in, and they never come.
 */
export function loadDecorationPictures(
  take: (kinds: readonly PlaceableDecorationKind[]) => Promise<DecorationPictures>,
): void {
  if (areDecorationsPictured) {
    return;
  }
  const kinds = DECORATION_CATALOG.map(({ kind }) => kind);
  decorationPictures = take(kinds)
    .then((pictures) => {
      areDecorationsPictured = pictures.size === kinds.length;
      return pictures;
    })
    .catch((error) => {
      // biome-ignore lint/suspicious/noConsole: une vignette absente doit laisser une trace, le nom de la décoration reste lisible
      console.error("decoration thumbnails failed", error);
      return new Map();
    });
}

/** A decoration as it looks in the scene. */
export function decorationThumbnail(kind: PlaceableDecorationKind): HTMLImageElement {
  const image = document.createElement("img");
  image.className = "me-thumbnail";
  image.alt = "";
  void decorationPictures?.then((pictures) => {
    const url = pictures.get(kind);
    if (url !== undefined) {
      image.src = url;
    }
  });
  return image;
}
