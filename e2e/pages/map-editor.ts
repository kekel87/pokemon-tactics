import type { Locator, Page } from "@playwright/test";

/** Le crochet que l'éditeur pose sur `window` dans les builds de test : où cliquer pour viser une case. */
interface MapEditorHook {
  map(): { columns: string[][]; width: number };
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
