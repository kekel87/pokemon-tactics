import { PokemonGender } from "@pokemon-tactic/core";
import {
  evolutionFamily,
  getPokemonName,
  getSpeciesId,
  ITEM_EVOLUTIONS,
  type ItemEvolution,
  LEVEL_EVOLUTIONS,
  type LevelEvolution,
  PokedexGoal,
  pokedexFacts,
  type WildEncounterSlot,
} from "@pokemon-tactic/data";
import { GENDER_SYMBOL } from "@pokemon-tactic/ui-dom";
import { playMenuCry } from "../../audio/audio-player";
import { getLanguage } from "../../i18n";
import { getPortraitUrl } from "../../team/portrait-sheet";
import { el } from "../../ui/dom/screens/elements";
import type { AdventureSave } from "../campaign/adventure-save";
import {
  catchRecord,
  matchesFilter,
  nationalPokedex,
  type PokedexEntry,
  PokedexFilter,
  PokedexStatus,
  pokedexProgress,
} from "../campaign/pokedex";
import { missingFor } from "./pokedex-goals";
import { pokedexText } from "./pokedex-texts";
import { type PanelButton, typeChips } from "./pokemon-parts";
import { ALL_REGIONS, regionOf } from "./regions";
import { itemName, type StoryKey, story } from "./story-text";

/** Ce que le joueur regarde : `generation` absente, toutes ; `species`, la fiche ouverte. */
export interface PokedexView {
  generation: number | null;
  filter: PokedexFilter;
  species: string | null;
}

interface PokedexScreen {
  readonly save: AdventureSave;
  readonly view: PokedexView;
  readonly button: PanelButton;
  readonly changeView: (change: Partial<PokedexView>) => void;
  /** Le nom du lieu d'un nœud de la carte. */
  readonly placeName: (nodeId: string) => string;
}

export interface PokedexNodes {
  readonly nodes: readonly HTMLElement[];
  /** La case dont la fiche est ouverte. */
  readonly chosen: HTMLElement | undefined;
  readonly openGeneration: HTMLElement | undefined;
  /** Les cases, dans l'ordre des numéros : les flèches en suivent les rangées. */
  readonly grid: HTMLElement;
  readonly sheet: HTMLElement;
  /** La case dont la fiche est ouverte à cet instant. */
  readonly opened: () => HTMLElement | undefined;
  /** Réécrit la fiche ouverte : les descriptions arrivent après l'ouverture. */
  readonly refreshSheet: () => void;
}

const FILTER_LABELS: Readonly<Record<PokedexFilter, StoryKey>> = {
  [PokedexFilter.All]: "pokedex.all",
  [PokedexFilter.Missing]: "pokedex.missing",
  [PokedexFilter.Caught]: "pokedex.caughtOnly",
};

/** Le Pokédex : la progression par génération, les cases, et la fiche de celle qui a le focus. */
export function pokedexScreen(screen: PokedexScreen): PokedexNodes {
  const { save, view, button, changeView } = screen;
  const all = nationalPokedex(save);
  const inGeneration = (generation: number | null): readonly PokedexEntry[] =>
    generation === null ? all : all.filter((entry) => entry.generation === generation);

  const generations = el("div", "adv-dex-generations", "adventure-pokedex-generations");
  let openGeneration: HTMLElement | undefined;
  for (const generation of [null, ...ALL_REGIONS.map((_, index) => index + 1)]) {
    const isOpen = generation === view.generation;
    const choice = generationButton(generation, inGeneration(generation), isOpen, screen);
    generations.append(choice);
    if (isOpen) {
      openGeneration = choice;
    }
  }

  const listed = inGeneration(view.generation);
  const filters = el("div", "adv-dex-filters");
  for (const filter of Object.values(PokedexFilter)) {
    const choice = button(
      story(FILTER_LABELS[filter]),
      () => changeView({ filter }),
      "adv-dex-filter",
    );
    choice.dataset.filter = filter;
    choice.ariaPressed = String(filter === view.filter);
    filters.append(choice);
  }
  filters.append(line("small", story("panel.pokedex", { ...pokedexProgress(listed) })));
  const goal = goalText(screen);
  if (goal !== null) {
    const next = line("small", goal);
    next.dataset.testid = "adventure-pokedex-goal";
    filters.append(next);
  }

  const entries = listed.filter((entry) => matchesFilter(entry, view.filter));
  const chosenEntry =
    entries.find(({ species }) => species === view.species) ??
    entries.find(({ status }) => status !== PokedexStatus.Unknown) ??
    entries[0];
  const sheet = el("div", "adv-dex-sheet", "adventure-pokedex-sheet");
  const grid = el("ul", "adv-pokedex", "adventure-pokedex");
  let open = chosenEntry;
  const refreshSheet = (): void =>
    sheet.replaceChildren(...(open === undefined ? [] : entrySheet(open, all, screen)));
  const tiles = entries.map((entry) => {
    const tile = pokedexTile(entry);
    tile.addEventListener("focus", () => {
      open = entry;
      view.species = entry.species;
      grid.querySelector("[data-open]")?.removeAttribute("data-open");
      tile.dataset.open = "";
      refreshSheet();
    });
    return tile;
  });
  const chosen = tiles[chosenEntry === undefined ? 0 : entries.indexOf(chosenEntry)];
  if (chosen !== undefined) {
    chosen.dataset.open = "";
  }
  grid.append(...tiles);
  if (entries.length === 0) {
    grid.append(line("small", story("panel.empty")));
  }
  refreshSheet();
  const opened = (): HTMLElement | undefined =>
    tiles[open === undefined ? 0 : entries.indexOf(open)];
  const body = el("div", "adv-dex");
  body.append(grid, sheet);
  return {
    nodes: [generations, filters, body],
    openGeneration,
    grid,
    sheet,
    chosen,
    opened,
    refreshSheet,
  };
}

/** Ce que la suite de cette génération apporte : un starter à la moitié, un fabuleux au bout. */
function goalText({ save, view: { generation }, placeName }: PokedexScreen): string | null {
  const region = generation === null ? undefined : ALL_REGIONS[generation - 1];
  if (generation === null || region === undefined) {
    return null;
  }
  const beforeHalf = missingFor(save, PokedexGoal.Half, generation);
  if (beforeHalf > 0) {
    return story("pokedex.beforeGift", {
      count: beforeHalf,
      person: story(region.story.professor.by.name),
    });
  }
  const mythicals = region.story.legends.filter(
    ({ species, needs }) =>
      needs?.pokedex === PokedexGoal.Complete && !save.caught.includes(species),
  );
  if (mythicals.length === 0) {
    return null;
  }
  const beforeEnd = missingFor(save, PokedexGoal.Complete, generation);
  if (beforeEnd > 0) {
    return story("pokedex.beforeMythical", { count: beforeEnd });
  }
  return region === regionOf(save)
    ? story("pokedex.mythical", {
        places: mythicals.map(({ nodeId }) => placeName(nodeId)).join(", "),
      })
    : null;
}

function generationButton(
  generation: number | null,
  entries: readonly PokedexEntry[],
  isChosen: boolean,
  { button, changeView }: PokedexScreen,
): HTMLElement {
  const { caught, total } = pokedexProgress(entries);
  const region = generation === null ? undefined : ALL_REGIONS[generation - 1];
  const choice = button("", () => changeView({ generation, species: null }), "adv-dex-generation");
  choice.dataset.generation = String(generation ?? "all");
  choice.ariaPressed = String(isChosen);
  const gauge = el("span", "adv-dex-gauge");
  const fill = el("span");
  fill.style.inlineSize = `${total === 0 ? 0 : (caught / total) * 100}%`;
  gauge.append(fill);
  choice.append(
    line("span", story(region?.name ?? "pokedex.everywhere")),
    line("small", `${caught}/${total}`),
    gauge,
  );
  return choice;
}

/**
 * Une case du Pokédex. Focalisable sans être un bouton : les flèches et la manette parcourent la
 * liste et la font défiler.
 */
function pokedexTile({ dexNumber, species, status }: PokedexEntry): HTMLElement {
  const tile = el("li", "adv-pokedex-tile", "adv-pokedex-entry");
  tile.tabIndex = 0;
  tile.dataset.status = status;
  const isKnown = status !== PokedexStatus.Unknown;
  const name = isKnown ? getPokemonName(species, getLanguage()) : "???";
  tile.ariaLabel = `${paddedNumber(dexNumber)} ${name}, ${statusText(status)}`;
  const unknown = el("span", "adv-pokedex-portrait");
  unknown.textContent = "?";
  tile.append(
    isKnown ? portraitImage(species, "adv-pokedex-portrait") : unknown,
    line("small", paddedNumber(dexNumber)),
  );
  return tile;
}

function paddedNumber(dexNumber: number): string {
  return String(dexNumber).padStart(3, "0");
}

function statusText(status: PokedexStatus): string {
  switch (status) {
    case PokedexStatus.Caught:
      return story("panel.caught");
    case PokedexStatus.Seen:
      return story("pokedex.seen");
    case PokedexStatus.Unknown:
      return story("pokedex.notMet");
  }
}

function portraitImage(species: string, className: string): HTMLImageElement {
  const portrait = el("img", className);
  portrait.src = getPortraitUrl(species);
  portrait.alt = "";
  portrait.loading = "lazy";
  return portrait;
}

function entrySheet(
  { dexNumber, species, status }: PokedexEntry,
  all: readonly PokedexEntry[],
  { save, button, placeName }: PokedexScreen,
): HTMLElement[] {
  const number = `N° ${paddedNumber(dexNumber)}`;
  if (status === PokedexStatus.Unknown) {
    return [line("small", number), line("h2", "???"), line("p", story("pokedex.notMet"))];
  }
  const text = pokedexText(dexNumber);
  const facts = el("div", "adv-dex-facts");
  facts.append(
    line("small", `${number} · ${statusText(status)}`),
    line("h2", getPokemonName(species, getLanguage())),
    line("small", text?.genus ?? ""),
    typeChips(species),
  );
  const head = el("div", "adv-dex-head");
  const look = el("div", "adv-dex-look");
  const cry = button(story("pokedex.cry"), () => playMenuCry(species), "adv-dex-cry");
  cry.dataset.ownSound = "";
  look.append(portraitImage(species, "adv-dex-portrait"), cry);
  head.append(look, facts);
  return [
    head,
    ...(status === PokedexStatus.Caught
      ? [
          line("p", text?.text ?? ""),
          line("small", measurements(species)),
          line("small", catchCount(save, species)),
        ]
      : [line("small", story("pokedex.catchToRead"))]),
    ...habitatSection(save, species, placeName),
    ...familySection(species, all),
  ];
}

function measurements(species: string): string {
  const { height, weight } = pokedexFacts(species);
  const language = getLanguage();
  return `${height.toLocaleString(language)} m · ${weight.toLocaleString(language)} kg`;
}

function catchCount(save: AdventureSave, species: string): string {
  const { caught, owned } = catchRecord(save, species);
  return `${story("pokedex.catches", { count: caught })} · ${story("pokedex.owned", { count: owned })}`;
}

/** Les lieux de la région en cours, puis les autres régions où il se rencontre. */
function habitatSection(
  save: AdventureSave,
  species: string,
  placeName: (nodeId: string) => string,
): HTMLElement[] {
  const here = regionOf(save);
  const places = [...new Set(habitatsOf(here.encounters, species).map(placeName))];
  const elsewhere = ALL_REGIONS.filter(
    (region) => region !== here && habitatsOf(region.encounters, species).length > 0,
  ).map(({ name }) => story(name));
  const section: HTMLElement[] = [line("h3", story("pokedex.habitat"))];
  if (places.length > 0) {
    const list = el("ul", "adv-dex-places");
    list.append(...places.map((place) => line("li", place)));
    section.push(list);
  }
  if (elsewhere.length > 0) {
    section.push(line("small", story("pokedex.elsewhere", { regions: elsewhere.join(", ") })));
  } else if (places.length === 0) {
    section.push(line("small", story("pokedex.unknownHabitat")));
  }
  return section;
}

/** Les nœuds d'une région où ce Pokémon se rencontre à l'état sauvage. */
function habitatsOf(
  encounters: Readonly<Record<string, readonly WildEncounterSlot[]>>,
  species: string,
): string[] {
  return Object.entries(encounters)
    .filter(([, slots]) => slots.some((slot) => getSpeciesId(slot.species) === species))
    .map(([nodeId]) => nodeId);
}

/** Les stades de sa famille ; ceux que le joueur n'a jamais vus restent un « ? ». */
function familySection(species: string, all: readonly PokedexEntry[]): HTMLElement[] {
  const inGame = new Map(all.map((entry) => [entry.species, entry]));
  const stages = evolutionFamily(species)
    .map((stage) =>
      stage.flatMap((member) => {
        const entry = inGame.get(member);
        return entry === undefined ? [] : [entry];
      }),
    )
    .filter((stage) => stage.length > 0);
  if (stages.length < 2) {
    return [];
  }
  const family = el("div", "adv-dex-family");
  for (const [index, stage] of stages.entries()) {
    if (index > 0) {
      family.append(line("span", "→"));
    }
    for (const member of stage) {
      if (member.status === PokedexStatus.Unknown) {
        const unknown = el("span", "adv-pokedex-portrait");
        unknown.textContent = "?";
        family.append(unknown);
      } else {
        const portrait = portraitImage(member.species, "adv-pokedex-portrait");
        portrait.alt = getPokemonName(member.species, getLanguage());
        family.append(portrait);
      }
    }
  }
  const ways = el("ul", "adv-dex-ways");
  for (const way of [...LEVEL_EVOLUTIONS, ...ITEM_EVOLUTIONS]) {
    if (way.from === species || way.to === species) {
      ways.append(line("li", evolutionText(way, inGame)));
    }
  }
  return [line("h3", story("pokedex.family")), family, ways];
}

/** « Salamèche → Reptincel : niveau 16 » ; un stade jamais vu reste « ??? ». */
function evolutionText(
  way: LevelEvolution | ItemEvolution,
  inGame: ReadonlyMap<string, PokedexEntry>,
): string {
  const nameOf = (species: string): string =>
    inGame.get(species)?.status === PokedexStatus.Unknown
      ? "???"
      : getPokemonName(species, getLanguage());
  const conditions =
    "item" in way ? [itemName(way.item)] : [story("pokedex.atLevel", { level: way.level })];
  if (way.gender !== undefined && way.gender !== PokemonGender.Genderless) {
    conditions.push(GENDER_SYMBOL[way.gender]);
  }
  if (way.half !== undefined) {
    conditions.push(story("pokedex.oneInTwo"));
  }
  return `${nameOf(way.from)} → ${nameOf(way.to)} : ${conditions.join(", ")}`;
}

function line(tag: "small" | "p" | "h2" | "h3" | "span" | "li", text: string): HTMLElement {
  const node = el(tag);
  node.textContent = text;
  return node;
}
