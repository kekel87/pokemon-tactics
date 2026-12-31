import { freezeScreen } from "./encounter-intro";

let cover: HTMLElement | null = null;

/** Red passe une frontière : l'image de la carte qu'il quitte reste devant, le temps que la suivante se charge. */
export function coverCrossing(screen: HTMLElement): void {
  uncoverCrossing();
  cover = freezeScreen(screen);
  cover.classList.add("wm-crossing");
  document.body.append(cover);
}

export function uncoverCrossing(): void {
  cover?.remove();
  cover = null;
}
