import { story } from "../story/story-text";

/** De quoi lire deux phrases, même en plein combat. */
const NOTICE_MS = 15_000;

/**
 * « Ta partie ne s'enregistre plus » : une bulle par-dessus l'écran du moment, carte ou combat. Elle ne
 * prend ni clic ni focus, et s'efface seule.
 */
export function showUnsavedNotice(): void {
  const notice = document.createElement("div");
  notice.className = "adv-unsaved-notice";
  notice.dataset.testid = "adventure-unsaved-notice";
  notice.setAttribute("role", "alert");
  notice.textContent = story("adventure.unsaved", { export: story("menu.export") });
  document.body.append(notice);
  setTimeout(() => notice.remove(), NOTICE_MS);
}
