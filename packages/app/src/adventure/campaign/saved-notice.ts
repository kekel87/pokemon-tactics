import { story } from "../story/story-text";
import { pixelIcon } from "../world-map/pixel-icon";
import { onAdventureChanged } from "./adventure-store";

/** Le temps de le voir du coin de l'œil. */
const SAVED_MS = 1500;

/** « Enregistré », montré un instant à chaque écriture réussie de la partie, sur la carte et les panneaux. */
export function createSavedNotice(): { readonly element: HTMLElement; readonly stop: () => void } {
  const element = document.createElement("div");
  element.className = "adv-saved-notice";
  element.dataset.testid = "adventure-saved-notice";
  element.dataset.shown = "false";
  // Une annonce à chaque étape couvrirait le reste au lecteur d'écran ; l'échec, lui, est une alerte.
  element.setAttribute("aria-hidden", "true");
  element.append(pixelIcon("save"), story("adventure.saved"));
  let timer: ReturnType<typeof setTimeout> | undefined;
  const unsubscribe = onAdventureChanged((_save, isWritten) => {
    clearTimeout(timer);
    element.dataset.shown = String(isWritten);
    timer = setTimeout(() => {
      element.dataset.shown = "false";
    }, SAVED_MS);
  });
  return {
    element,
    stop: () => {
      clearTimeout(timer);
      unsubscribe();
    },
  };
}
