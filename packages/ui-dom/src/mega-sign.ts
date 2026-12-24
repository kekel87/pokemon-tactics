import { el } from "./dom-helpers.js";

/**
 * The Mega sign, on whatever shows a Pokémon that has Mega Evolved; drawn by `styles/mega-sign.css`.
 * Read out only where `setMegaSignLabel` names it.
 */
export function createMegaSign(testId: string): HTMLElement {
  const sign = el("span", "mega-sign", testId);
  sign.setAttribute("aria-hidden", "true");
  return sign;
}

/** Shows the sign under `label`, or hides it when there is none. */
export function setMegaSignLabel(sign: HTMLElement, label: string | undefined): void {
  sign.hidden = label === undefined;
  if (label !== undefined) {
    sign.setAttribute("role", "img");
    sign.setAttribute("aria-label", label);
    sign.removeAttribute("aria-hidden");
  }
}
