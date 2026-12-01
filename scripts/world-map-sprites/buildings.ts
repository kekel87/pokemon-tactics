/**
 * Pièces de pixel art communes aux villes et aux lieux de la carte du monde (plan 253) : formes encrées, toits,
 * murs, fenêtres, portes, arbres ronds. Échelle : 1 pixel = 1 pixel de la carte ×2, contour d'un pixel.
 */
import {
  blit,
  createSprite,
  getPixel,
  hex,
  type Palette,
  pixelMap,
  type Rgba,
  type Sprite,
  setPixel,
} from "./sprite-kit.js";

export const INK = hex("#383848");

/**
 * Vitres : chaque pièce de verre dessinée s'inscrit ici avec sa couleur de jour, pour que le moteur puisse
 * l'allumer la nuit par un masque (`<id>-lights.png`). Le dessin des icônes n'en dépend pas.
 */
interface GlassPixel {
  x: number;
  y: number;
  color: Rgba;
  edge: boolean;
}

const GLASS_PIXELS = new WeakMap<Sprite, GlassPixel[]>();
export const LIGHT_CORE = hex("#ffe08a");
export const LIGHT_EDGE = hex("#ffb84a");

/**
 * Inscrit un rectangle de vitre déjà dessiné (appeler après le dessin). Au-delà de 2 pixels dans les deux sens,
 * le pourtour est ambré et le cœur jaune ; sinon tout est jaune. `skipColumn` : montant d'une porte à deux vantaux.
 */
export function markGlass(
  sprite: Sprite,
  x: number,
  y: number,
  w: number,
  h: number,
  skipColumn?: number,
): void {
  const pixels = GLASS_PIXELS.get(sprite) ?? [];
  const ringed = w > 2 && h > 2;
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      if (x + dx === skipColumn) {
        continue;
      }
      const edge = ringed && (dx === 0 || dy === 0 || dx === w - 1 || dy === h - 1);
      pixels.push({ x: x + dx, y: y + dy, color: getPixel(sprite, x + dx, y + dy), edge });
    }
  }
  GLASS_PIXELS.set(sprite, pixels);
}

/** Comme `blit`, en reportant les vitres de `source` (décalées de x, y) sur `target`. */
export function blitWithGlass(target: Sprite, source: Sprite, x: number, y: number): void {
  blit(target, source, x, y);
  const pixels = GLASS_PIXELS.get(target) ?? [];
  for (const glass of GLASS_PIXELS.get(source) ?? []) {
    pixels.push({ ...glass, x: glass.x + x, y: glass.y + y });
  }
  GLASS_PIXELS.set(target, pixels);
}

/** Masque de lumière de `sprite` : seules les vitres encore visibles (non recouvertes ensuite) sont jaunes. */
export function glassMask(sprite: Sprite): Sprite {
  const mask = createSprite(sprite.width, sprite.height);
  for (const { x, y, color, edge } of GLASS_PIXELS.get(sprite) ?? []) {
    const now = getPixel(sprite, x, y);
    if (now.every((value, i) => value === color[i])) {
      setPixel(mask, x, y, edge ? LIGHT_EDGE : LIGHT_CORE);
    }
  }
  return mask;
}
export const WHITE = hex("#ffffff");

export function mix(a: Rgba, b: Rgba, ratio = 0.5): Rgba {
  const channel = (i: 0 | 1 | 2) => Math.round(a[i] * (1 - ratio) + b[i] * ratio);
  return [channel(0), channel(1), channel(2), 255];
}

export function fillRect(
  sprite: Sprite,
  x: number,
  y: number,
  w: number,
  h: number,
  color: Rgba,
): void {
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      setPixel(sprite, x + dx, y + dy, color);
    }
  }
}

export function outlineRect(
  sprite: Sprite,
  x: number,
  y: number,
  w: number,
  h: number,
  color: Rgba,
): void {
  fillRect(sprite, x, y, w, 1, color);
  fillRect(sprite, x, y + h - 1, w, 1, color);
  fillRect(sprite, x, y, 1, h, color);
  fillRect(sprite, x + w - 1, y, 1, h, color);
}

/** Voisins encrés d'un pixel intérieur : sert à éclairer le bord gauche et haut, ombrer le droit et le bas. */
export interface Near {
  left: boolean;
  right: boolean;
  top: boolean;
  bottom: boolean;
}

/**
 * Forme pleine dans une boîte `w`×`h` posée en (x0, y0) : `inside` décide de chaque pixel, le contour (pixel
 * intérieur qui touche l'extérieur en 4-connexité) est encré, le reste est peint par `paint`.
 */
export function drawShape(
  sprite: Sprite,
  x0: number,
  y0: number,
  w: number,
  h: number,
  inside: (x: number, y: number) => boolean,
  paint: (x: number, y: number, near: Near) => Rgba,
  outline: Rgba = INK,
): void {
  const isInside = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && inside(x, y);
  const isEdge = (x: number, y: number) =>
    isInside(x, y) &&
    (!isInside(x - 1, y) || !isInside(x + 1, y) || !isInside(x, y - 1) || !isInside(x, y + 1));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!isInside(x, y)) {
        continue;
      }
      const color = isEdge(x, y)
        ? outline
        : paint(x, y, {
            left: isEdge(x - 1, y),
            right: isEdge(x + 1, y),
            top: isEdge(x, y - 1),
            bottom: isEdge(x, y + 1),
          });
      setPixel(sprite, x0 + x, y0 + y, color);
    }
  }
}

export function stamp(
  sprite: Sprite,
  rows: readonly string[],
  palette: Palette,
  x: number,
  y: number,
): void {
  blit(sprite, pixelMap(rows, palette), x, y);
}

export interface RoofTone {
  light: Rgba;
  main: Rgba;
  mid: Rgba;
  dark: Rgba;
}

function roofTone(main: string, dark: string, light: string): RoofTone {
  return {
    main: hex(main),
    dark: hex(dark),
    light: hex(light),
    mid: mix(hex(main), hex(dark), 0.3),
  };
}

export const ROOFS = {
  red: roofTone("#e05040", "#a03028", "#f89078"),
  blue: roofTone("#4880e0", "#2850a8", "#88b8f8"),
  green: roofTone("#58a848", "#2f6f30", "#98d878"),
  orange: roofTone("#d88838", "#9a5420", "#f4b868"),
  gray: roofTone("#a0a8bc", "#687088", "#d0d8e4"),
  purple: roofTone("#9058b8", "#5c3080", "#c498e0"),
  straw: roofTone("#d8b048", "#9c7428", "#f4d880"),
  league: roofTone("#e86830", "#a83c18", "#f8a868"),
  brown: roofTone("#b06c40", "#6e4026", "#d89868"),
  teal: roofTone("#40a8a0", "#22685f", "#80d8c8"),
  slate: roofTone("#707890", "#484c60", "#9aa2b8"),
} as const satisfies Record<string, RoofTone>;

export type RoofName = keyof typeof ROOFS;

/**
 * Toit en trapèze vu de face : `topWidth` en haut, `width` à l'égout. Arête haute et rive gauche éclairées, rive
 * droite et égout ombrés, une rangée de tuiles plus sombre toutes les trois rangées.
 */
export function drawRoof(
  sprite: Sprite,
  x0: number,
  y0: number,
  width: number,
  height: number,
  topWidth: number,
  tone: RoofTone,
  shingles = true,
): void {
  const center = (width - 1) / 2;
  const topHalf = (topWidth - 1) / 2;
  const inside = (x: number, y: number) => {
    const ratio = height === 1 ? 1 : y / (height - 1);
    return Math.abs(x - center) <= topHalf + (center - topHalf) * ratio + 0.001;
  };
  drawShape(sprite, x0, y0, width, height, inside, (_x, y, near) => {
    if (near.bottom || y === height - 2) {
      return tone.dark;
    }
    if (near.top || near.left) {
      return tone.light;
    }
    if (near.right) {
      return tone.dark;
    }
    if (shingles && y >= 2 && (height - 2 - y) % 3 === 0) {
      return tone.mid;
    }
    return tone.main;
  });
}

export interface WallTone {
  main: Rgba;
  shade: Rgba;
  shadow: Rgba;
}

export const WALLS = {
  cream: { main: hex("#f8f0e0"), shade: hex("#dcd0bc"), shadow: hex("#bcae98") },
  steel: { main: hex("#d0d8e8"), shade: hex("#a8b0c8"), shadow: hex("#8890a8") },
  lilac: { main: hex("#ece4f4"), shade: hex("#c8b8dc"), shadow: hex("#a898c0") },
  stone: { main: hex("#c8c0b0"), shade: hex("#a49c8c"), shadow: hex("#847c6c") },
  wood: { main: hex("#d8b080"), shade: hex("#b88c5c"), shadow: hex("#8a6a44") },
} as const satisfies Record<string, WallTone>;

/** Mur encré : colonne de droite ombrée, rangée sous l'égout dans l'ombre du toit. */
export function drawWall(
  sprite: Sprite,
  x: number,
  y: number,
  w: number,
  h: number,
  tone: WallTone,
): void {
  fillRect(sprite, x, y, w, h, tone.main);
  fillRect(sprite, x + w - 2, y, 1, h, tone.shade);
  fillRect(sprite, x, y + 1, w, 1, tone.shadow);
  outlineRect(sprite, x, y, w, h, INK);
}

const GLASS = hex("#78c0f0");
const GLASS_DARK = hex("#4888c8");
const WINDOW_FRAME = hex("#686478");

/** Fenêtre cadrée : vitre éclairée en haut à gauche, rangée basse plus sombre. */
export function drawWindow(sprite: Sprite, x: number, y: number, w: number, h: number): void {
  outlineRect(sprite, x, y, w, h, WINDOW_FRAME);
  fillRect(sprite, x + 1, y + 1, w - 2, h - 2, GLASS);
  fillRect(sprite, x + 1, y + h - 2, w - 2, 1, GLASS_DARK);
  setPixel(sprite, x + 1, y + 1, WHITE);
  markGlass(sprite, x + 1, y + 1, w - 2, h - 2);
}

export const DOOR = hex("#9a6438");
const DOOR_DARK = hex("#643e22");

/** Porte de bois posée sur la rangée `bottom` : encadrée d'encre, battant ombré à droite, poignée claire. */
export function drawDoor(sprite: Sprite, x: number, bottom: number, w: number, h: number): void {
  const top = bottom - h + 1;
  fillRect(sprite, x, top, w, h, INK);
  fillRect(sprite, x + 1, top + 1, w - 2, h - 1, DOOR);
  fillRect(sprite, x + w - 2, top + 1, 1, h - 1, DOOR_DARK);
  setPixel(sprite, x + w - 3, top + Math.ceil(h / 2), hex("#f8d030"));
}

/** Porte vitrée coulissante (Centre, Boutique) : deux vantaux séparés par un montant encré. */
export function drawGlassDoor(
  sprite: Sprite,
  x: number,
  bottom: number,
  w: number,
  h: number,
): void {
  const top = bottom - h + 1;
  fillRect(sprite, x, top, w, h, INK);
  fillRect(sprite, x + 1, top + 1, w - 2, h - 1, GLASS);
  fillRect(sprite, x + 1, bottom, w - 2, 1, GLASS_DARK);
  fillRect(sprite, x + Math.floor(w / 2), top + 1, 1, h - 1, INK);
  setPixel(sprite, x + 1, top + 1, WHITE);
  markGlass(sprite, x + 1, top + 1, w - 2, h - 1, x + Math.floor(w / 2));
}

/** Boîte d'un mur, contour compris. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BuildingSpec {
  width: number;
  roofHeight: number;
  roofTop: number;
  wallHeight: number;
  roof: RoofName;
  wall?: WallTone;
  shingles?: boolean;
  decorate?: (sprite: Sprite, wall: Box) => void;
}

/** Bâtiment : toit débordant d'un pixel de chaque côté du mur, l'égout recouvre le haut du mur. */
export function building(spec: BuildingSpec): Sprite {
  const sprite = createSprite(spec.width, spec.roofHeight + spec.wallHeight - 1);
  const wall = { x: 1, y: spec.roofHeight - 1, width: spec.width - 2, height: spec.wallHeight };
  drawWall(sprite, wall.x, wall.y, wall.width, wall.height, spec.wall ?? WALLS.cream);
  drawRoof(
    sprite,
    0,
    0,
    spec.width,
    spec.roofHeight,
    spec.roofTop,
    ROOFS[spec.roof],
    spec.shingles ?? true,
  );
  spec.decorate?.(sprite, wall);
  return sprite;
}

export const LEAVES = {
  light: hex("#90d060"),
  main: hex("#58a840"),
  dark: hex("#306828"),
  deep: hex("#24502a"),
};

export const TRUNK = hex("#7a4a2a");

/** Arbre rond : couronne éclairée en haut à gauche, quelques feuilles sombres, tronc de 2 pixels dessous. */
export function drawRoundTree(sprite: Sprite, cx: number, cy: number, radius: number): void {
  const trunkTop = cy + radius - 1;
  fillRect(sprite, Math.floor(cx) - 1, trunkTop, 4, 4, INK);
  fillRect(sprite, Math.floor(cx), trunkTop, 2, 3, TRUNK);
  const size = radius * 2 + 1;
  const x0 = Math.round(cx - radius);
  const y0 = Math.round(cy - radius);
  drawShape(
    sprite,
    x0,
    y0,
    size,
    size,
    (x, y) => (x - radius) ** 2 + (y - radius) ** 2 <= radius * radius + radius * 0.8,
    (x, y) => {
      const light = (-(x - radius) - (y - radius)) / radius;
      if (light > 0.7) {
        return LEAVES.light;
      }
      if (light < -0.6) {
        return LEAVES.dark;
      }
      if ((x * 3 + y * 5 + x0) % 7 === 0) {
        return light > 0 ? LEAVES.main : LEAVES.dark;
      }
      return light > 0.2 && (x + y) % 3 === 0 ? LEAVES.light : LEAVES.main;
    },
  );
}
