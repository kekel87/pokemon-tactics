import { WORLD_MAP_TRAIN_COLORS } from "./constants";

/** Le Train Magnétique du prototype, tourné vers la droite ; une lettre par couleur de `WORLD_MAP_TRAIN_COLORS`. */
const ROWS: readonly string[] = [
  "..kkkkkkkkkkk...",
  ".kccccccccccck..",
  "kcbbcbbcbbcbbcck",
  "kcbbcbbcbbcbbcck",
  "kccccccccccccccK",
  "kBBBBBBBBBBBBBBk",
  ".kkKkkkkkkkKkkk.",
];

export const TRAIN_ICON_WIDTH = 16;
export const TRAIN_ICON_HEIGHT = ROWS.length;

/** Les pixels du train : colonne, ligne, couleur. */
export const TRAIN_ICON_PIXELS: readonly (readonly [number, number, string])[] = ROWS.flatMap(
  (row, y) =>
    [...row].flatMap((letter, x) => {
      const color = WORLD_MAP_TRAIN_COLORS[letter];
      return color === undefined ? [] : [[x, y, color] as const];
    }),
);
