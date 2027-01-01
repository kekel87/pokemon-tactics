import {
  CLOUD_CELL,
  CloudBank,
  CloudCell,
  type CloudFront,
  cloudPatternIndex,
  paintSolidCell,
} from "./cloud-bank";
import { WORLD_MAP_SCALE } from "./map-zones";
import type { WorldMapView } from "./world-map-camera";

/** Côté d'une case en pixels de carte. */
const CELL_SIZE = CLOUD_CELL * WORLD_MAP_SCALE;

/** Cases peintes d'avance autour de la zone. */
const MARGIN = 2;

interface PaintedCell {
  /** Ses bords en pixels de carte. */
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly image: HTMLCanvasElement;
}

function toCanvas(pixels: Uint8ClampedArray<ArrayBuffer>): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = CLOUD_CELL;
  canvas.height = CLOUD_CELL;
  canvas.getContext("2d")?.putImageData(new ImageData(pixels, CLOUD_CELL, CLOUD_CELL), 0, 0);
  return canvas;
}

/** Les cases de la mer de nuages, peintes une seule fois, à mesure qu'on les découvre. */
export class CloudBankLayer {
  private readonly bank: CloudBank;
  private readonly cells = new Map<string, HTMLCanvasElement | null>();
  private readonly pattern = new Map<number, HTMLCanvasElement>();

  /** Les cases de la zone pas encore regardées. */
  private readonly ahead: [column: number, row: number][] = [];

  /** `frame` : la taille de la zone, en pixels de carte. */
  constructor(front: CloudFront, frame: { readonly width: number; readonly height: number }) {
    this.bank = new CloudBank(front);
    for (let row = -MARGIN; row * CELL_SIZE < frame.height + MARGIN * CELL_SIZE; row++) {
      for (let column = -MARGIN; column * CELL_SIZE < frame.width + MARGIN * CELL_SIZE; column++) {
        this.ahead.push([column, row]);
      }
    }
  }

  /** Peint une case d'avance, pour que le premier dézoom ne les peigne pas toutes d'un coup. */
  paintAhead(): void {
    const next = this.ahead.pop();
    if (next !== undefined) {
      this.imageOf(...next);
    }
  }

  hides(x: number, y: number): boolean {
    return this.bank.hides(x / WORLD_MAP_SCALE, y / WORLD_MAP_SCALE);
  }

  *cellsIn(view: WorldMapView): Generator<PaintedCell> {
    for (let row = Math.floor(view.top / CELL_SIZE); row * CELL_SIZE < view.bottom; row++) {
      for (
        let column = Math.floor(view.left / CELL_SIZE);
        column * CELL_SIZE < view.right;
        column++
      ) {
        const image = this.imageOf(column, row);
        if (image !== null) {
          yield {
            left: column * CELL_SIZE,
            top: row * CELL_SIZE,
            right: (column + 1) * CELL_SIZE,
            bottom: (row + 1) * CELL_SIZE,
            image,
          };
        }
      }
    }
  }

  private imageOf(column: number, row: number): HTMLCanvasElement | null {
    const key = `${column},${row}`;
    const known = this.cells.get(key);
    if (known !== undefined) {
      return known;
    }
    const [left, top] = [column * CLOUD_CELL, row * CLOUD_CELL];
    const cell = this.bank.cellAt(left, top);
    const image =
      cell === CloudCell.Clear
        ? null
        : cell === CloudCell.Solid
          ? this.patternAt(column, row)
          : toCanvas(this.bank.paintEdge(left, top));
    this.cells.set(key, image);
    return image;
  }

  private patternAt(column: number, row: number): HTMLCanvasElement {
    const index = cloudPatternIndex(column, row);
    const known = this.pattern.get(index);
    if (known !== undefined) {
      return known;
    }
    const image = toCanvas(paintSolidCell(column * CLOUD_CELL, row * CLOUD_CELL));
    this.pattern.set(index, image);
    return image;
  }
}
