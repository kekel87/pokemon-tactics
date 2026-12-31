import { evolutionFamily, KANTO_REGION, PokedexGoal, SINNOH_REGION } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { type AdventureSave, newAdventureSave } from "../campaign/adventure-save";
import { nationalPokedex } from "../campaign/pokedex";
import { missingFor } from "./pokedex-goals";
import { Flag, giftFlag, giftsAt, legendsAt } from "./storyline";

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

const offers = (save: AdventureSave, nodeId: string) =>
  giftsAt(save, nodeId).map(({ choices }) => choices);

describe("the rewards of the Pokédex", () => {
  it("offers another starter at the half, and the last one after the League", () => {
    const save = withCaught(73);
    save.caught.push("charmander");
    expect(offers(save, "pallet-town")).toEqual([]);

    save.caught.push("eevee");
    expect(offers(save, "pallet-town")).toEqual([["bulbasaur", "squirtle"]]);

    save.caught.push("squirtle");
    expect(offers(save, "pallet-town")).toEqual([]);

    save.flags.push(Flag.HallOfFame);
    expect(offers(save, "pallet-town")).toEqual([["bulbasaur"]]);

    save.caught.push("bulbasaur");
    expect(offers(save, "pallet-town")).toEqual([]);
  });

  it("gives the fossil left behind at the half, once the first one is taken", () => {
    const save = withCaught(80);
    const fossil = KANTO_REGION.story.gifts.find(({ id }) => id === "fossil");
    expect(offers(save, "cinnabar-island")).toContainEqual(["omanyte", "kabuto"]);

    if (fossil !== undefined) {
      save.flags.push(giftFlag(fossil));
    }
    save.caught.push("kabuto");
    expect(offers(save, "cinnabar-island")).toContainEqual(["omanyte"]);

    save.caught.push("omanyte");
    expect(offers(save, "cinnabar-island")).toEqual([["aerodactyl"]]);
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
