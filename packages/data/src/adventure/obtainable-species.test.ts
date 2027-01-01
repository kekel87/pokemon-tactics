import { describe, expect, it } from "vitest";
import { loadData } from "../load-data";
import { getSpeciesId, POKEMON_INDEX } from "../loaders/reference-index";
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

const EVOLUTIONS = [...LEVEL_EVOLUTIONS, ...ITEM_EVOLUTIONS];

function withEvolutions(species: Iterable<string>): Set<string> {
  const found = new Set(species);
  for (let before = -1; before !== found.size; ) {
    before = found.size;
    for (const { to } of EVOLUTIONS.filter(({ from }) => found.has(from))) {
      found.add(to);
    }
  }
  return found;
}

const wild = () =>
  REGIONS.flatMap(({ encounters }) =>
    Object.values(encounters).flatMap((table) => table.map(({ species }) => species)),
  );

const single = () =>
  REGIONS.flatMap(({ story }) => [
    ...story.legends.map(({ species }) => species),
    ...story.gifts.flatMap(({ choices }) => choices),
    ...story.starters,
  ]);

describe("the Pokédex of the Adventure", () => {
  it("can be completed", () => {
    const species = new Set([...withEvolutions([...wild(), ...single()])].map(getSpeciesId));
    const missing = loadData()
      .pokemon.filter(({ id, dexNumber }) => dexNumber !== undefined && getSpeciesId(id) === id)
      .map(({ id }) => id)
      .filter((id) => !species.has(id));

    expect(missing).toEqual([]);
  });

  it("leaves nobody without the evolution of its kind", () => {
    const playable = loadData().pokemon.map(({ id }) => id);
    const evolving = new Set(EVOLUTIONS.map(({ from }) => from));
    const stuck = [...withEvolutions([...wild(), ...single()])].filter(
      (id) =>
        !evolving.has(id) && playable.some((other) => POKEMON_INDEX.get(other)?.evolvesFrom === id),
    );

    expect(stuck).toEqual([]);
  });

  it("gives the regional forms too", () => {
    const found = withEvolutions([...wild(), ...single()]);
    const missing = loadData()
      .pokemon.map(({ id }) => id)
      .filter((id) => /-(alola|galar|hisui|paldea)\b/.test(id) && !found.has(id));

    expect(missing).toEqual([]);
  });

  it("never asks a Pokémon met only once to evolve two ways", () => {
    const renewable = new Set([...withEvolutions(wild())].map(getSpeciesId));
    const met = new Set(single().map(getSpeciesId));
    const torn = [...withEvolutions(single())]
      .filter((species) => !renewable.has(getSpeciesId(species)))
      .map((species) =>
        [
          ...new Set(
            EVOLUTIONS.filter(({ from }) => from === species).map(({ to }) => getSpeciesId(to)),
          ),
        ].filter((to) => !(met.has(to) || renewable.has(to))),
      )
      .filter((ways) => ways.length > 1);

    expect(torn).toEqual([]);
  });
});
