/**
 * Held-item icons (plan 168): a single `item-icons.png` grid inside the sprite bundle, cropped so that callers
 * keep a plain `getItemIconUrl(id)` for their `<img src>`.
 */

import { getItemIconCell, getItemIconSheetUrl } from "@pokemon-tactic/view-core";
import { SheetCrops } from "./sheet-crops";

const icons = new SheetCrops(getItemIconCell);

/** Decode the item-icon sheet once at boot (after the sprite bundle is loaded). */
export function prepareItemIconSheet(): Promise<void> {
  return icons.prepare(getItemIconSheetUrl);
}

export function getItemIconUrl(itemId: string): string {
  return icons.url(itemId);
}
