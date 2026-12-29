import { HeldItemId, type MegaEvolution, type PokemonInstance } from "@pokemon-tactic/core";
import itemsReference from "../../reference/items.json" with { type: "json" };
import { getPokemonName, getUnitName } from "../i18n/index";
import { getSpeciesId, POKEMON_INDEX } from "../loaders/reference-index";
import { BATTLE_FORMS } from "./battle-forms";
import { playablePokemon } from "./playable-pokemon";

/** `holderId` may become `definitionId`. */
export interface MegaForm {
  holderId: string;
  definitionId: string;
}

interface MegaStoneSource {
  id: string;
  megaEvolutions?: readonly MegaForm[];
}

/** Every stone of the reference, by item id, whether the game knows the item or not. */
export function readMegaStones(
  items: readonly MegaStoneSource[],
): ReadonlyMap<string, readonly [MegaForm, ...MegaForm[]]> {
  const stones = new Map<string, readonly [MegaForm, ...MegaForm[]]>();
  for (const { id, megaEvolutions = [] } of items) {
    const [first, ...others] = megaEvolutions;
    if (first === undefined) {
      continue;
    }
    if (megaEvolutions.some(({ definitionId }) => !POKEMON_INDEX.has(definitionId))) {
      throw new Error(`Mega Stone "${id}" has no Mega`);
    }
    stones.set(id, [first, ...others]);
  }
  return stones;
}

/** How strong the one a stone is for: what says when the Adventure lets go of it. */
export type MegaStoneRank = "common" | "strong" | "legendary";

const STRONG_BASE_STAT_TOTAL = 600;

export function megaStoneRank(stone: HeldItemId): MegaStoneRank {
  const holder = POKEMON_INDEX.get(MEGA_STONES.get(stone)?.[0]?.holderId ?? "");
  if (holder === undefined) {
    return "common";
  }
  if (holder.flags.isLegendary || holder.flags.isMythical) {
    return "legendary";
  }
  const total = Object.values(holder.baseStats).reduce((sum, stat) => sum + stat, 0);
  return total >= STRONG_BASE_STAT_TOTAL ? "strong" : "common";
}

const PLAYABLE_IDS: ReadonlySet<string> = new Set(playablePokemon.map(({ id }) => id));

/** The roster entries that fight as `holderId`: itself, or the ones that take that form in battle. */
function rosterEntriesOf(holderId: string): readonly string[] {
  return PLAYABLE_IDS.has(holderId)
    ? [holderId]
    : Object.keys(BATTLE_FORMS).filter((id) => BATTLE_FORMS[id]?.includes(holderId) === true);
}

/** The stones that can be held in a battle: adding one to `HeldItemId` is all it takes. */
export const MEGA_STONES: ReadonlyMap<HeldItemId, readonly MegaForm[]> = (() => {
  const reference = readMegaStones(itemsReference);
  return new Map(
    Object.values(HeldItemId).flatMap((itemId) => {
      const playable = (reference.get(itemId) ?? []).filter(
        ({ holderId }) => rosterEntriesOf(holderId).length > 0,
      );
      return playable.length === 0 ? [] : [[itemId, playable] as const];
    }),
  );
})();

/** The Megas that take a move instead of a stone. */
const MOVE_MEGAS: ReadonlyMap<string, MegaForm> = new Map([
  ["dragon-ascent", { holderId: "rayquaza", definitionId: "rayquaza-mega" }],
]);

const MEGA_FORMS: readonly MegaForm[] = [...MEGA_STONES.values(), ...MOVE_MEGAS.values()].flat();

/** Every Mega of the game, with the roster entry its other data comes from. */
export const MEGA_DEFINITIONS: readonly { baseId: string; formId: string }[] = MEGA_FORMS.flatMap(
  ({ holderId, definitionId }) =>
    rosterEntriesOf(holderId).map((baseId) => ({ baseId, formId: definitionId })),
);

/** The Mega a roster entry may become with what it holds, or else with the moves it knows. */
export function megaEvolutionWith(
  rosterId: string,
  heldItemId: HeldItemId | undefined,
  moveIds: readonly string[] = [],
): MegaEvolution | undefined {
  const takes = ({ holderId }: MegaForm) => rosterEntriesOf(holderId).includes(rosterId);
  const stone = heldItemId === undefined ? undefined : MEGA_STONES.get(heldItemId)?.find(takes);
  if (heldItemId !== undefined && stone !== undefined) {
    const { holderId, definitionId } = stone;
    return {
      definitionId,
      heldItemId,
      ...(holderId === rosterId ? {} : { fromDefinitionId: holderId }),
    };
  }
  const byMove = moveIds
    .map((moveId) => MOVE_MEGAS.get(moveId))
    .find((mega) => mega !== undefined && takes(mega));
  return byMove && { definitionId: byMove.definitionId };
}

const MEGA_HOLDER_IDS: ReadonlyMap<string, string> = new Map(
  MEGA_FORMS.map(({ holderId, definitionId }) => [definitionId, holderId]),
);

/** Who becomes that Mega: `floette-mega` → `floette-eternal`. Null for whatever is no Mega. */
export function getMegaHolderId(definitionId: string): string | null {
  return MEGA_HOLDER_IDS.get(definitionId) ?? null;
}

/** True for a definition Mega Evolution gives: what the interface marks with the Mega sign. */
export function isMegaForm(definitionId: string): boolean {
  return MEGA_HOLDER_IDS.has(definitionId);
}

const MEGA_PREFIX: Readonly<Record<string, string>> = { fr: "Méga-", es: "Mega-", en: "Mega " };

/** `Méga-Dracaufeu X`, or null for whatever is no Mega. */
export function getMegaName(definitionId: string, language: string): string | null {
  return isMegaForm(definitionId) ? nameOfMega(definitionId, language) : null;
}

/** The name a mon goes by as it stands: its Mega's, otherwise its unit's (`getUnitName`). */
export function getCurrentUnitName(unit: PokemonInstance, language: string): string {
  return getMegaName(unit.definitionId, language) ?? getUnitName(unit, language);
}

export function nameOfMega(definitionId: string, language: string): string {
  const variant = /-mega-(?<letter>[a-z])$/.exec(definitionId)?.groups?.letter;
  const species = getPokemonName(getSpeciesId(definitionId), language);
  return `${MEGA_PREFIX[language] ?? MEGA_PREFIX.en}${species}${variant ? ` ${variant.toUpperCase()}` : ""}`;
}

/** The stones of `held` a mon of that entry keeps, whoever holds them: they can't be handed to it either. */
export function lockedMegaStones(rosterId: string, held: readonly HeldItemId[]): HeldItemId[] {
  return [...new Set(held)].filter((itemId) => megaEvolutionWith(rosterId, itemId) !== undefined);
}
