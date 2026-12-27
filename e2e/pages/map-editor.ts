import type { Locator, Page } from "@playwright/test";

/** Le crochet que l'éditeur pose sur `window` dans les builds de test : où cliquer pour viser une case. */
interface MapEditorHook {
  map(): { columns: string[][]; width: number; height: number };
  pointAbove(x: number, y: number): { x: number; y: number };
}

export interface EditorCell {
  x: number;
  y: number;
}

/** L'éditeur de cartes (plan 344), visé à la vraie souris. */
export class MapEditor {
  readonly canvas: Locator;
  readonly name: Locator;
  readonly saveState: Locator;
  readonly undo: Locator;
  readonly redo: Locator;
  readonly mute: Locator;
  readonly save: Locator;
  readonly tryMap: Locator;
  readonly errors: Locator;
  readonly hint: Locator;
  readonly turnLeft: Locator;

  constructor(private readonly page: Page) {
    this.canvas = page.getByTestId("map-canvas");
    this.name = page.getByTestId("map-name");
    this.saveState = page.getByTestId("map-save-state");
    this.undo = page.getByTestId("map-undo");
    this.redo = page.getByTestId("map-redo");
    this.mute = page.getByTestId("setting-menu-music-mute");
    this.save = page.getByTestId("map-save");
    this.tryMap = page.getByTestId("map-try");
    this.errors = page.getByTestId("map-errors");
    this.hint = page.getByTestId("map-hint");
    this.turnLeft = page.getByTestId("map-turn-left");
  }

  /** Par l'adresse qui montre l'entrée du menu, puis par cette entrée. */
  async open(): Promise<void> {
    await this.page.goto("/?editeur=1");
    await this.page.getByRole("button", { name: "Éditeur de cartes" }).click();
    await this.canvas.waitFor();
  }

  async choose(testId: string): Promise<void> {
    await this.page.getByTestId(testId).click();
  }

  /** Les cubes empilés sur une case, du sol au sommet. */
  async pile({ x, y }: EditorCell): Promise<string[]> {
    return await this.page.evaluate(
      (cell) => {
        const { columns, width } = (
          window as unknown as { ptMapEditor: MapEditorHook }
        ).ptMapEditor.map();
        return columns[cell.y * width + cell.x] ?? [];
      },
      { x, y },
    );
  }

  async size(): Promise<string> {
    return await this.page.evaluate(() => {
      const { width, height } = (
        window as unknown as { ptMapEditor: MapEditorHook }
      ).ptMapEditor.map();
      return `${width}x${height}`;
    });
  }

  /**
   * Un clic sur une case, vu image par image : la plus grande part de l'écran qui, à une image,
   * n'est ni comme avant ni comme après.
   */
  async strayShareWhileClicking(cell: EditorCell): Promise<number> {
    const { x, y } = await this.pointAbove(cell);
    await this.page.mouse.move(x, y);
    // La vue finit de se poser à l'ouverture, le fantôme et les murs du bloc arrivent.
    let seen = await this.canvas.screenshot();
    for (let still = 0; still < 3; ) {
      await this.page.waitForTimeout(250);
      const now = await this.canvas.screenshot();
      still = now.equals(seen) ? still + 1 : 0;
      seen = now;
    }
    await this.canvas.evaluate((canvas: HTMLCanvasElement) => {
      const copy = document.createElement("canvas");
      copy.width = canvas.width;
      copy.height = canvas.height;
      const context = copy.getContext("2d", { willReadFrequently: true });
      const frames: Uint8ClampedArray[] = [];
      Object.assign(window, { ptFrames: frames });
      const record = (): void => {
        if (context !== null && frames.length < 24) {
          context.drawImage(canvas, 0, 0);
          frames.push(context.getImageData(0, 0, copy.width, copy.height).data);
          requestAnimationFrame(record);
        }
      };
      requestAnimationFrame(record);
    });
    await this.page.mouse.down();
    await this.page.waitForTimeout(60);
    await this.page.mouse.up();
    await this.page.waitForFunction(
      () => (window as unknown as { ptFrames: unknown[] }).ptFrames.length === 24,
    );
    return await this.page.evaluate(() => {
      const { ptFrames: frames } = window as unknown as { ptFrames: Uint8ClampedArray[] };
      const [before, after] = [frames[0], frames[frames.length - 1]];
      const isLike = (frame: Uint8ClampedArray, other: Uint8ClampedArray, at: number): boolean =>
        [0, 1, 2].every((channel) => Math.abs(frame[at + channel] - other[at + channel]) <= 4);
      const strays = frames.map((frame) => {
        let count = 0;
        for (let at = 0; at < frame.length; at += 4) {
          if (!isLike(frame, before, at) && !isLike(frame, after, at)) {
            count++;
          }
        }
        return count / (frame.length / 4);
      });
      return Math.max(...strays);
    });
  }

  /** Appuie sur une case, glisse jusqu'à l'autre et relâche. La même case deux fois : un clic. */
  async drag(from: EditorCell, to: EditorCell, button: "left" | "right" = "left"): Promise<void> {
    const start = await this.pointAbove(from);
    const end = await this.pointAbove(to);
    await this.page.mouse.move(start.x, start.y);
    await this.page.mouse.down({ button });
    await this.page.mouse.move(end.x, end.y, { steps: 6 });
    await this.page.mouse.up({ button });
  }

  private async pointAbove(cell: EditorCell): Promise<{ x: number; y: number }> {
    return await this.page.evaluate(
      ({ x, y }) =>
        (window as unknown as { ptMapEditor: MapEditorHook }).ptMapEditor.pointAbove(x, y),
      cell,
    );
  }
}
