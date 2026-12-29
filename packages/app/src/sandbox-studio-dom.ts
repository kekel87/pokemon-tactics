import { createButton } from "@pokemon-tactic/ui-dom";
import { t } from "./i18n/index.js";
import "./styles/sandbox-studio.css";

const HIDDEN_KEY = "pt-sandbox-panel-hidden";
const TOGGLE_KEY = "KeyH";

export interface SandboxStudioDom {
  header: HTMLElement;
  headerActions: HTMLElement;
  columns: HTMLElement;
  playerColumn: HTMLElement;
  dummyColumn: HTMLElement;
  battleStrip: HTMLElement;
}

let cachedStudioDom: SandboxStudioDom | null = null;
let shortcut: AbortController | null = null;

/**
 * Build the studio chrome (header / player + dummy columns / battle strip) around
 * the game host. The Babylon build passes its `#game-root` (which
 * `sandbox-studio.css` reflows from fixed-fullscreen to a flex child via
 * `body[data-sandbox] #game-root`). Defaults to `#game-container`.
 */
export function initSandboxStudioDom(host?: HTMLElement): SandboxStudioDom {
  if (cachedStudioDom !== null) {
    return cachedStudioDom;
  }
  document.body.dataset.sandbox = "true";

  const gameContainer = host ?? document.getElementById("game-container");
  if (!gameContainer) {
    throw new Error("Sandbox studio: game host (#game-container) missing from DOM");
  }

  const header = document.createElement("header");
  header.className = "sb-header";

  const title = document.createElement("span");
  title.className = "sb-header-title";
  title.textContent = "Sandbox Studio";
  header.appendChild(title);

  const headerActions = document.createElement("div");
  headerActions.className = "sb-header-actions";
  header.appendChild(headerActions);

  const toggle = createButton({ label: "", variant: "ghost", onClick: () => togglePanel() });
  toggle.dataset.testid = "sandbox-panel-toggle";
  const showPanel = (isShown: boolean): void => {
    document.body.classList.toggle("sb-panel-hidden", !isShown);
    localStorage.setItem(HIDDEN_KEY, String(!isShown));
    toggle.textContent = `${t(isShown ? "sandbox.hidePanel" : "sandbox.showPanel")} (H)`;
  };
  const togglePanel = (): void => showPanel(document.body.classList.contains("sb-panel-hidden"));
  // Never in focus: the keys of the battle would press it again.
  toggle.addEventListener("pointerup", () => queueMicrotask(() => toggle.blur()));
  headerActions.appendChild(toggle);
  shortcut = new AbortController();
  window.addEventListener(
    "keydown",
    (event) => {
      const isTyping =
        event.target instanceof HTMLElement &&
        event.target.closest("input, select, textarea") !== null;
      if (
        event.code === TOGGLE_KEY &&
        !isTyping &&
        !event.repeat &&
        !event.ctrlKey &&
        !event.metaKey
      ) {
        togglePanel();
      }
    },
    { signal: shortcut.signal },
  );
  showPanel(localStorage.getItem(HIDDEN_KEY) !== "true");

  const columns = document.createElement("div");
  columns.className = "sb-columns";

  const playerColumn = document.createElement("div");
  playerColumn.className = "sb-column sb-column-player";

  const dummyColumn = document.createElement("div");
  dummyColumn.className = "sb-column sb-column-dummy";

  columns.appendChild(playerColumn);
  columns.appendChild(dummyColumn);

  const battleStrip = document.createElement("footer");
  battleStrip.className = "sb-battle-strip";

  document.body.insertBefore(header, gameContainer);
  gameContainer.insertAdjacentElement("afterend", columns);
  columns.insertAdjacentElement("afterend", battleStrip);

  cachedStudioDom = {
    header,
    headerActions,
    columns,
    playerColumn,
    dummyColumn,
    battleStrip,
  };
  return cachedStudioDom;
}

export function getSandboxStudioDom(): SandboxStudioDom {
  if (cachedStudioDom === null) {
    throw new Error("Sandbox studio DOM not initialized — call initSandboxStudioDom() first.");
  }
  return cachedStudioDom;
}

/**
 * Remove the studio chrome (header / columns / battle strip) and the
 * `body[data-sandbox]` flag, so exiting the sandbox to the FSM main menu leaves a
 * clean DOM (the menu screen mounts into `#game-root`, a sibling of this chrome).
 */
export function teardownSandboxStudioDom(): void {
  if (cachedStudioDom === null) {
    return;
  }
  cachedStudioDom.header.remove();
  cachedStudioDom.columns.remove();
  cachedStudioDom.battleStrip.remove();
  cachedStudioDom = null;
  shortcut?.abort();
  shortcut = null;
  document.body.classList.remove("sb-panel-hidden");
  delete document.body.dataset.sandbox;
}
