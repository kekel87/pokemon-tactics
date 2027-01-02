import {
  ADVENTURE_ITEMS,
  AdventureItemEffectKind,
  type AdventureItemId,
  isAdventureItemId,
} from "@pokemon-tactic/core";
import { BICYCLE, badgesOf, itemEvolutionOf } from "@pokemon-tactic/data";
import { getLanguage } from "../../i18n";
import { getItemIconUrl } from "../../team/item-icon-sheet";
import { getPortraitUrl } from "../../team/portrait-sheet";
import { el } from "../../ui/dom/screens/elements";
import type { AdventureSave, OwnedPokemon } from "../campaign/adventure-save";
import { canHeal } from "../campaign/heal-item";
import { isMegaStone } from "../campaign/mega-stones";
import { ownedMachines } from "../campaign/team-moves";
import {
  canUseLure,
  isWildFlute,
  toggleFlute,
  useLure,
  type WildFlute,
} from "../campaign/wild-lures";
import { adventureItemIcons } from "../dialogue/sprite-sheet";
import { effectText, itemIcon, keyItemIcon } from "./item-rows";
import { moveSummary } from "./move-summary";
import { hpMeter, levelText, type PanelButton, pokemonName } from "./pokemon-parts";
import { regionalStory } from "./regional-text";
import { regionOf } from "./regions";
import { badgeName, itemName, story } from "./story-text";
import { KeyItem } from "./storyline";

export type BagCategory =
  | "healing"
  | "balls"
  | "evolution"
  | "field"
  | "machines"
  | "keyItems"
  | "megaStones"
  | "badges";

/** Ce que le joueur regarde : une poche, et un objet dedans (le premier tant qu'il n'a rien choisi). */
export interface BagView {
  category: BagCategory;
  entry: string | null;
}

interface BagScreen {
  readonly save: AdventureSave;
  readonly view: BagView;
  readonly button: PanelButton;
  readonly changeView: (change: Partial<BagView>) => void;
  /** Donne l'objet choisi à ce Pokémon. */
  readonly give: (itemId: AdventureItemId, uid: string) => void;
  /** Se sert de l'objet sur la carte. */
  readonly use: (item: FieldItem) => void;
}

/** Ce qui s'utilise sur la carte : une Repousse, du Miel ou une Flûte. */
export type FieldItem = AdventureItemId | WildFlute;

export function useFieldItem(save: AdventureSave, item: FieldItem): void {
  if (isWildFlute(item)) {
    toggleFlute(save, item);
  } else {
    useLure(save, item);
  }
}

interface BagEntry {
  readonly id: string;
  readonly label: string;
  readonly icon: string | null;
  readonly count?: number;
  /** Ce que dit la fiche, sous le nom. */
  readonly details: readonly HTMLElement[];
  /** Un badge pas encore gagné. */
  readonly isMissing?: boolean;
  readonly itemId?: AdventureItemId;
  readonly field?: { readonly item: FieldItem; readonly label: string; readonly isUsable: boolean };
}

interface Pocket {
  readonly id: BagCategory;
  readonly label: string;
  readonly icon: string | null;
  readonly entries: readonly BagEntry[];
  /** Une poche que le joueur n'a pas encore découverte ne se montre que remplie. */
  readonly isSecret?: boolean;
}

export interface BagNodes {
  readonly body: HTMLElement;
  readonly team: HTMLElement;
  readonly pockets: HTMLElement;
  readonly list: HTMLElement;
  readonly chosen: BagEntry | undefined;
}

/** Le Sac : l'équipe, une poche ouverte, et la fiche de l'objet choisi, qui se donne en touchant un Pokémon. */
export function bagScreen({ save, view, button, changeView, give, use }: BagScreen): BagNodes {
  const pockets = pocketsOf(save).filter(
    ({ entries, isSecret }) => isSecret !== true || entries.length > 0,
  );
  const open = pockets.find(({ id }) => id === view.category) ?? pockets[0];
  const entries = open?.entries ?? [];
  const chosen = entries.find(({ id }) => id === view.entry) ?? entries[0];

  const tabs = el("div", "adv-bag-tabs");
  for (const pocket of pockets) {
    const tab = button("", () => changeView({ category: pocket.id, entry: null }), "adv-bag-tab");
    tab.dataset.category = pocket.id;
    tab.ariaPressed = String(pocket === open);
    tab.ariaLabel = pocket.label;
    const label = el("span");
    label.textContent = pocket.label;
    tab.append(itemIcon(pocket.icon), label);
    tabs.append(tab);
  }

  const list = el("div", "adv-bag-list", "adventure-bag");
  for (const entry of entries) {
    list.append(entryButton(entry, entry === chosen, button, changeView));
  }
  if (entries.length === 0) {
    list.append(line("small", story("panel.empty")));
  }

  const pocket = el("div", "adv-bag-pocket");
  pocket.append(tabs, list);
  const team = teamColumn(save, chosen?.itemId, button, give);
  const body = el("div", "adv-bag");
  body.append(team, pocket, entrySheet(chosen, save, button, use));
  return { body, team, pockets: tabs, list, chosen };
}

function evolutionWith(pokemon: OwnedPokemon, itemId: AdventureItemId): string | undefined {
  return itemEvolutionOf(pokemon, itemId)?.to;
}

function isHelped(pokemon: OwnedPokemon, itemId: AdventureItemId): boolean {
  return canHeal(pokemon, itemId) || evolutionWith(pokemon, itemId) !== undefined;
}

function isGiven(itemId: AdventureItemId): boolean {
  const { kind } = ADVENTURE_ITEMS[itemId].effect;
  return kind === AdventureItemEffectKind.Heal || kind === AdventureItemEffectKind.Evolve;
}

function teamColumn(
  { team }: AdventureSave,
  itemId: AdventureItemId | undefined,
  button: PanelButton,
  give: BagScreen["give"],
): HTMLElement {
  const column = el("div", "adv-bag-team", "adventure-bag-team");
  const given = itemId !== undefined && isGiven(itemId) ? itemId : undefined;
  for (const pokemon of team) {
    const isUseful = given !== undefined && isHelped(pokemon, given);
    const cell = button(
      "",
      () => {
        if (given !== undefined) {
          give(given, pokemon.uid);
        }
      },
      "adv-bag-pokemon",
    );
    cell.dataset.uid = pokemon.uid;
    cell.disabled = !isUseful;
    cell.dataset.state = given === undefined ? "idle" : isUseful ? "helped" : "useless";
    const portrait = el("img");
    portrait.src = getPortraitUrl(pokemon.species);
    portrait.alt = "";
    const text = el("span", "adv-bar-text");
    const head = el("span", "adv-bag-head");
    head.append(line("strong", pokemonName(pokemon)), levelText(pokemon));
    text.append(head, hpMeter(pokemon));
    const evolution = given === undefined ? undefined : evolutionWith(pokemon, given);
    if (evolution !== undefined) {
      text.append(line("small", `→ ${pokemonName({ species: evolution })}`));
    }
    cell.append(portrait, text);
    column.append(cell);
  }
  return column;
}

function entryButton(
  { id, label, icon, count, isMissing }: BagEntry,
  isChosen: boolean,
  button: PanelButton,
  changeView: BagScreen["changeView"],
): HTMLElement {
  const row = button("", () => changeView({ entry: id }), "adv-bag-entry");
  row.dataset.entry = id;
  row.dataset.missing = String(isMissing === true);
  row.ariaPressed = String(isChosen);
  // Aux flèches et à la manette, la fiche suit le focus ; valider ne sert alors qu'à aller à l'équipe.
  row.addEventListener("focus", () => {
    if (row.ariaPressed !== "true") {
      changeView({ entry: id });
    }
  });
  const name = el("span", "adv-grow");
  name.textContent = label;
  row.append(itemIcon(icon), name);
  if (count !== undefined) {
    row.append(line("small", `× ${count}`));
  }
  return row;
}

function entrySheet(
  entry: BagEntry | undefined,
  { team }: AdventureSave,
  button: PanelButton,
  use: BagScreen["use"],
): HTMLElement {
  const sheet = el("div", "adv-bag-sheet", "adventure-bag-sheet");
  if (entry === undefined) {
    return sheet;
  }
  sheet.append(itemIcon(entry.icon), line("h2", entry.label));
  if (entry.count !== undefined) {
    sheet.append(line("small", story("bag.owned", { count: entry.count })));
  }
  sheet.append(...entry.details);
  const { itemId, field } = entry;
  if (field !== undefined) {
    const action = button(field.label, () => use(field.item), "adv-bag-use");
    action.disabled = !field.isUsable;
    sheet.append(action);
    return sheet;
  }
  if (itemId === undefined) {
    return sheet;
  }
  if (!isGiven(itemId)) {
    sheet.append(line("small", story("bag.inBattle")));
  } else if (team.some((pokemon) => isHelped(pokemon, itemId))) {
    sheet.append(line("small", story("bag.choose")));
  } else {
    sheet.append(line("small", story("bag.nobody")));
  }
  return sheet;
}

/** Le rang d'un objet dans sa poche : du plus faible au plus fort, les remèdes après les Potions. */
function strengthOf(itemId: AdventureItemId): number {
  const { effect } = ADVENTURE_ITEMS[itemId];
  switch (effect.kind) {
    case AdventureItemEffectKind.Heal:
      return effect.hp;
    case AdventureItemEffectKind.Ball:
      return effect.ballBonus;
    case AdventureItemEffectKind.Cure:
    case AdventureItemEffectKind.Lure:
      return Number.MAX_SAFE_INTEGER;
    case AdventureItemEffectKind.Evolve:
      return 0;
    case AdventureItemEffectKind.Repel:
      return effect.steps;
  }
}

/** Toujours dans le même ordre, quel que soit celui où le joueur les a trouvés. */
const ITEM_ORDER: readonly AdventureItemId[] = Object.keys(ADVENTURE_ITEMS)
  .filter(isAdventureItemId)
  .sort((a, b) => strengthOf(a) - strengthOf(b));

function byLabel(a: BagEntry, b: BagEntry): number {
  return a.label.localeCompare(b.label, getLanguage());
}

function pocketsOf(save: AdventureSave): readonly Pocket[] {
  const owned = ITEM_ORDER.flatMap((itemId): [AdventureItemId, number][] => {
    const count = save.bag[itemId] ?? 0;
    return count > 0 ? [[itemId, count]] : [];
  });
  const items = (...kinds: AdventureItemEffectKind[]): BagEntry[] =>
    owned
      .filter(([itemId]) => kinds.includes(ADVENTURE_ITEMS[itemId].effect.kind))
      .map(([itemId, count]) => ({
        id: itemId,
        itemId,
        label: itemName(itemId),
        icon: adventureItemIcons.url(itemId),
        count,
        details: [line("p", effectText(itemId, ADVENTURE_ITEMS[itemId].effect))],
      }));
  // Le Pokédex a son onglet, la Bicyclette son bouton sur la carte : ils ne sont pas rangés au Sac.
  const keyItems = save.keyItems.filter(
    (key) => key !== KeyItem.Pokedex && key !== BICYCLE && !isMegaStone(key) && !isWildFlute(key),
  );
  const megaStones = save.keyItems.filter(isMegaStone);
  const badges = badgesOf(regionOf(save).story);
  return [
    {
      id: "healing",
      label: story("panel.healItems"),
      icon: adventureItemIcons.url("potion"),
      entries: items(AdventureItemEffectKind.Heal, AdventureItemEffectKind.Cure),
    },
    {
      id: "balls",
      label: story("panel.balls"),
      icon: adventureItemIcons.url("poke-ball"),
      entries: items(AdventureItemEffectKind.Ball),
    },
    {
      id: "evolution",
      label: story("bag.evolution"),
      icon: adventureItemIcons.url("fire-stone"),
      entries: items(AdventureItemEffectKind.Evolve),
      isSecret: true,
    },
    {
      id: "field",
      label: story("bag.field"),
      icon: adventureItemIcons.url("repel"),
      entries: [
        ...items(AdventureItemEffectKind.Repel, AdventureItemEffectKind.Lure).map((entry) =>
          lureEntry(save, entry),
        ),
        ...save.keyItems.filter(isWildFlute).map((flute) => fluteEntry(save, flute)),
      ],
      isSecret: true,
    },
    {
      id: "machines",
      label: story("bag.machines"),
      icon: adventureItemIcons.url("hm"),
      entries: ownedMachines(save)
        .map((moveId) => machineEntry(save, moveId))
        .sort(byLabel),
      isSecret: true,
    },
    {
      id: "keyItems",
      label: story("panel.keyItems"),
      icon: adventureItemIcons.url("poke-flute"),
      entries: keyItems.map((key) => ({
        id: key,
        label: itemName(key),
        icon: adventureItemIcons.url(keyItemIcon(key)),
        details: [],
      })),
    },
    {
      id: "megaStones",
      label: story("panel.megaStones"),
      icon: megaStones[0] === undefined ? null : getItemIconUrl(megaStones[0]),
      entries: megaStones
        .map((stone) => ({
          id: stone,
          label: itemName(stone),
          icon: getItemIconUrl(stone),
          details: [],
        }))
        .sort(byLabel),
      isSecret: true,
    },
    {
      id: "badges",
      label: regionalStory(save, "panel.badgeCase"),
      icon: badges[0] === undefined ? null : adventureItemIcons.url(badges[0]),
      entries: badges.map((badge) => {
        const isMissing = !save.badges.includes(badge);
        return {
          id: badge,
          label: badgeName(badge),
          icon: isMissing ? null : adventureItemIcons.url(badge),
          details: isMissing ? [line("small", story("bag.badgeMissing"))] : [],
          isMissing,
        };
      }),
    },
  ];
}

function lureEntry(save: AdventureSave, entry: BagEntry): BagEntry {
  const { itemId } = entry;
  return itemId === undefined
    ? entry
    : {
        ...entry,
        field: { item: itemId, label: story("bag.use"), isUsable: canUseLure(save, itemId) },
      };
}

function fluteEntry({ lures }: AdventureSave, flute: WildFlute): BagEntry {
  const isPlayed = lures?.flute === flute;
  return {
    id: flute,
    label: itemName(flute),
    icon: adventureItemIcons.url(flute),
    details: [
      line("p", story(`bag.${flute}`)),
      ...(isPlayed ? [line("small", story("bag.active"))] : []),
    ],
    field: { item: flute, label: story(isPlayed ? "bag.stop" : "bag.play"), isUsable: true },
  };
}

function machineEntry({ team }: AdventureSave, moveId: string): BagEntry {
  const [name, ...facts] = moveSummary(team[0]?.species ?? "", moveId);
  const summary = el("div", "adv-known-move");
  summary.append(...facts);
  return {
    id: moveId,
    label: name?.textContent ?? moveId,
    icon: adventureItemIcons.url("hm"),
    details: [summary, line("small", story("bag.teach"))],
  };
}

function line(tag: "small" | "p" | "h2" | "strong", text: string): HTMLElement {
  const node = el(tag);
  node.textContent = text;
  return node;
}
