import {
  computeCombatStats,
  type Nature,
  SP_PER_STAT_MAX,
  SP_TOTAL_MAX,
  type StatSpread,
} from "@pokemon-tactic/core";
import { type AbilitySlot, loadData } from "@pokemon-tactic/data";
import { t } from "../../i18n";
import { getAbilityInfo } from "../../team/team-builder-data";
import { el } from "../../ui/dom/screens/elements";
import { STAT_ROWS } from "../../ui/team/EditRightPanel";
import { appendNatureLabel } from "../../ui/team/NaturePickerModal";
import { NATURE_I18N, NATURE_ORDER } from "../../ui/team/natures";
import type { AdventureSave, OwnedPokemon } from "../campaign/adventure-save";
import { type Feature, isOpen, OPENS_AFTER } from "../campaign/finished-regions";
import {
  abilityChoicesOf,
  currentAbilityOf,
  SETTING_PRICES,
  spentPoints,
  statSpreadPrice,
  withPoints,
} from "../campaign/team-settings";
import { pokemonHead } from "./pokemon-head";
import { story } from "./story-text";

type SettingsTab = "statPoints" | "nature" | "ability";

/** Ce que le joueur a choisi dans l'écran des réglages : il survit au re-rendu. */
export interface SettingsView {
  tab: SettingsTab;
  /** La répartition en cours, payée d'un coup à la validation. */
  spread: StatSpread;
}

interface SettingsPanel {
  readonly save: AdventureSave;
  readonly pokemon: OwnedPokemon;
  readonly view: SettingsView;
  readonly button: (label: string, run: () => void, testid: string) => HTMLButtonElement;
  readonly changeView: (change: Partial<SettingsView>) => void;
  readonly setStatSpread: (spread: StatSpread) => void;
  readonly setNature: (nature: Nature) => void;
  readonly setAbility: (slot: AbilitySlot) => void;
  readonly back: () => void;
}

/** Une pression ajoute quatre points : huit remplissent une stat. */
const POINTS_PER_PRESS = 4;

/** L'écran des réglages payants d'un Pokémon : points de stats, nature, talent. */
export function settingsPanel(panel: SettingsPanel): HTMLElement[] {
  const { save, pokemon, view, button, changeView } = panel;
  const tabs = el("div", "adv-move-tabs");
  // Avec les onglets : seul au-dessus à droite, les flèches en descendraient droit sur les stats.
  tabs.append(button(story("panel.back"), panel.back, "adv-settings-back"));
  for (const tab of ["statPoints", "nature", "ability"] as const) {
    const choice = button(
      story(`settings.${tab}`),
      () => changeView({ tab }),
      `adv-settings-tab-${tab}`,
    );
    choice.ariaPressed = String(view.tab === tab);
    tabs.append(choice);
  }
  const contents = { statPoints: statRows, nature: natureRows, ability: abilityRows };
  return [
    pokemonHead(pokemon, note(story("panel.money", { amount: save.money }))),
    tabs,
    ...contents[view.tab](panel),
  ];
}

function note(text: string): HTMLElement {
  const node = el("small");
  node.textContent = text;
  return node;
}

/** Ce qui manque pour ouvrir ce réglage ; rien s'il est ouvert. */
export function lockNote(save: AdventureSave, feature: Feature): HTMLElement[] {
  const count = OPENS_AFTER[feature];
  return isOpen(save, feature)
    ? []
    : [note(count === 1 ? story("settings.lockedOne") : story("settings.locked", { count }))];
}

/** Pas `disabled` : le contrôle garde le focus, à la manette comme au clavier. */
function setUsable(control: HTMLButtonElement, isUsable: boolean): void {
  control.ariaDisabled = String(!isUsable);
}

function statRows(panel: SettingsPanel): HTMLElement[] {
  const { save, pokemon, view, button, changeView } = panel;
  const { spread } = view;
  const open = isOpen(save, "statPoints");
  const owned = pokemon.statSpread ?? {};
  const used = spentPoints(spread);
  const baseStats = loadData().pokemon.find(({ id }) => id === pokemon.species)?.baseStats;
  const stats = baseStats && computeCombatStats(baseStats, pokemon.level, pokemon.nature, spread);
  const list = el("div", "adv-stat-list");
  for (const { key, labelKey } of STAT_ROWS) {
    const points = spread[key] ?? 0;
    const row = el("div", "adv-stat-row");
    row.dataset.stat = key;
    const label = el("span", "adv-move-name");
    label.textContent = t(labelKey);
    const value = el("strong");
    value.textContent = String(stats?.[key] ?? "");
    const change = (amount: number) => () =>
      changeView({ spread: open ? withPoints(spread, key, amount) : spread });
    const less = button("−", change(-POINTS_PER_PRESS), "adv-stat-less");
    setUsable(less, open && points > 0);
    const count = el("span", "adv-stat-points");
    count.textContent = `${points}/${SP_PER_STAT_MAX}`;
    const more = button("+", change(POINTS_PER_PRESS), "adv-stat-more");
    setUsable(more, open && points < SP_PER_STAT_MAX && used < SP_TOTAL_MAX);
    less.ariaLabel = `${t(labelKey)} −`;
    more.ariaLabel = `${t(labelKey)} +`;
    row.append(label, value, less, count, more);
    list.append(row);
  }
  const price = statSpreadPrice(owned, spread);
  const confirm = button(
    story("settings.confirm", { price }),
    () => panel.setStatSpread(spread),
    "adv-stat-confirm",
  );
  const isChanged = STAT_ROWS.some(({ key }) => (spread[key] ?? 0) !== (owned[key] ?? 0));
  setUsable(confirm, open && isChanged && price <= save.money);
  const summary = story("settings.points", {
    used,
    total: SP_TOTAL_MAX,
    price: SETTING_PRICES.statPoint,
  });
  return [...lockNote(save, "statPoints"), note(summary), list, confirm];
}

function natureRows({ save, pokemon, button, setNature }: SettingsPanel): HTMLElement[] {
  const list = el("div", "adv-move-list");
  for (const nature of NATURE_ORDER) {
    const isCurrent = pokemon.nature === nature;
    const choice = button("", () => setNature(nature), "adv-nature-choice");
    choice.dataset.nature = nature;
    appendNatureLabel(choice, nature, NATURE_I18N[nature]);
    choice.append(priceOrCurrent(isCurrent, SETTING_PRICES.nature));
    setUsable(choice, isOpen(save, "nature") && !isCurrent && SETTING_PRICES.nature <= save.money);
    list.append(choice);
  }
  return [...lockNote(save, "nature"), list];
}

function abilityRows({ save, pokemon, button, setAbility }: SettingsPanel): HTMLElement[] {
  const current = currentAbilityOf(pokemon);
  const list = el("div", "adv-move-list");
  for (const { slot, abilityId, price, feature } of abilityChoicesOf(pokemon)) {
    const isCurrent = abilityId === current;
    const info = getAbilityInfo(abilityId);
    const choice = button("", () => setAbility(slot), "adv-ability-choice");
    choice.dataset.ability = abilityId;
    const text = el("span", "adv-move-name");
    const name = el("strong");
    name.textContent = info?.name ?? abilityId;
    text.append(name);
    if (slot === "hidden") {
      text.append(" ", note(story("settings.hidden")));
    }
    text.append(el("br"), note(info?.shortDescription ?? ""));
    const isUsable = isOpen(save, feature) && !isCurrent && price <= save.money;
    choice.append(
      text,
      ...(isCurrent ? [] : lockNote(save, feature)),
      priceOrCurrent(isCurrent, price),
    );
    setUsable(choice, isUsable);
    list.append(choice);
  }
  return [list];
}

function priceOrCurrent(isCurrent: boolean, price: number): HTMLElement {
  return note(isCurrent ? story("settings.current") : story("settings.price", { price }));
}
