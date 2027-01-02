import {
  ADVENTURE_ITEMS,
  type AdventureItemEffect,
  AdventureItemEffectKind,
  AdventureItemId,
} from "@pokemon-tactic/core";
import { t } from "../../i18n";
import { el } from "../../ui/dom/screens/elements";
import { adventureItemIcons } from "../dialogue/sprite-sheet";
import { stopWithoutAction } from "./pokemon-parts";
import { itemName, story } from "./story-text";

export function effectText(itemId: AdventureItemId, effect: AdventureItemEffect): string {
  switch (effect.kind) {
    case AdventureItemEffectKind.Heal:
      return story("panel.heals", { hp: effect.hp });
    case AdventureItemEffectKind.Cure:
      return story(`panel.cures.${effect.cures}`);
    case AdventureItemEffectKind.Ball:
      return itemId === AdventureItemId.MasterBall
        ? t("item.effect.sureCatch")
        : story("panel.catchRate", { bonus: effect.ballBonus });
    case AdventureItemEffectKind.Evolve:
      return story("panel.evolves");
    case AdventureItemEffectKind.Repel:
      return story("panel.repels", { steps: effect.steps });
    case AdventureItemEffectKind.Lure:
      return story("panel.lures");
  }
}

export function itemRow(
  itemId: AdventureItemId,
  detail: string,
  actions: readonly HTMLButtonElement[],
): HTMLElement {
  return iconRow(
    adventureItemIcons.url(itemId),
    itemName(itemId),
    detail,
    actions,
    effectText(itemId, ADVENTURE_ITEMS[itemId].effect),
  );
}

/** L'icône d'un objet rare : toutes les CS partagent la même disquette. */
export function keyItemIcon(key: string): string {
  return key.startsWith("hm-") ? "hm" : key;
}

/** Sans image, la place reste réservée : les libellés restent alignés. */
export function itemIcon(url: string | null): HTMLImageElement {
  const icon = document.createElement("img");
  icon.alt = "";
  if (url === null) {
    icon.dataset.missing = "";
  } else {
    icon.src = url;
  }
  return icon;
}

export function iconRow(
  url: string | null,
  label: string,
  detail: string,
  actions: readonly HTMLButtonElement[],
  description?: string,
): HTMLElement {
  const row = el("div", "adv-row");
  const icon = itemIcon(url);
  const body = el("div", "adv-grow");
  body.textContent = label;
  if (description !== undefined) {
    const hint = el("small");
    hint.textContent = description;
    body.append(el("br"), hint);
  }
  const count = el("small");
  count.textContent = detail;
  row.append(icon, body, count, ...actions);
  stopWithoutAction(row, actions);
  return row;
}
