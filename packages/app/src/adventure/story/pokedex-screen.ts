import { getPokemonName, getSpeciesId } from "@pokemon-tactic/data";
import { getLanguage } from "../../i18n";
import { getPortraitUrl } from "../../team/portrait-sheet";
import { el } from "../../ui/dom/screens/elements";
import type { AdventureSave } from "../campaign/adventure-save";
import { type PokedexEntry, PokedexStatus, regionPokedex } from "../campaign/pokedex";
import { typeChips } from "./pokemon-parts";
import { regionOf } from "./regions";
import { story } from "./story-text";

interface PokedexScreen {
  readonly nodes: readonly HTMLElement[];
  /** La case dont la fiche est ouverte à l'arrivée : le premier Pokémon connu. */
  readonly first: HTMLElement | undefined;
  /** Les cases, dans l'ordre des numéros : les flèches en suivent les rangées. */
  readonly grid: HTMLElement;
}

/** Le Pokédex de la région : les cases, et la fiche de celle qui a le focus. */
export function pokedexScreen(
  save: AdventureSave,
  /** Le nom du lieu d'un nœud de la carte. */
  placeName: (nodeId: string) => string,
): PokedexScreen {
  const entries = regionPokedex(save);
  const caught = entries.filter(({ status }) => status === PokedexStatus.Caught);
  const known = entries.filter(({ status }) => status !== PokedexStatus.Unknown);
  const count = el("small");
  count.textContent = story("panel.pokedex", {
    seen: known.length,
    caught: caught.length,
    total: entries.length,
  });
  const sheet = el("div", "adv-dex-sheet", "adventure-pokedex-sheet");
  const describe = (entry: PokedexEntry): void =>
    sheet.replaceChildren(...entrySheet(save, entry, placeName));
  const grid = el("ul", "adv-pokedex", "adventure-pokedex");
  const tiles = entries.map((entry) => {
    const tile = pokedexTile(entry);
    tile.addEventListener("focus", () => describe(entry));
    return tile;
  });
  grid.append(...tiles);
  const first = known[0] ?? entries[0];
  if (first !== undefined) {
    describe(first);
  }
  const body = el("div", "adv-dex");
  body.append(grid, sheet);
  return {
    nodes: [count, body],
    grid,
    first: tiles[first === undefined ? 0 : entries.indexOf(first)],
  };
}

/**
 * Une case du Pokédex. Focalisable sans être un bouton : les flèches et la manette parcourent la
 * liste et la font défiler.
 */
function pokedexTile({ dexNumber, species, status }: PokedexEntry): HTMLElement {
  const tile = el("li", "adv-pokedex-tile", "adv-pokedex-entry");
  tile.tabIndex = 0;
  tile.dataset.status = status;
  const number = el("small");
  number.textContent = String(dexNumber).padStart(3, "0");
  const known = status !== PokedexStatus.Unknown;
  const name = el("strong");
  name.textContent = known ? getPokemonName(species, getLanguage()) : "???";
  tile.append(number, known ? portraitImage(species) : el("span", "adv-pokedex-portrait"), name);
  if (status === PokedexStatus.Caught) {
    const mark = el("span", "adv-pokedex-mark");
    mark.textContent = `✓ ${story("panel.caught")}`;
    tile.append(mark);
  }
  return tile;
}

function portraitImage(species: string): HTMLImageElement {
  const portrait = el("img", "adv-pokedex-portrait");
  portrait.src = getPortraitUrl(species);
  portrait.alt = "";
  return portrait;
}

function entrySheet(
  save: AdventureSave,
  { dexNumber, species, status }: PokedexEntry,
  placeName: (nodeId: string) => string,
): HTMLElement[] {
  const isKnown = status !== PokedexStatus.Unknown;
  const number = el("small");
  number.textContent = String(dexNumber).padStart(3, "0");
  const name = el("h2");
  name.textContent = isKnown ? getPokemonName(species, getLanguage()) : "???";
  if (!isKnown) {
    return [number, name];
  }
  const portrait = portraitImage(species);
  portrait.className = "adv-dex-portrait";
  const title = el("h3");
  title.textContent = story("pokedex.habitat");
  const places = [...new Set(habitatsOf(save, species).map(placeName))];
  const habitat = el("ul", "adv-dex-places");
  for (const place of places.length === 0 ? [story("pokedex.unknownHabitat")] : places) {
    const line = el("li");
    line.textContent = place;
    habitat.append(line);
  }
  return [portrait, number, name, typeChips(species), title, habitat];
}

/** Les nœuds de la région où ce Pokémon se rencontre à l'état sauvage. */
function habitatsOf(save: AdventureSave, species: string): string[] {
  return Object.entries(regionOf(save).encounters)
    .filter(([, slots]) => slots.some((slot) => getSpeciesId(slot.species) === species))
    .map(([nodeId]) => nodeId);
}
