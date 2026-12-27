import type { HeldItemId } from "@pokemon-tactic/core";
import { MEGA_STONES } from "../playable/mega-stones";
import type { AdventureRegionId } from "./adventure-region";
import { ITEM_EVOLUTIONS, LEVEL_EVOLUTIONS } from "./kanto-evolutions";
import { MEGA_RING, type RegionStory, type StoryCondition, type StoryVisit } from "./region-story";
import type { WildEncounterSlot } from "./wild-encounter";

/**
 * Les Méga-Gemmes hors de Kalos (plan 345) : chacune attend là où vit le Pokémon qu'elle fait méga-évoluer, une fois le Méga-Anneau en poche. Une gemme déjà au Sac n'attend plus
 * nulle part.
 */

type StoneText = "megaStone.pickUp" | "megaStone.shines" | "megaStone.got";

interface Habitat {
  readonly nodeId: string;
  readonly needs?: StoryCondition;
}

/** Les gemmes de chaque espèce : Dracaufeu et Mewtwo en ont deux, au même endroit. */
const STONES_BY_HOLDER: ReadonlyMap<string, readonly [HeldItemId, ...HeldItemId[]]> = (() => {
  const byHolder = new Map<string, [HeldItemId, ...HeldItemId[]]>();
  for (const [stone, [form]] of MEGA_STONES) {
    if (form === undefined) {
      continue;
    }
    const known = byHolder.get(form.holderId);
    if (known === undefined) {
      byHolder.set(form.holderId, [stone]);
    } else {
      known.push(stone);
    }
  }
  return byHolder;
})();

/** Cette espèce, puis celles dont elle évolue. */
function lineOf(species: string): string[] {
  const from = [...LEVEL_EVOLUTIONS, ...ITEM_EVOLUTIONS].find(({ to }) => to === species)?.from;
  return from === undefined ? [species] : [species, ...lineOf(from)];
}

/** Ce qu'on lit en prenant ces gemmes ; celle qui vient déjà d'une autre région ne s'annonce pas. */
export const gotStones = (stones: readonly string[]) =>
  stones.map(
    (item) => ({ text: "megaStone.got", item, obtained: true, ifOwned: { item } }) as const,
  );

/** La trame de la région, avec les gemmes des Pokémon qui y vivent. */
export function withHabitatStones<Text extends string>(
  region: AdventureRegionId,
  story: RegionStory<Text>,
  encounters: Readonly<Record<string, readonly WildEncounterSlot[]>>,
): RegionStory<Text | StoneText> {
  const taken = new Map<string, number>();

  /** Le lieu le moins chargé en gemmes, puis celui où l'espèce la plus évoluée est la plus fréquente. */
  const wildHabitat = (line: readonly string[]): Habitat | undefined => {
    const [best] = Object.entries(encounters)
      .flatMap(([nodeId, slots]) =>
        slots
          .filter(({ species }) => line.includes(species))
          .map(({ species, weight }) => ({ nodeId, stage: line.indexOf(species), weight })),
      )
      .sort(
        (one, other) =>
          (taken.get(one.nodeId) ?? 0) - (taken.get(other.nodeId) ?? 0) ||
          one.stage - other.stage ||
          other.weight - one.weight,
      );
    return best;
  };

  /** Un Pokémon unique, reçu ou de départ n'a pas de coin à lui : sa gemme attend qu'on l'ait eu. */
  const uniqueHabitat = (line: readonly string[]): Habitat | undefined => {
    const nodeId =
      story.legends.find(({ species }) => line.includes(species))?.nodeId ??
      story.gifts.find(({ choices }) => choices.some((species) => line.includes(species)))
        ?.nodeId ??
      (story.starters.some((species) => line.includes(species)) ? story.home : undefined);
    return nodeId === undefined ? undefined : { nodeId, needs: { caught: line } };
  };

  const visits = [...STONES_BY_HOLDER].flatMap(([holder, stones]): StoryVisit<StoneText>[] => {
    const line = lineOf(holder);
    const habitat = wildHabitat(line) ?? uniqueHabitat(line);
    if (habitat === undefined) {
      return [];
    }
    const { nodeId, needs } = habitat;
    taken.set(nodeId, (taken.get(nodeId) ?? 0) + 1);
    return [
      {
        id: `${region}-${stones[0]}`,
        nodeId,
        label: "megaStone.pickUp",
        needs: { ...needs, keyItem: MEGA_RING },
        before: [{ text: "megaStone.shines" }],
        gives: { keyItems: stones },
        after: gotStones(stones),
      },
    ];
  });
  return { ...story, visits: [...story.visits, ...visits] };
}
