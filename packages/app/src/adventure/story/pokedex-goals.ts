import {
  evolutionFamily,
  type Gift,
  getSpeciesId,
  PokedexGoal,
  type StoryVisit,
} from "@pokemon-tactic/data";
import type { AdventureSave } from "../campaign/adventure-save";
import { hasFlag } from "../campaign/adventure-store";
import { nationalPokedex, PokedexStatus } from "../campaign/pokedex";
import { WILD_FLUTES } from "../campaign/wild-lures";
import { ALL_REGIONS, regionOf } from "./regions";
import type { StoryKey } from "./story-text";

/** Le niveau de chaque starter, le premier comme ceux offerts plus tard. */
export const STARTER_LEVEL = 5;

/** La génération des espèces d'une région : la première à Kanto, la deuxième à Johto… */
export function generationOf(save: AdventureSave): number {
  return ALL_REGIONS.indexOf(regionOf(save)) + 1;
}

let bonus: ReadonlySet<string> | null = null;

/** Les fabuleux que fait venir un Pokédex complet, avec leurs évolutions : ils ne comptent pas pour le compléter. */
function bonusSpecies(): ReadonlySet<string> {
  bonus ??= new Set(
    ALL_REGIONS.flatMap(({ story }) => story.legends)
      .filter(({ needs }) => needs?.pokedex === PokedexGoal.Complete)
      .flatMap(({ species }) => evolutionFamily(species).flat()),
  );
  return bonus;
}

/** Combien d'espèces il reste à capturer dans cette génération avant ce but. */
export function missingFor(save: AdventureSave, goal: PokedexGoal, generation: number): number {
  const entries = nationalPokedex(save).filter(
    (entry) => entry.generation === generation && !bonusSpecies().has(entry.species),
  );
  const caught = entries.filter(({ status }) => status === PokedexStatus.Caught).length;
  const wanted = goal === PokedexGoal.Half ? Math.ceil(entries.length / 2) : entries.length;
  return Math.max(0, wanted - caught);
}

export function reachesPokedexGoal(save: AdventureSave, goal: PokedexGoal): boolean {
  return missingFor(save, goal, generationOf(save)) === 0;
}

/**
 * Ce Pokémon unique manque-t-il encore ? Jamais capturé, ou relâché avant d'avoir donné toutes ses évolutions :
 * sans second exemplaire, le Pokédex ne pourrait plus se compléter.
 */
export function isStillNeeded(save: AdventureSave, species: string): boolean {
  // Une forme de Galar se retient sous son propre nom, le Pokédex la range sous son espèce.
  const caught = new Set(save.caught.flatMap((id) => [id, getSpeciesId(id)]));
  if (!caught.has(species)) {
    return true;
  }
  const stages = evolutionFamily(species);
  const evolutions = stages.slice(stages.findIndex((stage) => stage.includes(species)) + 1).flat();
  const isOwned = [...save.team, ...save.box].some((pokemon) =>
    [species, ...evolutions].includes(getSpeciesId(pokemon.species)),
  );
  return !isOwned && evolutions.some((evolution) => !caught.has(evolution));
}

/**
 * Ce qu'on n'avait pas choisi (decision-1387) : à la moitié du Pokédex, le professeur donne un autre starter, et les
 * autres dons rendent ce qui manque encore ; le dernier starter attend la Ligue.
 */
export function secondChances(
  save: AdventureSave,
  isTaken: (gift: Gift<StoryKey>) => boolean,
): Gift<StoryKey>[] {
  const { story } = regionOf(save);
  const missing = (choices: readonly string[]) =>
    choices.filter((species) => isStillNeeded(save, species));
  const starters = missing(story.starters);
  const isLastStarter = starters.length === 1;
  const gifts: Gift<StoryKey>[] = [
    ...(isLastStarter && !hasFlag(save, story.championFlag)
      ? []
      : [
          {
            id: "pokedex-starter",
            nodeId: story.professor.nodeId,
            label: "pokedexGift.action",
            by: story.professor.by,
            text: "pokedexGift.starter",
            choices: starters,
            level: STARTER_LEVEL,
          } as const,
        ]),
    ...story.gifts
      .filter(isTaken)
      .map(
        (gift) => ({ ...gift, text: "pokedexGift.again", choices: missing(gift.choices) }) as const,
      ),
  ].filter(({ choices }) => choices.length > 0);
  return gifts.length > 0 && reachesPokedexGoal(save, PokedexGoal.Half) ? gifts : [];
}

/** À la moitié de chaque Pokédex régional, le professeur offre la Flûte suivante : la Blanche, puis la Noire. */
export function fluteVisits(save: AdventureSave): StoryVisit<StoryKey>[] {
  const flag = `pokedex-flute-${save.region}`;
  const flute = WILD_FLUTES.find((item) => !save.keyItems.includes(item));
  if (flute === undefined || hasFlag(save, flag)) {
    return [];
  }
  const { by, nodeId } = regionOf(save).story.professor;
  return [
    {
      id: flag,
      nodeId,
      label: "pokedexGift.flute",
      needs: { pokedex: PokedexGoal.Half },
      before: [{ by, text: `pokedexGift.${flute}` }],
      gives: { keyItems: [flute], flag },
      after: [{ text: "pokedexGift.got", item: flute, obtained: true }],
    },
  ];
}
