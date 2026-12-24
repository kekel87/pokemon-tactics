import { HeldItemId, type MegaEvolution } from "@pokemon-tactic/core";
import itemsReference from "../../reference/items.json" with { type: "json" };
import { getPokemonName } from "../i18n/index";
import { POKEMON_INDEX } from "../loaders/reference-index";

interface MegaStoneSource {
  id: string;
  category: string;
  shortDescription: { en: string | null };
}

/** What a Mega Stone does: `speciesId` holding it may become `definitionId`. */
export interface MegaStone {
  speciesId: string;
  definitionId: string;
}

/** The reference only says it in words: "Allows Charizard to Mega Evolve into Mega Charizard X." */
const STONE_TEXT =
  /Allows (?<species>.+) to Mega Evolve into Mega \k<species>(?: (?<variant>[A-Z]))?\./;

/** Every stone of the reference, by item id, whether the game knows the item or not. */
export function readMegaStones(items: readonly MegaStoneSource[]): ReadonlyMap<string, MegaStone> {
  const speciesByName = new Map(
    [...POKEMON_INDEX.values()]
      .filter((pokemon) => pokemon.id === pokemon.speciesId)
      .map((pokemon) => [pokemon.names.en, pokemon.id]),
  );
  const stones = new Map<string, MegaStone>();
  for (const item of items) {
    const words = STONE_TEXT.exec(item.shortDescription.en ?? "")?.groups;
    // The reference also files two ordinary items under this category: their text says so.
    if (item.category !== "mega-stone" || words === undefined) {
      continue;
    }
    const speciesId = speciesByName.get(words.species ?? "");
    const variant = words.variant === undefined ? "" : `-${words.variant.toLowerCase()}`;
    const definitionId = `${speciesId}-mega${variant}`;
    if (speciesId === undefined || !POKEMON_INDEX.has(definitionId)) {
      throw new Error(`Mega Stone "${item.id}" has no Mega`);
    }
    stones.set(item.id, { speciesId, definitionId });
  }
  return stones;
}

const REFERENCE_STONES = readMegaStones(itemsReference);

/** The stones that can be held in a battle: adding one to `HeldItemId` is all it takes. */
export const MEGA_STONES: ReadonlyMap<HeldItemId, MegaStone> = new Map(
  Object.values(HeldItemId).flatMap((itemId) => {
    const stone = REFERENCE_STONES.get(itemId);
    return stone === undefined ? [] : [[itemId, stone] as const];
  }),
);

/** The Mega a mon may become with what it holds, if that is the stone of its species. */
export function megaEvolutionWith(
  definitionId: string,
  heldItemId: HeldItemId | undefined,
): MegaEvolution | undefined {
  const stone = heldItemId === undefined ? undefined : MEGA_STONES.get(heldItemId);
  return heldItemId === undefined || stone?.speciesId !== definitionId
    ? undefined
    : { definitionId: stone.definitionId, heldItemId };
}

const MEGA_PREFIX: Readonly<Record<string, string>> = { fr: "Méga-", es: "Mega-", en: "Mega " };

/** `Méga-Dracaufeu X`, or null for whatever is no Mega. */
export function getMegaName(definitionId: string, language: string): string | null {
  const stone = [...MEGA_STONES.values()].find((known) => known.definitionId === definitionId);
  if (stone === undefined) {
    return null;
  }
  return nameOfMega(stone, language);
}

export function nameOfMega({ speciesId, definitionId }: MegaStone, language: string): string {
  const variant = /-mega-(?<letter>[a-z])$/.exec(definitionId)?.groups?.letter;
  const species = getPokemonName(speciesId, language);
  return `${MEGA_PREFIX[language] ?? MEGA_PREFIX.en}${species}${variant ? ` ${variant.toUpperCase()}` : ""}`;
}

const MEGA_DEFINITION_IDS: ReadonlySet<string> = new Set(
  [...MEGA_STONES.values()].map(({ definitionId }) => definitionId),
);

/** True for a definition a stone gives: what the interface marks with the Mega sign. */
export function isMegaForm(definitionId: string): boolean {
  return MEGA_DEFINITION_IDS.has(definitionId);
}

/** The stones of `held` a mon of that species keeps, whoever holds them: they can't be handed to it either. */
export function lockedMegaStones(definitionId: string, held: readonly HeldItemId[]): HeldItemId[] {
  return [...new Set(held)].filter((itemId) => MEGA_STONES.get(itemId)?.speciesId === definitionId);
}
