import { WORLD_MAP_INK_COLOR, WORLD_MAP_QUEST_BUBBLE_COLOR } from "./constants";
import { type PixelCell, pixelSvg } from "./pixel-icon";

export interface BubbleLayer {
  readonly color: string;
  readonly cells: readonly PixelCell[];
}

export const QUEST_BUBBLE_WIDTH = 14;
export const QUEST_BUBBLE_HEIGHT = 17;

/** Le signe « ! » seul : une barre et un point, 2 × 9 pixels. */
const QUEST_SIGN_CELLS: readonly PixelCell[] = [
  [0, 0, 2, 6],
  [0, 7, 2, 2],
];
const QUEST_SIGN_WIDTH = 2;
const QUEST_SIGN_HEIGHT = 9;
/** Où le signe se pose dans la bulle. */
const SIGN_IN_BUBBLE = [6, 3] as const;

/**
 * La bulle de dialogue « ! » de la carte (coins arrondis, queue vers le bas), en couches peintes
 * dans l'ordre (retour de recette du 2026-12-10). Le menu des lieux n'en garde que le signe.
 */
export const QUEST_BUBBLE_LAYERS: readonly BubbleLayer[] = [
  {
    color: WORLD_MAP_INK_COLOR,
    cells: [
      [1, 0, 12, 14],
      [0, 1, 14, 12],
      [4, 14, 6, 1],
      [5, 15, 4, 1],
      [6, 16, 2, 1],
    ],
  },
  {
    color: WORLD_MAP_QUEST_BUBBLE_COLOR,
    cells: [
      [2, 1, 10, 12],
      [1, 2, 12, 10],
      [5, 13, 4, 1],
      [5, 14, 4, 1],
      [6, 15, 2, 1],
    ],
  },
  {
    color: WORLD_MAP_INK_COLOR,
    cells: QUEST_SIGN_CELLS.map(([x, y, width, height]) => [
      x + SIGN_IN_BUBBLE[0],
      y + SIGN_IN_BUBBLE[1],
      width,
      height,
    ]),
  },
];

export const CHALLENGE_BUBBLE_WIDTH = 11;
export const CHALLENGE_BUBBLE_HEIGHT = 9;

/** La petite bulle « … » d'un dresseur qui attend qu'on le défie, comme à Paldea. */
export const CHALLENGE_BUBBLE_LAYERS: readonly BubbleLayer[] = [
  {
    color: WORLD_MAP_INK_COLOR,
    cells: [
      [1, 0, 9, 7],
      [0, 1, 11, 5],
      [4, 7, 3, 1],
      [5, 8, 1, 1],
    ],
  },
  {
    color: WORLD_MAP_QUEST_BUBBLE_COLOR,
    cells: [
      [1, 1, 9, 5],
      [5, 6, 1, 2],
    ],
  },
  {
    color: WORLD_MAP_INK_COLOR,
    cells: [
      [2, 3, 1, 1],
      [5, 3, 1, 1],
      [8, 3, 1, 1],
    ],
  },
];

/** Le « ! » seul en SVG, pixels jaunes sans fond, pour le menu des lieux ; sa taille vient du CSS. */
export function questMarkSvg(className: string): SVGSVGElement {
  return pixelSvg(className, QUEST_SIGN_WIDTH, QUEST_SIGN_HEIGHT, QUEST_SIGN_CELLS);
}
