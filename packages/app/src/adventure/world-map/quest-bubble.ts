import { WORLD_MAP_INK_COLOR, WORLD_MAP_QUEST_BUBBLE_COLOR } from "./constants";

/** Un rectangle de la bulle, en pixels du signe : colonne, ligne, largeur, hauteur. */
type BubbleCell = readonly [number, number, number, number];

interface BubbleLayer {
  readonly color: string;
  readonly cells: readonly BubbleCell[];
}

export const QUEST_BUBBLE_WIDTH = 14;
export const QUEST_BUBBLE_HEIGHT = 17;

/** Le signe « ! » seul : une barre et un point, 2 × 9 pixels. */
const QUEST_SIGN_CELLS: readonly BubbleCell[] = [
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

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

/** Le « ! » seul en SVG, pixels jaunes sans fond, pour le menu des lieux ; sa taille vient du CSS. */
export function questMarkSvg(className: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NAMESPACE, "svg");
  svg.setAttribute("class", className);
  svg.setAttribute("viewBox", `0 0 ${QUEST_SIGN_WIDTH} ${QUEST_SIGN_HEIGHT}`);
  svg.setAttribute("shape-rendering", "crispEdges");
  svg.setAttribute("aria-hidden", "true");
  for (const [x, y, width, height] of QUEST_SIGN_CELLS) {
    const rect = document.createElementNS(SVG_NAMESPACE, "rect");
    rect.setAttribute("x", String(x));
    rect.setAttribute("y", String(y));
    rect.setAttribute("width", String(width));
    rect.setAttribute("height", String(height));
    rect.setAttribute("fill", "currentColor");
    svg.append(rect);
  }
  return svg;
}
