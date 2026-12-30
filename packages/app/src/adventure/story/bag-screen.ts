import {
  ADVENTURE_ITEMS,
  AdventureItemEffectKind,
  type AdventureItemId,
  isAdventureItemId,
} from "@pokemon-tactic/core";
import { BICYCLE, badgesOf } from "@pokemon-tactic/data";
import { getItemIconUrl } from "../../team/item-icon-sheet";
import { el } from "../../ui/dom/screens/elements";
import type { AdventureSave } from "../campaign/adventure-save";
import { isMegaStone } from "../campaign/mega-stones";
import { ownedMachines } from "../campaign/team-moves";
import { adventureItemIcons } from "../dialogue/sprite-sheet";
import { iconRow, itemRow, keyItemIcon } from "./item-rows";
import { moveSummary } from "./moves-panel";
import type { PanelButton } from "./pokemon-parts";
import { regionalStory } from "./regional-text";
import { regionOf } from "./regions";
import { badgeName, itemName, story } from "./story-text";
import { KeyItem } from "./storyline";

export type BagCategory =
  | "healing"
  | "balls"
  | "evolution"
  | "machines"
  | "keyItems"
  | "megaStones"
  | "badges";

interface BagScreen {
  readonly save: AdventureSave;
  readonly category: BagCategory;
  readonly button: PanelButton;
  readonly choose: (category: BagCategory) => void;
  readonly give: (itemId: AdventureItemId) => void;
}

interface Pocket {
  readonly id: BagCategory;
  readonly label: string;
  readonly rows: readonly HTMLElement[];
  /** Une poche que le joueur n'a pas encore découverte ne se montre que remplie. */
  readonly isSecret?: boolean;
}

/** Le Sac : une poche par catégorie, une seule ouverte. */
export function bagScreen({ save, category, button, choose, give }: BagScreen): HTMLElement[] {
  const pockets = pocketsOf(save, button, give).filter(
    ({ rows, isSecret }) => isSecret !== true || rows.length > 0,
  );
  const open = pockets.find(({ id }) => id === category) ?? pockets[0];
  const tabs = el("div", "adv-bag-tabs");
  for (const pocket of pockets) {
    const tab = button(pocket.label, () => choose(pocket.id), "adv-bag-tab");
    tab.dataset.category = pocket.id;
    tab.ariaPressed = String(pocket === open);
    tabs.append(tab);
  }
  const list = el("div", "adv-bag-list", "adventure-bag");
  if (open === undefined || open.rows.length === 0) {
    const empty = el("small");
    empty.textContent = story("panel.empty");
    list.append(empty);
  } else {
    list.append(...open.rows);
  }
  const body = el("div", "adv-bag");
  body.append(tabs, list);
  return [body];
}

function pocketsOf(
  save: AdventureSave,
  button: PanelButton,
  give: (itemId: AdventureItemId) => void,
): readonly Pocket[] {
  const owned = Object.entries(save.bag).filter(
    (entry): entry is [AdventureItemId, number] =>
      isAdventureItemId(entry[0]) && (entry[1] ?? 0) > 0,
  );
  const itemRows = (...kinds: AdventureItemEffectKind[]): HTMLElement[] =>
    owned
      .filter(([itemId]) => kinds.includes(ADVENTURE_ITEMS[itemId].effect.kind))
      .map(([itemId, count]) =>
        itemRow(
          itemId,
          `× ${count}`,
          ADVENTURE_ITEMS[itemId].effect.kind === AdventureItemEffectKind.Evolve
            ? [button(story("panel.use"), () => give(itemId), "adv-item-use")]
            : [],
        ),
      );
  // Le Pokédex a son onglet, la Bicyclette son bouton sur la carte : ils ne sont pas rangés au Sac.
  const keyItems = save.keyItems.filter(
    (key) => key !== KeyItem.Pokedex && key !== BICYCLE && !isMegaStone(key),
  );
  return [
    {
      id: "healing",
      label: story("panel.healItems"),
      rows: itemRows(AdventureItemEffectKind.Heal, AdventureItemEffectKind.Cure),
    },
    {
      id: "balls",
      label: story("panel.balls"),
      rows: itemRows(AdventureItemEffectKind.Ball),
    },
    {
      id: "evolution",
      label: story("bag.evolution"),
      rows: itemRows(AdventureItemEffectKind.Evolve),
      isSecret: true,
    },
    {
      id: "machines",
      label: story("bag.machines"),
      rows: ownedMachines(save).map((moveId) => machineRow(save, moveId)),
      isSecret: true,
    },
    {
      id: "keyItems",
      label: story("panel.keyItems"),
      rows: keyItems.map((key) =>
        iconRow(adventureItemIcons.url(keyItemIcon(key)), itemName(key), "", []),
      ),
    },
    {
      id: "megaStones",
      label: story("panel.megaStones"),
      rows: save.keyItems
        .filter(isMegaStone)
        .map((stone) => iconRow(getItemIconUrl(stone), itemName(stone), "", [])),
      isSecret: true,
    },
    {
      id: "badges",
      label: regionalStory(save, "panel.badgeCase"),
      rows: badgesOf(regionOf(save).story).map((badge) => badgeRow(save, badge)),
    },
  ];
}

function machineRow({ team }: AdventureSave, moveId: string): HTMLElement {
  const row = el("div", "adv-known-move");
  row.tabIndex = 0;
  row.append(...moveSummary({ species: team[0]?.species ?? "" }, { moveId }));
  return row;
}

/** Un badge de la région en cours ; celui qui manque reste en creux. */
function badgeRow(save: AdventureSave, badge: string): HTMLElement {
  const isOwned = save.badges.includes(badge);
  const row = el("div", "adv-row");
  row.tabIndex = 0;
  const frame = el("span", "adv-badge");
  frame.dataset.owned = String(isOwned);
  const url = adventureItemIcons.url(badge);
  if (url !== null && isOwned) {
    const icon = document.createElement("img");
    icon.src = url;
    icon.alt = "";
    frame.append(icon);
  }
  const name = el(isOwned ? "span" : "small", "adv-grow");
  name.textContent = badgeName(badge);
  row.append(frame, name);
  return row;
}
