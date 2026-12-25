import { loadSpriteBundle } from "@pokemon-tactic/view-core";
import { t } from "../i18n/index.js";
import { isBrowserSupported } from "../platform/browser-support.js";
import "../styles/splash.css";
import { prepareItemIconSheet } from "../team/item-icon-sheet.js";
import { preparePortraitSheet } from "../team/portrait-sheet.js";

const FADE_MS = 320;
/** What the bar waits on once the sprites are in: portraits, item icons, sound. */
const AFTER_SPRITES = 3;

/**
 * Initial splash screen (plan 135). Shown over `#game-root` at the very start of boot,
 * BEFORE any screen that renders a Pokemon. Downloads the sprite manifest and the base file
 * (`sprites-base.bin`: the Clonage doll) with a real progress bar, decodes the
 * portrait sheet, then fades out and resolves. Every boot path (menu / combat / preview / sandbox)
 * awaits this once; a battle then downloads its species' files behind its own loading veil
 * (plan 267). The browser caches every file, making later loads instant. On failure it surfaces a retry button (no game without sprites);
 * a browser too old to run the game gets a message instead (`browser-support.ts`).
 *
 * Distinct from `LoadingOverlay` (combat transitions + tips) by design (decision #2):
 * the splash owns the game title + entrance fade.
 */
export function runSplash(
  host: HTMLElement,
  /** Loaded behind the same bar, after the sprites: the menus' sound (plan 240). Never rejects. */
  alsoLoad: () => Promise<void> = () => Promise.resolve(),
): Promise<void> {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "splash";
    overlay.dataset.testid = "splash";

    const title = document.createElement("h1");
    title.className = "splash__title";
    title.textContent = "Pokémon Tactics";

    const barOuter = document.createElement("div");
    barOuter.className = "splash__bar";
    barOuter.setAttribute("role", "progressbar");
    barOuter.setAttribute("aria-valuemin", "0");
    barOuter.setAttribute("aria-valuemax", "100");
    barOuter.setAttribute("aria-valuenow", "0");
    const barFill = document.createElement("div");
    barFill.className = "splash__bar-fill";
    barOuter.append(barFill);

    const status = document.createElement("div");
    status.className = "splash__status";
    status.setAttribute("aria-live", "polite");

    overlay.append(title, barOuter, status);
    host.appendChild(overlay);
    // Trigger the entrance fade on the next frame (class added post-attach).
    requestAnimationFrame(() => overlay.classList.add("splash--visible"));

    const setProgress = (fraction: number): void => {
      const percent = Math.round(Math.max(0, Math.min(1, fraction)) * 100);
      barFill.style.inlineSize = `${percent}%`;
      barOuter.setAttribute("aria-valuenow", String(percent));
    };

    const fadeOutAndResolve = (): void => {
      overlay.classList.remove("splash--visible");
      window.setTimeout(() => {
        overlay.remove();
        resolve();
      }, FADE_MS);
    };

    const attempt = (): void => {
      status.textContent = "";
      barOuter.hidden = false;
      Promise.resolve()
        .then(() =>
          loadSpriteBundle({
            version: __APP_VERSION__,
            baseHash: __SPRITE_BASE_HASH__,
            onProgress: (fraction) => setProgress(fraction / (AFTER_SPRITES + 1)),
          }),
        )
        .then(() => {
          let done = 1;
          const advance = (): void => {
            done += 1;
            setProgress(done / (AFTER_SPRITES + 1));
          };
          const loads = [preparePortraitSheet(), prepareItemIconSheet(), alsoLoad()];
          return Promise.all(loads.map((load) => load.then(advance)));
        })
        .then(fadeOutAndResolve)
        .catch(() => {
          barOuter.hidden = true;
          status.textContent = t("splash.loadFailed");
          const retry = document.createElement("button");
          retry.type = "button";
          retry.className = "splash__retry";
          retry.textContent = t("splash.retry");
          retry.addEventListener("click", () => {
            retry.remove();
            attempt();
          });
          status.append(retry);
        });
    };

    // An old browser gets a message instead of a game that would fail silently; the splash stays.
    void isBrowserSupported().then((supported) => {
      if (supported) {
        attempt();
        return;
      }
      barOuter.hidden = true;
      status.textContent = t("splash.unsupported");
    });
  });
}
