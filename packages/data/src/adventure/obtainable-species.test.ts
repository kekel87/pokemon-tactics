import { describe, expect, it } from "vitest";
import { loadData } from "../load-data";
import { getSpeciesId } from "../loaders/reference-index";
import {
  ALOLA_REGION,
  GALAR_REGION,
  HOENN_REGION,
  JOHTO_REGION,
  KALOS_REGION,
  KANTO_REGION,
  PALDEA_REGION,
  SINNOH_REGION,
  UNOVA_REGION,
} from "./adventure-region";
import { ITEM_EVOLUTIONS, LEVEL_EVOLUTIONS } from "./kanto-evolutions";

const REGIONS = [
  KANTO_REGION,
  JOHTO_REGION,
  HOENN_REGION,
  SINNOH_REGION,
  UNOVA_REGION,
  KALOS_REGION,
  ALOLA_REGION,
  GALAR_REGION,
  PALDEA_REGION,
];

/** Ils récompenseront une génération complète (decision-1383). */
const MYTHICAL_REWARDS = [
  "arceus",
  "celebi",
  "darkrai",
  "deoxys",
  "diancie",
  "genesect",
  "hoopa",
  "jirachi",
  "keldeo",
  "magearna",
  "manaphy",
  "marshadow",
  "melmetal",
  "meloetta",
  "meltan",
  "pecharunt",
  "phione",
  "shaymin",
  "volcanion",
  "zeraora",
];

describe("the Pokédex of the Adventure", () => {
  it("can be completed, but for the mythical rewards", () => {
    const found = new Set(
      REGIONS.flatMap(({ encounters, story }) => [
        ...Object.values(encounters).flatMap((table) => table.map(({ species }) => species)),
        ...story.legends.map(({ species }) => species),
        ...story.gifts.flatMap(({ choices }) => choices),
        ...story.starters,
      ]),
    );
    const evolutions = [...LEVEL_EVOLUTIONS, ...ITEM_EVOLUTIONS];
    for (let before = -1; before !== found.size; ) {
      before = found.size;
      for (const { from, to } of evolutions.filter((way) => found.has(way.from))) {
        found.add(from).add(to);
      }
    }
    const species = new Set([...found].map(getSpeciesId));
    const missing = loadData()
      .pokemon.filter(({ id, dexNumber }) => dexNumber !== undefined && getSpeciesId(id) === id)
      .map(({ id }) => id)
      .filter((id) => !species.has(id));

    expect(missing.sort()).toEqual(MYTHICAL_REWARDS);
  });
});
