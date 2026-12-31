import { computeCombatStats, SP_PER_STAT_MAX, SP_TOTAL_MAX } from "@pokemon-tactic/core";
import { getTypeName, loadData } from "@pokemon-tactic/data";
import { getLanguage, t } from "../../i18n";
import { InputSource } from "../../input/input-source";
import { getTypeIconUrl } from "../../team/asset-paths";
import { getPortraitUrl } from "../../team/portrait-sheet";
import { getAbilityInfo } from "../../team/team-builder-data";
import { el } from "../../ui/dom/screens/elements";
import { STAT_ROWS } from "../../ui/team/EditRightPanel";
import { appendNatureLabel, openNaturePickerModal } from "../../ui/team/NaturePickerModal";
import { NATURE_I18N, NATURE_ORDER } from "../../ui/team/natures";
import { createTypeFilterChip } from "../../ui/team/type-filter-chip";
import {
  ADVENTURE_TEAM_SIZE,
  type AdventureSave,
  type OwnedPokemon,
} from "../campaign/adventure-save";
import {
  type BoxSearch,
  BoxSort,
  type StoredPokemon,
  searchBox,
  storedPokemon,
} from "../campaign/box-order";
import { isOpen } from "../campaign/finished-regions";
import { carriedMegaStones, otherMegaStone } from "../campaign/mega-stones";
import { type PokemonPlace, placeOf, placesAfterMove } from "../campaign/pokemon-places";
import {
  abilityChoicesOf,
  currentAbilityOf,
  SETTING_PRICES,
  type SettingsChange,
  settingsPrice,
  spentPoints,
  withPoints,
} from "../campaign/team-settings";
import { moveSummary } from "./moves-panel";
import {
  disobedienceNote,
  experienceGauge,
  experienceToNext,
  gauge,
  genderMark,
  hpGauge,
  hpMeter,
  levelText,
  lockNote,
  type PanelButton,
  pokemonName,
  stoneRow,
  typeChips,
} from "./pokemon-parts";
import { itemName, type StoryKey, story } from "./story-text";

/** Ce que le joueur regarde et tient dans l'équipe et le PC : il survit au re-rendu. */
export interface TeamView {
  selected: string | null;
  /** Le Pokémon saisi : la prochaine place choisie est la sienne. */
  held: string | null;
  /** Le dernier déplacement a été refusé. */
  isRefused: boolean;
  /** Celui que le joueur demande à relâcher, en attente de sa confirmation. */
  releasing: string | null;
  /** Les réglages essayés sur un Pokémon, payés d'un coup à la validation. */
  draft: { readonly uid: string; readonly change: SettingsChange } | null;
  readonly search: BoxSearch;
  /** La liste du PC à l'écran : elle garde son défilement au re-rendu. */
  list: HTMLElement | null;
  /** La fiche du PC, de même. */
  sheet: HTMLElement | null;
}

interface TeamScreen {
  readonly save: AdventureSave;
  readonly view: TeamView;
  readonly button: PanelButton;
  /** Redessine la liste du PC, depuis le haut. */
  readonly searchAgain: () => void;
  readonly select: (uid: string) => void;
  readonly hold: (uid: string) => void;
  readonly drop: () => void;
  readonly move: (from: PokemonPlace, to: PokemonPlace) => void;
  readonly toggleFavorite: (uid: string) => void;
  /** Demande à relâcher ce Pokémon ; `null` y renonce. */
  readonly askRelease: (uid: string | null) => void;
  readonly release: (uid: string) => void;
  readonly swapStone: (uid: string) => void;
  readonly openMoves: (uid: string) => void;
  readonly edit: (uid: string, change: SettingsChange) => void;
  readonly confirmEdit: () => void;
}

/** L'Équipe : ses six places, puis la fiche du Pokémon choisi. */
export function teamScreen(screen: TeamScreen): HTMLElement[] {
  const { save, view } = screen;
  const pokemon = save.team.find(({ uid }) => uid === view.selected) ?? save.team[0];
  const body = el("div", "adv-sheet");
  if (pokemon !== undefined) {
    body.append(identity(screen, pokemon), figures(screen, pokemon));
  }
  const pending = pokemon === undefined ? [] : pendingBar(screen, pokemon);
  return [teamRow(screen, pokemon), ...refusal(view), body, ...pending];
}

/** Le PC : l'équipe à gauche, la liste au milieu avec sa recherche, la fiche du Pokémon choisi à droite. */
export function boxScreen(screen: TeamScreen): HTMLElement[] {
  const { save, view } = screen;
  const stored = storedPokemon(save.box);
  const pokemon =
    [...save.box, ...save.team].find(({ uid }) => uid === view.selected) ??
    searchBox(stored, view.search)[0]?.pokemon ??
    save.team[0];

  const list = el("div", "adv-box", "adventure-box");
  list.dataset.navGrid = "";
  // Lâcher un Pokémon de l'équipe à côté des autres le range au PC.
  list.dataset.place = `box:${save.box.length}`;
  // Un Pokémon du PC ne se pose que dans l'équipe.
  list.dataset.holding = String(placeOf(save, view.held)?.list === "team");
  view.list = list;
  const count = note("");
  count.className = "adv-box-count";
  const refresh = (): void => {
    const found = searchBox(stored, view.search);
    count.textContent =
      found.length === stored.length
        ? story("box.count", { count: stored.length })
        : `${found.length} / ${stored.length}`;
    list.replaceChildren(
      ...found.map((entry) => {
        const place: PokemonPlace = { list: "box", index: entry.index };
        const row = slot(screen, place, entry.pokemon, entry.pokemon === pokemon);
        row.append(typeIcons(entry.types));
        return row;
      }),
    );
    if (found.length === 0) {
      list.append(note(story(stored.length === 0 ? "box.empty" : "box.notFound")));
    }
  };
  refresh();

  const middle = el("div", "adv-box-middle");
  middle.append(searchRow(screen, count, refresh), ...filterRow(screen, stored), list);

  const team = teamRow(screen, pokemon);
  team.className = "adv-box-team";
  const body = el("div", "adv-box-body");
  body.append(team, middle);
  if (pokemon !== undefined) {
    const sheet = el("div", "adv-box-sheet");
    view.sheet = sheet;
    sheet.append(identity(screen, pokemon), stats(screen, pokemon));
    const side = el("div", "adv-box-side");
    const [pending = actions(screen, pokemon)] = pendingBar(screen, pokemon);
    side.append(sheet, pending);
    body.append(side);
  }
  return [...refusal(view), body];
}

const SORT_LABELS: Readonly<Record<BoxSort, StoryKey>> = {
  [BoxSort.Recent]: "box.recent",
  [BoxSort.Number]: "box.number",
  [BoxSort.Level]: "box.level",
  [BoxSort.Name]: "box.name",
};

/** Le champ de recherche garde son texte et son curseur : seule la liste se redessine à la frappe. */
function searchRow(
  { view: { search }, searchAgain }: TeamScreen,
  count: HTMLElement,
  refresh: () => void,
): HTMLElement {
  const row = el("div", "adv-box-search");
  const field = el("input", "tb-picker-search", "adv-box-query");
  field.type = "text";
  field.placeholder = story("box.search");
  field.ariaLabel = story("box.search");
  field.value = search.query;
  // Une manette n'écrit pas : elle passe aux filtres.
  field.dataset.navSkip = InputSource.Gamepad;
  field.addEventListener("input", () => {
    search.query = field.value;
    refresh();
  });
  const sorts = el("select", "adv-box-sort", "adv-box-sort");
  sorts.ariaLabel = story("box.sort");
  for (const sort of Object.values(BoxSort)) {
    const option = el("option");
    option.value = sort;
    option.textContent = story(SORT_LABELS[sort]);
    option.selected = sort === search.sort;
    sorts.append(option);
  }
  sorts.addEventListener("change", () => {
    search.sort = Object.values(BoxSort).find((sort) => sort === sorts.value) ?? BoxSort.Recent;
    searchAgain();
  });
  row.append(field, sorts, count);
  return row;
}

/** Une puce par génération et par type présents au PC ; rien quand il n'y a rien à trier. */
function filterRow(
  { view: { search }, button, searchAgain }: TeamScreen,
  stored: readonly StoredPokemon[],
): HTMLElement[] {
  const generations = [...new Set(stored.map(({ generation }) => generation))].sort(
    (a, b) => a - b,
  );
  const types = [...new Set(stored.flatMap((entry) => entry.types))].sort();
  if (types.length < 2) {
    return [];
  }
  const row = el("div", "adv-box-filters");
  if (generations.length > 1) {
    for (const generation of generations) {
      const chip = button(
        `Gen ${generation}`,
        () => {
          search.generation = search.generation === generation ? null : generation;
          searchAgain();
        },
        "adv-box-generation",
      );
      chip.className = "tb-filter-chip";
      chip.dataset.state = search.generation === generation ? "active" : "idle";
      row.append(chip);
    }
  }
  for (const type of types) {
    const chip = createTypeFilterChip(type, search.types, "adv-box-type", searchAgain);
    chip.title = getTypeName(type, getLanguage());
    row.append(chip);
  }
  return [row];
}

function typeIcons(types: readonly string[]): HTMLElement {
  const icons = el("span", "adv-slot-types");
  for (const type of types) {
    const icon = el("img");
    icon.src = getTypeIconUrl(type);
    icon.alt = getTypeName(type, getLanguage());
    icons.append(icon);
  }
  return icons;
}

function teamRow(screen: TeamScreen, selected: OwnedPokemon | undefined): HTMLElement {
  const row = el("div", "adv-slots");
  row.dataset.navGrid = "";
  row.dataset.holding = String(screen.view.held !== null);
  for (let index = 0; index < ADVENTURE_TEAM_SIZE; index++) {
    const pokemon = screen.save.team[index];
    row.append(
      slot(screen, { list: "team", index }, pokemon, pokemon !== undefined && pokemon === selected),
    );
  }
  return row;
}

/** Une place : un clic choisit son Pokémon, ou y pose celui qui est saisi. */
function slot(
  { save, view, button, select, drop, move }: TeamScreen,
  place: PokemonPlace,
  pokemon: OwnedPokemon | undefined,
  isSelected: boolean,
): HTMLElement {
  const held = placeOf(save, view.held);
  const card = button(
    "",
    () => {
      if (held === null) {
        if (pokemon !== undefined) {
          select(pokemon.uid);
        }
      } else if (held.list === place.list && held.index === place.index) {
        drop();
      } else {
        move(held, place);
      }
    },
    place.list === "team" ? "adv-team-slot" : "adv-box-slot",
  );
  card.className = "tb-slot-card adv-slot";
  card.dataset.place = `${place.list}:${place.index}`;
  if (pokemon === undefined) {
    card.dataset.state = "empty";
    card.disabled = held === null;
    const label = el("span", "tb-slot-card-label");
    label.textContent = story("team.free");
    card.append(label);
    return card;
  }
  card.dataset.uid = pokemon.uid;
  card.dataset.state = isSelected ? "active" : "filled";
  card.dataset.held = String(view.held === pokemon.uid);
  card.dataset.fainted = String(pokemon.currentHp <= 0);
  const portrait = el("div", "tb-slot-card-portrait");
  portrait.style.backgroundImage = `url(${getPortraitUrl(pokemon.species)})`;
  const text = el("div", "adv-slot-text");
  const name = el("span", "tb-slot-card-name");
  name.textContent = `${pokemonName(pokemon)}${pokemon.isFavorite === true ? " ★" : ""}`;
  text.append(name, levelText(pokemon));
  card.ariaLabel = `${name.textContent}, ${story("panel.level", { level: pokemon.level })}`;
  card.append(portrait, text, hpGauge(pokemon));
  return card;
}

/** Pourquoi le dernier déplacement n'a rien changé. */
function refusal({ isRefused }: TeamView): HTMLElement[] {
  if (!isRefused) {
    return [];
  }
  const line = el("small", "adv-refusal", "adv-team-refusal");
  line.role = "alert";
  line.textContent = story("team.needsStanding");
  return [line];
}

function actions(screen: TeamScreen, pokemon: OwnedPokemon): HTMLElement {
  const { save, view, button } = screen;
  const { uid } = pokemon;
  const place = placeOf(save, uid);
  const row = el("div", "adv-sheet-actions");
  const action = (label: string, run: () => void, testid: string, variant?: string) => {
    const control = button(label, run, testid);
    control.className = "tb-btn";
    if (variant !== undefined) {
      control.dataset.variant = variant;
    }
    row.append(control);
    return control;
  };
  if (view.releasing === uid) {
    const question = note(story("box.releaseAsk", { name: pokemonName(pokemon) }));
    question.className = "adv-release-ask";
    row.append(question);
    action(story("box.keep"), () => screen.askRelease(null), "adv-release-cancel");
    action(story("box.release"), () => screen.release(uid), "adv-release-confirm", "danger");
    return row;
  }
  action(story("moves.moves"), () => screen.openMoves(uid), "adv-team-moves");
  if (view.held === uid) {
    action(story("team.cancelMove"), screen.drop, "adv-team-hold", "ghost");
  } else {
    action(story("team.move"), () => screen.hold(uid), "adv-team-hold", "ghost");
  }
  if (place !== null) {
    const isInTeam = place.list === "team";
    const target: PokemonPlace = isInTeam
      ? { list: "box", index: save.box.length }
      : { list: "team", index: save.team.length };
    const send = action(
      story(isInTeam ? "panel.toBox" : "panel.toTeam"),
      () => screen.move(place, target),
      "adv-team-send",
      "ghost",
    );
    send.disabled = placesAfterMove(save, place, target) === null;
    if (!isInTeam) {
      const release = action(
        story("box.release"),
        () => screen.askRelease(uid),
        "adv-release",
        "ghost",
      );
      release.disabled = pokemon.isFavorite === true;
    }
  }
  return row;
}

/** Qui il est : nom, types, PV, talent, nature, Méga-Gemme, attaques. */
function identity(screen: TeamScreen, pokemon: OwnedPokemon): HTMLElement {
  const { save, button, swapStone, toggleFavorite } = screen;
  const column = el("div", "adv-sheet-column");
  const head = el("div", "tb-edit-pokemon-header");
  const portrait = el("div", "tb-edit-portrait");
  portrait.style.backgroundImage = `url(${getPortraitUrl(pokemon.species)})`;
  const info = el("div", "tb-edit-info adv-grow");
  const nameRow = el("div", "tb-edit-name-row");
  const name = el("h2", "tb-edit-name");
  name.textContent = pokemonName(pokemon);
  const isFavorite = pokemon.isFavorite === true;
  const star = button(isFavorite ? "★" : "☆", () => toggleFavorite(pokemon.uid), "adv-favorite");
  star.className = "adv-favorite";
  star.ariaLabel = story("team.favorite");
  star.title = story("team.favorite");
  star.ariaPressed = String(isFavorite);
  nameRow.append(name, ...genderMark(pokemon), levelText(pokemon), star);
  info.append(nameRow, typeChips(pokemon.species), hpMeter(pokemon), experienceGauge(pokemon));
  const next = experienceToNext(pokemon);
  if (next !== null) {
    info.append(note(next));
  }
  head.append(portrait, info);
  column.append(head, ...disobedienceNote(pokemon));

  column.append(abilitySection(screen, pokemon), natureSection(screen, pokemon));

  const stone = carriedMegaStones(save).get(pokemon.uid);
  if (stone !== undefined) {
    const other = otherMegaStone(save, pokemon);
    const swaps =
      other === undefined
        ? []
        : [
            button(
              story("panel.takeStone", { item: itemName(other) }),
              () => swapStone(pokemon.uid),
              "adv-team-stone",
            ),
          ];
    column.append(section(story("panel.megaStones"), stoneRow(stone, swaps)));
  }

  const moves = el("div", "adv-known-moves");
  for (const moveId of pokemon.moveIds) {
    const move = el("div", "adv-known-move");
    move.append(...moveSummary(pokemon, { moveId }));
    moves.append(move);
  }
  column.append(section(story("moves.moves"), moves));
  return column;
}

/** Ce qu'on en fait, et ses stats. */
function figures(screen: TeamScreen, pokemon: OwnedPokemon): HTMLElement {
  const column = el("div", "adv-sheet-column");
  column.append(actions(screen, pokemon), stats(screen, pokemon));
  return column;
}

/** Les réglages essayés sur ce Pokémon, pas encore payés. */
function draftOf({ view: { draft } }: TeamScreen, { uid }: OwnedPokemon): SettingsChange {
  return draft?.uid === uid ? draft.change : {};
}

/** Pas `disabled` : le contrôle garde le focus, à la manette comme au clavier. */
function setUsable(control: HTMLButtonElement, isUsable: boolean): void {
  control.ariaDisabled = String(!isUsable);
}

/** Le prix de tout ce qui a changé, à valider d'un coup ; rien tant que rien ne change. */
function pendingBar(screen: TeamScreen, pokemon: OwnedPokemon): HTMLElement[] {
  const { save, button, drop, confirmEdit } = screen;
  const price = settingsPrice(pokemon, draftOf(screen, pokemon));
  if (price === null) {
    return [];
  }
  const canPay = price <= save.money;
  const bar = el("div", "adv-sheet-actions adv-pending", "adv-pending");
  const cancel = button(story("settings.cancel"), drop, "adv-settings-cancel");
  cancel.className = "tb-btn";
  cancel.dataset.variant = "ghost";
  const confirm = button(
    canPay
      ? story("settings.confirm", { price })
      : story("settings.missing", { price, missing: price - save.money }),
    () => {
      if (canPay) {
        confirmEdit();
      }
    },
    "adv-settings-confirm",
  );
  confirm.className = "tb-btn";
  setUsable(confirm, canPay);
  bar.append(cancel, confirm);
  return [bar];
}

/** Le talent, à changer sur place une fois le réglage ouvert. */
function abilitySection(screen: TeamScreen, pokemon: OwnedPokemon): HTMLElement {
  const { save, button, edit } = screen;
  const current = currentAbilityOf(pokemon);
  const wanted = draftOf(screen, pokemon).abilitySlot;
  const choices = abilityChoicesOf(pokemon);
  const chosen = choices.find(({ slot }) => slot === wanted)?.abilityId ?? current;
  const info = getAbilityInfo(chosen ?? "");
  const description = note(info?.shortDescription ?? "");
  if (choices.length < 2 || !isOpen(save, "ability")) {
    const name = el("div");
    name.textContent = info?.name ?? "";
    const lock = choices.length < 2 ? [] : lockNote(save, "ability");
    return section(story("settings.ability"), name, description, ...lock);
  }
  const row = el("div", "adv-ability-choices");
  for (const { slot, abilityId, price, feature } of choices) {
    const canChoose = isOpen(save, feature) || abilityId === current;
    const choice = button(
      getAbilityInfo(abilityId)?.name ?? abilityId,
      () => {
        if (canChoose) {
          edit(pokemon.uid, { abilitySlot: slot });
        }
      },
      "adv-ability-choice",
    );
    choice.dataset.ability = abilityId;
    choice.ariaPressed = String(abilityId === chosen);
    if (slot === "hidden") {
      choice.append(note(story("settings.hidden")));
    }
    if (abilityId !== current) {
      choice.append(
        ...(canChoose ? [note(story("settings.price", { price }))] : lockNote(save, feature)),
      );
    }
    setUsable(choice, canChoose);
    row.append(choice);
  }
  return section(story("settings.ability"), row, description);
}

/** La nature, à choisir dans la même liste qu'au constructeur d'équipe une fois le réglage ouvert. */
function natureSection(screen: TeamScreen, pokemon: OwnedPokemon): HTMLElement {
  const { save, button, edit } = screen;
  const nature = draftOf(screen, pokemon).nature ?? pokemon.nature;
  if (!isOpen(save, "nature")) {
    const label = el("span", "adv-nature");
    appendNatureLabel(label, nature, NATURE_I18N[nature]);
    return section(story("settings.nature"), label, ...lockNote(save, "nature"));
  }
  const choice = button(
    "",
    () =>
      openNaturePickerModal({
        natures: NATURE_ORDER,
        nameKeys: NATURE_I18N,
        current: nature,
        onSelect: (picked) => {
          if (picked !== null) {
            edit(pokemon.uid, { nature: picked });
          }
        },
      }),
    "adv-nature-choice",
  );
  choice.className = "adv-nature";
  appendNatureLabel(choice, nature, NATURE_I18N[nature]);
  choice.append(note(story("settings.price", { price: SETTING_PRICES.nature })));
  return section(story("settings.nature"), choice);
}

/** Une pression ajoute quatre points : huit remplissent une stat. */
const POINTS_PER_PRESS = 4;

/** Ses stats, et leurs points à répartir une fois le réglage ouvert. */
function stats(screen: TeamScreen, pokemon: OwnedPokemon): HTMLElement {
  const { save, button, edit } = screen;
  const list = el("div");
  const owned = pokemon.statSpread ?? {};
  const { statSpread: spread = owned, nature = pokemon.nature } = draftOf(screen, pokemon);
  const canSpread = isOpen(save, "statPoints");
  const baseStats = loadData().pokemon.find(({ id }) => id === pokemon.species)?.baseStats;
  if (baseStats !== undefined) {
    const before = computeCombatStats(baseStats, pokemon.level, pokemon.nature, owned);
    const values = computeCombatStats(baseStats, pokemon.level, nature, spread);
    const used = spentPoints(spread);
    for (const { key, labelKey } of STAT_ROWS) {
      const row = el("div", "tb-stat-row");
      row.dataset.stat = key;
      const label = el("span", "tb-stat-label");
      label.textContent = t(labelKey);
      const bar = gauge("tb-stat-bar", values[key] / fullBar(pokemon.level), "tb-stat-bar-fill");
      const value = el("span", "tb-stat-value");
      value.textContent = String(values[key]);
      value.dataset.change = String(Math.sign(values[key] - before[key]));
      row.append(label, bar, value);
      if (canSpread) {
        const points = spread[key] ?? 0;
        const step = (sign: "−" | "+", amount: number, isUsable: boolean, testid: string) => {
          const control = button(
            sign,
            () => {
              if (isUsable) {
                edit(pokemon.uid, { statSpread: withPoints(spread, key, amount) });
              }
            },
            testid,
          );
          control.ariaLabel = `${t(labelKey)} ${sign}`;
          setUsable(control, isUsable);
          return control;
        };
        const count = el("span", "adv-stat-points");
        count.textContent = String(points);
        row.append(
          step("−", -POINTS_PER_PRESS, points > 0, "adv-stat-less"),
          count,
          step(
            "+",
            POINTS_PER_PRESS,
            points < SP_PER_STAT_MAX && used < SP_TOTAL_MAX,
            "adv-stat-more",
          ),
        );
      }
      list.append(row);
    }
    if (canSpread) {
      list.append(
        note(
          story("settings.points", {
            used,
            total: SP_TOTAL_MAX,
            price: SETTING_PRICES.statPoint,
          }),
        ),
      );
    }
  }
  return section(story("team.stats"), list, ...lockNote(save, "statPoints"));
}

/** La stat qui remplit la barre : elle suit le niveau, sinon les barres d'un jeune Pokémon seraient vides. */
function fullBar(level: number): number {
  return 4 * level + 20;
}

function section(title: string, ...content: HTMLElement[]): HTMLElement {
  const block = el("div", "tb-edit-section");
  const heading = el("h3", "tb-edit-section-title");
  heading.textContent = title;
  block.append(heading, ...content);
  return block;
}

function note(text: string): HTMLElement {
  const node = el("small");
  node.textContent = text;
  return node;
}
