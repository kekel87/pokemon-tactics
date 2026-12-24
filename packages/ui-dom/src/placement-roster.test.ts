import { PlayerId } from "@pokemon-tactic/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { UiDomConfig } from "./config.js";
import { PlacementRoster, type PlacementRosterCallbacks } from "./placement-roster.js";

let focused: FakeElement | null = null;

class FakeElement {
  className = "";
  textContent = "";
  hidden = false;
  readonly dataset: Record<string, string> = {};
  readonly style = { setProperty: () => undefined };
  readonly addEventListener = (): void => undefined;
  private children: FakeElement[] = [];

  append(...nodes: FakeElement[]): void {
    this.children.push(...nodes);
  }

  appendChild(node: FakeElement): void {
    this.children.push(node);
  }

  replaceChildren(...nodes: FakeElement[]): void {
    if (this.children.some((child) => child === focused)) {
      focused = null;
    }
    this.children = nodes;
  }

  focus(): void {
    focused = this;
  }
}

const CONFIG = {
  translate: (key: string) => key,
  getLanguage: () => "fr",
  getPortraitUrl: () => "",
} as unknown as UiDomConfig;

function rosterWith(callbacks: Partial<PlacementRosterCallbacks>) {
  const roster = new PlacementRoster(CONFIG);
  const show = () =>
    roster.show(
      {
        playerId: PlayerId.Player1,
        teamIndex: 0,
        roster: ["bulbasaur", "pidgey"].map((id) => ({
          pokemonId: `p1-${id}`,
          definitionId: id,
          placed: false,
        })),
        selectedPokemonId: "p1-bulbasaur",
        maxPokemon: 6,
      },
      { onSelect: () => undefined, ...callbacks },
    );
  show();
  const press = (direction: "left" | "right") => {
    if (!roster.moveActionFocus(direction)) {
      show();
    }
  };
  return { roster, press };
}

describe("PlacementRoster, focus of its buttons", () => {
  beforeEach(() => {
    focused = null;
    vi.stubGlobal("HTMLButtonElement", FakeElement);
    vi.stubGlobal("document", {
      createElement: () => new FakeElement(),
      get activeElement() {
        return focused;
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(["left", "right"] as const)("keeps Auto focused on %s when it is alone", (direction) => {
    const { roster, press } = rosterWith({ onAuto: () => undefined });
    roster.focusFirstAction();

    press(direction);

    expect(focused?.dataset.testid).toBe("placement-auto");
  });

  it("goes from Done to Auto and back, and stops at both ends", () => {
    const { roster, press } = rosterWith({ onAuto: () => undefined, onFinish: () => undefined });
    roster.focusFirstAction();
    expect(focused?.dataset.testid).toBe("placement-finish");

    press("right");
    expect(focused?.dataset.testid).toBe("placement-finish");
    press("left");
    press("left");
    expect(focused?.dataset.testid).toBe("placement-auto");
    press("right");
    expect(focused?.dataset.testid).toBe("placement-finish");
  });

  it("leaves the arrows to the Pokemon in Combat mode, even from Done", () => {
    const { roster } = rosterWith({ onFinish: () => undefined });
    roster.focusFirstAction();

    expect(roster.moveActionFocus("left")).toBe(false);
  });
});
