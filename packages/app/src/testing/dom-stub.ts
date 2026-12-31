/**
 * Stand-in DOM for the app's unit tests: the suites run on the `node` environment (no jsdom in this
 * repo). It only covers what a panel built with `el()` needs: a tree, text, `dataset`, clicks and
 * focus. No layout: a test sets `box` by hand. It only evaluates the selectors the code under test
 * asks for, and throws on any other: a selector that changes must fail the test, not pass silently.
 */
const isEnabledButton = (node: ElementStub): boolean => node.tagName === "button" && !node.disabled;

const ELEMENT_SELECTORS: Readonly<Record<string, (node: ElementStub) => boolean>> = {
  "button:not(:disabled)": isEnabledButton,
  "button:not(:disabled), input:not(:disabled):not([type='hidden']), select:not(:disabled), textarea:not(:disabled), [tabindex='0']":
    (node) => isEnabledButton(node) || node.tabIndex === 0,
  '[data-testid="pokemon-edit-move-row"]': (node) =>
    node.dataset.testid === "pokemon-edit-move-row",
  "[data-nav-grid]": (node) => node.dataset.navGrid !== undefined,
};

function matcherOf<T>(selectors: Readonly<Record<string, T>>, selector: string): T {
  const matcher = selectors[selector];
  if (matcher === undefined) {
    throw new Error(`the DOM stub cannot evaluate the selector "${selector}"`);
  }
  return matcher;
}

class EventStub {
  defaultPrevented = false;
  propagationStopped = false;

  constructor(
    readonly target: ElementStub,
    readonly key?: string,
    readonly repeat?: boolean,
  ) {}

  preventDefault(): void {
    this.defaultPrevented = true;
  }

  stopPropagation(): void {
    this.propagationStopped = true;
  }
}

export class ElementStub {
  readonly children: ElementStub[] = [];
  readonly dataset: Record<string, string> = {};
  readonly style: Record<string, string> = {};
  readonly offsetParent = null;
  className = "";
  type = "";
  value = "";
  src = "";
  alt = "";
  tabIndex = -1;
  hidden = false;
  disabled = false;
  box = { left: 0, right: 0, top: 0, bottom: 0 };
  private parent: ElementStub | null = null;
  private text = "";
  private readonly listeners: { type: string; run: (event: EventStub) => void }[] = [];

  ariaLabel: string | null = null;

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
    for (const node of nodes) {
      node.parent = this;
    }
  }

  readonly classList = {
    add: (name: string): void => {
      this.className = `${this.className} ${name}`.trim();
    },
  };

  appendChild(node: ElementStub): void {
    this.append(node);
  }

  /** Kept as text: no markup is read. */
  set innerHTML(value: string) {
    this.textContent = value;
  }

  replaceChildren(...nodes: ElementStub[]): void {
    this.children.length = 0;
    this.append(...nodes);
  }

  addEventListener(type: string, run: (event: EventStub) => void): void {
    this.listeners.push({ type, run });
  }

  /** No bubbling: only this element's own listeners run. */
  dispatch(type: string, details: Pick<EventStub, "key" | "repeat"> = {}): EventStub {
    const event = new EventStub(this, details.key, details.repeat);
    for (const listener of this.listeners) {
      if (listener.type === type) {
        listener.run(event);
      }
    }
    return event;
  }

  click(): void {
    this.dispatch("click");
  }

  focus(): void {
    this.focusState.activeElement = this;
  }

  scrollIntoView(): void {
    // Nothing scrolls without a layout.
  }

  getBoundingClientRect() {
    return this.box;
  }

  getClientRects(): readonly ElementStub[] {
    return [this];
  }

  contains(node: ElementStub | null): boolean {
    return node === this || this.children.some((child) => child.contains(node));
  }

  setAttribute(): void {
    // Les dessins ne se lisent pas dans les tests : leurs attributs s'oublient.
  }

  closest(selector: string): ElementStub | null {
    return matcherOf(ELEMENT_SELECTORS, selector)(this)
      ? this
      : (this.parent?.closest(selector) ?? null);
  }

  descendants(): ElementStub[] {
    return this.children.flatMap((child) => [child, ...child.descendants()]);
  }

  byTestId(testId: string): ElementStub[] {
    return this.descendants().filter((node) => node.dataset.testid === testId);
  }

  querySelector(selector: string): ElementStub | null {
    return this.querySelectorAll(selector)[0] ?? null;
  }

  querySelectorAll(selector: string): ElementStub[] {
    return this.descendants().filter(matcherOf(ELEMENT_SELECTORS, selector));
  }
}

/** `root` stands for `#game-root`, the host of the focus navigation outside a dialog. */
export function createDocumentStub(root: () => ElementStub | null = () => null) {
  const state: { activeElement: ElementStub | null } = { activeElement: null };
  return {
    documentElement: { dataset: {} as Record<string, string> },
    querySelector: (selector: string) => matcherOf({ "#game-root": root }, selector)(),
    querySelectorAll: (selector: string) => matcherOf({ "dialog[open]": [] }, selector),
    get activeElement() {
      return state.activeElement;
    },
    createElement: (tagName: string) => new ElementStub(tagName, state),
    createElementNS: (_namespace: string, tagName: string) => new ElementStub(tagName, state),
  };
}
