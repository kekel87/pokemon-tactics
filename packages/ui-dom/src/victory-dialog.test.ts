import type { BattleOutcomeSummary } from "@pokemon-tactic/render-ports";
import { BattleOutcomeKind } from "@pokemon-tactic/view-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBattleChrome } from "./battle-chrome.js";
import type { ChromeInsetProbe } from "./chrome-insets.js";
import type { UiDomConfig } from "./config.js";

class FakeElement extends EventTarget {
  className = "";
  textContent = "";
  hidden = false;
  disabled = false;
  isConnected = true;
  readonly dataset: Record<string, string> = {};
  readonly style = { setProperty: () => undefined, removeProperty: () => undefined };
  readonly classList = { add: () => undefined, remove: () => undefined, toggle: () => undefined };
  readonly children: FakeElement[] = [];

  append(...nodes: FakeElement[]): void {
    this.children.push(...nodes);
  }

  appendChild(node: FakeElement): void {
    this.children.push(node);
  }

  prepend(...nodes: FakeElement[]): void {
    this.children.unshift(...nodes);
  }

  replaceChildren(...nodes: FakeElement[]): void {
    this.children.splice(0, this.children.length, ...nodes);
  }

  querySelectorAll(): FakeElement[] {
    return [];
  }

  readonly setAttribute = (): void => undefined;
  readonly removeAttribute = (): void => undefined;
  readonly showModal = (): void => undefined;
  readonly close = (): void => undefined;
  click(): void {
    this.dispatchEvent(new Event("click", { cancelable: true }));
  }

  /** Une touche d'activation : le navigateur clique le bouton focalisé, répétitions comprises. */
  pressKey(key: string, repeat: boolean): void {
    const event = Object.assign(new Event("keydown", { cancelable: true }), { key, repeat });
    if (this.dispatchEvent(event)) {
      this.click();
    }
  }

  find(matches: (node: FakeElement) => boolean): FakeElement | undefined {
    if (matches(this)) {
      return this;
    }
    for (const child of this.children) {
      const found = child instanceof FakeElement ? child.find(matches) : undefined;
      if (found !== undefined) {
        return found;
      }
    }
    return undefined;
  }
}

const CONFIG = {
  translate: (key: string) => key,
  getLanguage: () => "fr",
  getPortraitUrl: () => "",
  getInputPromptSheetUrl: () => "",
  getCursorSheetUrl: () => "",
  getCameraKeyLabels: () => ({}),
  getWeatherIconUrl: () => "",
} as unknown as UiDomConfig;

const INSETS = {
  firstCell: () => null,
  observe: () => undefined,
  subscribe: () => () => undefined,
  onChange: () => () => undefined,
} as unknown as ChromeInsetProbe;

function openVictory(adventure: boolean) {
  const host = new FakeElement();
  const onExit = vi.fn();
  const chrome = createBattleChrome({
    host: host as unknown as HTMLElement,
    onExit,
    onReplay: () => undefined,
    canReplay: false,
    config: CONFIG,
    insets: INSETS,
    signal: new AbortController().signal,
  });
  const summary: BattleOutcomeSummary = {
    kind: BattleOutcomeKind.Decided,
    winnerTeam: [],
    turns: 3,
    ...(adventure ? { sides: [] } : {}),
  };
  chrome.showVictory("player-1", summary);
  const label = adventure ? "battle.continue" : "battle.backToMenu";
  const exit = host.find((node) => node.textContent === label);
  if (exit === undefined) {
    throw new Error("no exit button on the victory dialog");
  }
  return { host, chrome, exit, onExit };
}

describe("the victory dialog", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["performance"] });
    vi.stubGlobal("document", {
      baseURI: "https://game.test/",
      createElement: () => new FakeElement(),
      createElementNS: () => new FakeElement(),
      addEventListener: () => undefined,
    });
    vi.stubGlobal(
      "ResizeObserver",
      class {
        readonly observe = (): void => undefined;
      },
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("stays open in Adventure when the press that opened it is hammered", () => {
    const { exit, onExit } = openVictory(true);

    exit.click();
    exit.pressKey("Enter", false);
    expect(onExit).not.toHaveBeenCalled();

    vi.advanceTimersByTime(300);
    exit.click();
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it.each(["Enter", " "])("ignores a held key in Adventure, however long: %j", (key) => {
    const { exit, onExit } = openVictory(true);

    vi.advanceTimersByTime(5000);
    exit.pressKey(key, true);
    expect(onExit).not.toHaveBeenCalled();

    exit.pressKey(key, false);
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it("answers at once in Combat mode, as before", () => {
    const { exit, onExit } = openVictory(false);

    exit.click();

    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it("hides the turn banner once the Adventure battle is over", () => {
    const { host, chrome } = openVictory(true);
    const banner = host.find((node) => node.className === "bc-turn");
    expect(banner?.hidden).toBe(false);

    chrome.hideTurnBanner();

    expect(banner?.hidden).toBe(true);
  });
});
