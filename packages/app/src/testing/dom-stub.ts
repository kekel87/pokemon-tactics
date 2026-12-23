/**
 * Stand-in DOM for the app's unit tests: the suites run on the `node` environment (no jsdom in this
 * repo). It only covers what a panel built with `el()` needs: a tree, text, `dataset`, clicks and
 * focus. No layout and no CSS selectors beyond the first enabled button.
 */
export class ElementStub {
  readonly children: ElementStub[] = [];
  readonly dataset: Record<string, string> = {};
  readonly style: Record<string, string> = {};
  readonly offsetParent = null;
  className = "";
  type = "";
  src = "";
  alt = "";
  tabIndex = -1;
  hidden = false;
  disabled = false;
  private text = "";
  private readonly clickListeners: (() => void)[] = [];

  constructor(
    readonly tagName: string,
    private readonly focusState: { activeElement: ElementStub | null },
  ) {}

  get textContent(): string {
    return this.text + this.children.map((child) => child.textContent).join(" ");
  }

  set textContent(value: string) {
    this.children.length = 0;
    this.text = value;
  }

  append(...nodes: ElementStub[]): void {
    this.children.push(...nodes);
  }

  replaceChildren(...nodes: ElementStub[]): void {
    this.children.length = 0;
    this.append(...nodes);
  }

  addEventListener(type: string, listener: () => void): void {
    if (type === "click") {
      this.clickListeners.push(listener);
    }
  }

  click(): void {
    for (const listener of this.clickListeners) {
      listener();
    }
  }

  focus(): void {
    this.focusState.activeElement = this;
  }

  getClientRects(): readonly ElementStub[] {
    return [this];
  }

  contains(node: ElementStub | null): boolean {
    return node === this || this.children.some((child) => child.contains(node));
  }

  descendants(): ElementStub[] {
    return this.children.flatMap((child) => [child, ...child.descendants()]);
  }

  byTestId(testId: string): ElementStub[] {
    return this.descendants().filter((node) => node.dataset.testid === testId);
  }

  querySelector(): ElementStub | null {
    return this.descendants().find((node) => node.tagName === "button" && !node.disabled) ?? null;
  }

  querySelectorAll(): ElementStub[] {
    return this.descendants().filter(
      (node) => (node.tagName === "button" && !node.disabled) || node.tabIndex === 0,
    );
  }
}

export function createDocumentStub() {
  const state: { activeElement: ElementStub | null } = { activeElement: null };
  return {
    documentElement: { dataset: {} as Record<string, string> },
    get activeElement() {
      return state.activeElement;
    },
    createElement: (tagName: string) => new ElementStub(tagName, state),
  };
}
