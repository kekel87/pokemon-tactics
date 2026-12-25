/** Air laissé au-dessus de la tête, en pixels. */
const HEADROOM = 3;
/** Hauteur d'une tête, sous le premier pixel dessiné : c'est elle qu'on centre. */
const HEAD_HEIGHT = 14;
/** Une rangée compte à partir de là : une mèche ou une étincelle ne fait pas une tête. */
const DRAWN_ROW = 3;

/** Un dessin, vu par ses pixels opaques. */
export interface Silhouette {
  readonly width: number;
  readonly height: number;
  isDrawn(x: number, y: number): boolean;
}

/** Le coin du carré de `size` pixels qui cadre la tête : juste sous le haut du dessin, centré sur elle. */
export function bustOrigin(drawing: Silhouette, size: number): readonly [number, number] {
  const { width, height } = drawing;
  const drawnColumns = (y: number): number[] =>
    Array.from({ length: width }, (_, x) => x).filter((x) => drawing.isDrawn(x, y));
  const rows = Array.from({ length: height }, (_, y) => drawnColumns(y));
  const top = rows.findIndex((columns) => columns.length >= DRAWN_ROW);
  if (top < 0) {
    return [0, 0];
  }
  const head = rows
    .slice(top, top + HEAD_HEIGHT)
    .flat()
    .sort((a, b) => a - b);
  const center = head[Math.floor(head.length / 2)] ?? 0;
  const within = (value: number, max: number): number => Math.max(0, Math.min(max, value));
  return [within(center - size / 2, width - size), within(top - HEADROOM, height - size)];
}
