interface SheetCell {
  readonly col: number;
  readonly row: number;
  /** Side of the square cell, in pixels. */
  readonly cell: number;
}

/** 1x1 transparent PNG: what an `<img>` shows while there is no picture to give it. */
export const TRANSPARENT_PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M8AAAMBAQDJ/pLvAAAAAElFTkSuQmCC";

/** A grid of square pictures in one file: decoded once at boot, each cell cropped into a cached data URL. */
export class SheetCrops {
  private sheet: HTMLImageElement | null = null;
  private readonly urls = new Map<string, string>();

  constructor(private readonly cellOf: (id: string) => SheetCell | null) {}

  /** `sheetUrl` is only known once the sprite bundle is loaded. */
  async prepare(sheetUrl: () => string): Promise<void> {
    if (this.sheet) {
      return;
    }
    const image = new Image();
    image.src = sheetUrl();
    await image.decode();
    this.sheet = image;
  }

  /** The picture of `id`; a transparent pixel while the sheet isn't ready, or if it has none. */
  url(id: string): string {
    const cached = this.urls.get(id);
    if (cached) {
      return cached;
    }
    const place = this.sheet ? this.cellOf(id) : null;
    if (!(this.sheet && place)) {
      return TRANSPARENT_PIXEL;
    }
    const { col, row, cell } = place;
    const canvas = document.createElement("canvas");
    canvas.width = cell;
    canvas.height = cell;
    // Kept off the graphics card: read back at once, it would wait for the whole screen to be drawn.
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) {
      return TRANSPARENT_PIXEL;
    }
    context.drawImage(this.sheet, col * cell, row * cell, cell, cell, 0, 0, cell, cell);
    const url = canvas.toDataURL("image/png");
    this.urls.set(id, url);
    return url;
  }
}
