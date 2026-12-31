import { computeCombatStats } from "@pokemon-tactic/core";
import { loadData } from "@pokemon-tactic/data";
import { t } from "../../i18n";
import { getPortraitUrl } from "../../team/portrait-sheet";
import { getAbilityInfo } from "../../team/team-builder-data";
import { el } from "../../ui/dom/screens/elements";
import { STAT_ROWS } from "../../ui/team/EditRightPanel";
import { appendNatureLabel } from "../../ui/team/NaturePickerModal";
import { NATURE_I18N } from "../../ui/team/natures";
import {
  ADVENTURE_TEAM_SIZE,
  type AdventureSave,
  type OwnedPokemon,
} from "../campaign/adventure-save";
import { BOX_SIZE, BoxSort, sortedBox } from "../campaign/box-order";
import { carriedMegaStones, otherMegaStone } from "../campaign/mega-stones";
import { type PokemonPlace, placeOf, placesAfterMove } from "../campaign/pokemon-places";
import { currentAbilityOf } from "../campaign/team-settings";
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
  sort: BoxSort;
  /** La boîte ouverte ; `null`, celle du Pokémon choisi. */
  page: number | null;
}

interface TeamScreen {
  readonly save: AdventureSave;
  readonly view: TeamView;
  readonly button: PanelButton;
  readonly changeBox: (change: Partial<Pick<TeamView, "sort" | "page">>) => void;
  readonly select: (uid: string) => void;
  readonly hold: (uid: string) => void;
  readonly drop: () => void;
  readonly move: (from: PokemonPlace, to: PokemonPlace) => void;
  readonly swapStone: (uid: string) => void;
  readonly openMoves: (uid: string) => void;
  readonly openSettings: (uid: string) => void;
}

/** L'Équipe : ses six places, puis la fiche du Pokémon choisi. */
export function teamScreen(screen: TeamScreen): HTMLElement[] {
  const { save, view } = screen;
  const pokemon = save.team.find(({ uid }) => uid === view.selected) ?? save.team[0];
  const body = el("div", "adv-sheet");
  if (pokemon !== undefined) {
    body.append(identity(screen, pokemon), figures(screen, pokemon));
  }
  return [teamRow(screen, pokemon), hint(view), body];
}

/** Le PC : l'équipe à gauche, une boîte de trente au milieu, la fiche du Pokémon choisi à droite. */
export function boxScreen(screen: TeamScreen): HTMLElement[] {
  const { save, view } = screen;
  const stored = sortedBox(save.box, view.sort);
  const pokemon =
    [...save.box, ...save.team].find(({ uid }) => uid === view.selected) ??
    stored[0]?.pokemon ??
    save.team[0];
  // Une place libre au moins, pour y poser un Pokémon.
  const pageCount = Math.floor(stored.length / BOX_SIZE) + 1;
  const pageOfSelected = Math.floor(
    Math.max(
      0,
      stored.findIndex((entry) => entry.pokemon === pokemon),
    ) / BOX_SIZE,
  );
  view.page = Math.min(view.page ?? pageOfSelected, pageCount - 1);

  const grid = el("div", "adv-box", "adventure-box");
  grid.dataset.navGrid = "";
  for (let rank = view.page * BOX_SIZE; rank < (view.page + 1) * BOX_SIZE; rank++) {
    const entry = stored[rank];
    const place: PokemonPlace = { list: "box", index: entry?.index ?? rank };
    grid.append(slot(screen, place, entry?.pokemon, entry?.pokemon === pokemon));
  }
  const middle = el("div", "adv-box-middle");
  middle.append(pageRow(screen, view.page, pageCount), sortRow(screen), grid);

  const team = teamRow(screen, pokemon);
  team.className = "adv-box-team";
  const body = el("div", "adv-box-body");
  body.append(team, middle);
  if (pokemon !== undefined) {
    const sheet = el("div", "adv-box-sheet");
    sheet.append(identity(screen, pokemon), stats(pokemon));
    const side = el("div", "adv-box-side");
    side.append(sheet, actions(screen, pokemon));
    body.append(side);
  }
  return [hint(view), body];
}

/** ◀ Boîte 1 / 3 ▶, en boucle. */
function pageRow({ button, changeBox }: TeamScreen, page: number, count: number): HTMLElement {
  const row = el("div", "adv-box-pages");
  const turn = (label: string, name: string, step: number) => {
    const control = button(
      label,
      () => changeBox({ page: (page + step + count) % count }),
      "adv-box-page",
    );
    control.ariaLabel = name;
    control.disabled = count === 1;
    return control;
  };
  const title = el("strong");
  title.textContent = story("box.page", { page: page + 1, count });
  row.append(turn("◀", story("box.previous"), -1), title, turn("▶", story("box.next"), 1));
  return row;
}

const SORT_LABELS: Readonly<Record<BoxSort, StoryKey>> = {
  [BoxSort.Own]: "box.own",
  [BoxSort.Number]: "box.number",
  [BoxSort.Level]: "box.level",
  [BoxSort.Type]: "box.type",
};

function sortRow({ save, view, button, changeBox }: TeamScreen): HTMLElement {
  const row = el("div", "adv-box-sorts");
  row.append(note(story("box.sort")));
  for (const sort of Object.values(BoxSort)) {
    const choice = button(
      story(SORT_LABELS[sort]),
      () => changeBox({ sort, page: 0 }),
      "adv-box-sort",
    );
    choice.dataset.sort = sort;
    choice.ariaPressed = String(sort === view.sort);
    row.append(choice);
  }
  const count = note(story("box.count", { count: save.box.length }));
  count.className = "adv-box-count";
  row.append(count);
  return row;
}

function teamRow(screen: TeamScreen, selected: OwnedPokemon | undefined): HTMLElement {
  const row = el("div", "adv-slots");
  row.dataset.navGrid = "";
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
  name.textContent = pokemonName(pokemon);
  text.append(name, levelText(pokemon));
  card.ariaLabel = `${name.textContent}, ${story("panel.level", { level: pokemon.level })}`;
  card.append(portrait, text, hpGauge(pokemon));
  return card;
}

/** Ce qu'on peut faire de ce qu'on tient ; la ligne garde sa place quand elle est vide. */
function hint({ held, isRefused }: TeamView): HTMLElement {
  const line = el("small", "adv-hint", "adv-team-hint");
  line.ariaLive = "polite";
  line.textContent = isRefused
    ? story("team.needsStanding")
    : story(held === null ? "team.dragHint" : "team.placeHint");
  line.dataset.kind = isRefused ? "refused" : held === null ? "help" : "held";
  return line;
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
  action(story("moves.moves"), () => screen.openMoves(uid), "adv-team-moves");
  action(story("settings.settings"), () => screen.openSettings(uid), "adv-team-settings");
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
  }
  return row;
}

/** Qui il est : nom, types, PV, talent, nature, Méga-Gemme, attaques. */
function identity({ save, button, swapStone }: TeamScreen, pokemon: OwnedPokemon): HTMLElement {
  const column = el("div", "adv-sheet-column");
  const head = el("div", "tb-edit-pokemon-header");
  const portrait = el("div", "tb-edit-portrait");
  portrait.style.backgroundImage = `url(${getPortraitUrl(pokemon.species)})`;
  const info = el("div", "tb-edit-info adv-grow");
  const nameRow = el("div", "tb-edit-name-row");
  const name = el("h2", "tb-edit-name");
  name.textContent = pokemonName(pokemon);
  nameRow.append(name, ...genderMark(pokemon), levelText(pokemon));
  info.append(nameRow, typeChips(pokemon.species), hpMeter(pokemon), experienceGauge(pokemon));
  const next = experienceToNext(pokemon);
  if (next !== null) {
    info.append(note(next));
  }
  head.append(portrait, info);
  column.append(head, ...disobedienceNote(pokemon));

  const ability = getAbilityInfo(currentAbilityOf(pokemon) ?? "");
  if (ability !== null) {
    const abilityName = el("div");
    abilityName.textContent = ability.name;
    column.append(section(story("settings.ability"), abilityName, note(ability.shortDescription)));
  }
  const nature = el("span", "adv-nature");
  appendNatureLabel(nature, pokemon.nature, NATURE_I18N[pokemon.nature]);
  column.append(section(story("settings.nature"), nature));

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
  column.append(actions(screen, pokemon), stats(pokemon));
  return column;
}

function stats(pokemon: OwnedPokemon): HTMLElement {
  const list = el("div");
  const baseStats = loadData().pokemon.find(({ id }) => id === pokemon.species)?.baseStats;
  if (baseStats !== undefined) {
    const values = computeCombatStats(baseStats, pokemon.level, pokemon.nature, pokemon.statSpread);
    for (const { key, labelKey } of STAT_ROWS) {
      const row = el("div", "tb-stat-row");
      row.dataset.stat = key;
      const label = el("span", "tb-stat-label");
      label.textContent = t(labelKey);
      const bar = gauge("tb-stat-bar", values[key] / fullBar(pokemon.level), "tb-stat-bar-fill");
      const value = el("span", "tb-stat-value");
      value.textContent = String(values[key]);
      row.append(label, bar, value);
      list.append(row);
    }
  }
  return section(story("team.stats"), list);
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
