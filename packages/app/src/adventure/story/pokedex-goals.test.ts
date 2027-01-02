import { evolutionFamily, KANTO_REGION, PokedexGoal, SINNOH_REGION } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import {
  type AdventureSave,
  createOwnedPokemon,
  newAdventureSave,
} from "../campaign/adventure-save";
import { nationalPokedex } from "../campaign/pokedex";
import { isWildFlute } from "../campaign/wild-lures";
import { missingFor } from "./pokedex-goals";
import { receiveGain } from "./story-gain";
import { Flag, giftFlag, giftsAt, legendsAt, visitsAt } from "./storyline";

const SPECIES = nationalPokedex(newAdventureSave("Red")).filter(({ generation }) => generation < 5);
const CHOICES = [
  ...KANTO_REGION.story.starters,
  ...KANTO_REGION.story.gifts.flatMap(({ choices }) => choices),
].flatMap((species) => evolutionFamily(species).flat());

/** Une partie qui a capturé `count` espèces de sa génération, sans celles qu'on n'obtient qu'au choix. */
function withCaught(count: number, region: AdventureSave["region"] = "kanto"): AdventureSave {
  const save = newAdventureSave("Red", region);
  save.caught = SPECIES.filter(({ species, generation }) =>
    region === "kanto" ? generation === 1 && !CHOICES.includes(species) : generation === 4,
  )
    .slice(0, count)
    .map(({ species }) => species);
  return save;
}

function own(save: AdventureSave, species: string): void {
  save.caught.push(species);
  save.box.push(createOwnedPokemon(save, species, 5));
}

const offers = (save: AdventureSave, nodeId: string) =>
  giftsAt(save, nodeId).map(({ choices }) => choices);

describe("the rewards of the Pokédex", () => {
  it("offers another starter at the half, and the last one after the League", () => {
    const save = withCaught(73);
    own(save, "charmander");
    expect(offers(save, "pallet-town")).toEqual([]);

    save.caught.push("eevee");
    expect(offers(save, "pallet-town")).toEqual([["bulbasaur", "squirtle"]]);

    own(save, "squirtle");
    expect(offers(save, "pallet-town")).toEqual([]);

    save.flags.push(Flag.HallOfFame);
    expect(offers(save, "pallet-town")).toEqual([["bulbasaur"]]);

    own(save, "bulbasaur");
    expect(offers(save, "pallet-town")).toEqual([]);
  });

  it("offers one flute per region at the half, the white one first", () => {
    const flutesAt = (save: AdventureSave, nodeId: string) =>
      visitsAt(save, nodeId)
        .flatMap(({ gives }) => gives.keyItems ?? [])
        .filter(isWildFlute);
    expect(flutesAt(withCaught(73), "pallet-town")).toEqual([]);

    const save = withCaught(80);
    const [visit] = visitsAt(save, "pallet-town").filter(({ id }) => id.includes("flute"));
    expect(flutesAt(save, "pallet-town")).toEqual(["white-flute"]);
    receiveGain(save, visit?.gives ?? {});
    expect(flutesAt(save, "pallet-town")).toEqual([]);

    const elsewhere = withCaught(Number.POSITIVE_INFINITY, "sinnoh");
    elsewhere.keyItems.push("white-flute");
    expect(flutesAt(elsewhere, SINNOH_REGION.story.professor.nodeId)).toEqual(["black-flute"]);
  });

  it("gives the fossil left behind at the half, once the first one is taken", () => {
    const save = withCaught(80);
    const fossil = KANTO_REGION.story.gifts.find(({ id }) => id === "fossil");
    expect(offers(save, "cinnabar-island")).toContainEqual(["omanyte", "kabuto"]);

    if (fossil !== undefined) {
      save.flags.push(giftFlag(fossil));
    }
    own(save, "kabuto");
    expect(offers(save, "cinnabar-island")).toContainEqual(["omanyte"]);

    own(save, "omanyte");
    expect(offers(save, "cinnabar-island")).toEqual([["aerodactyl"]]);
  });

  it("gives a released starter again while its evolutions are missing", () => {
    const save = withCaught(80);
    save.flags.push(Flag.HallOfFame);
    for (const species of KANTO_REGION.story.starters) {
      own(save, species);
    }
    expect(offers(save, "pallet-town")).toEqual([]);

    save.box = save.box.filter(({ species }) => species !== "bulbasaur");
    expect(offers(save, "pallet-town")).toEqual([["bulbasaur"]]);

    save.caught.push("ivysaur", "venusaur");
    expect(offers(save, "pallet-town")).toEqual([]);
  });

  it("brings the mythical Pokémon out when the rest of the generation is caught", () => {
    const bonus = SINNOH_REGION.story.legends.filter(
      ({ needs }) => needs?.pokedex === PokedexGoal.Complete,
    );
    const mythicals = bonus.map(({ species }) => species);
    const save = withCaught(Number.POSITIVE_INFINITY, "sinnoh");
    save.caught = save.caught.filter((species) => !mythicals.includes(species));
    const last = save.caught.pop() ?? "";
    expect(missingFor(save, PokedexGoal.Complete, 4)).toBe(1);
    const sighted = () =>
      bonus.filter((legend) => legendsAt(save, legend.nodeId).includes(legend)).length;
    expect(sighted()).toBe(0);

    save.caught.push(last);
    expect(sighted()).toBe(5);
  });
});
