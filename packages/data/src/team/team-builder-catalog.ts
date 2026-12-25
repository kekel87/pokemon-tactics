import {
  ctTempoOfCost,
  type HeldItemId,
  type LocalizedText,
  moveOwnCost,
} from "@pokemon-tactic/core";
import abilitiesReference from "../../reference/abilities.json" with { type: "json" };
import itemsReference from "../../reference/items.json" with { type: "json" };
import movesReference from "../../reference/moves.json" with { type: "json" };
import { abilityHandlers } from "../abilities/ability-definitions";
import { completeLocalizedText, type ReferenceLocalizedText } from "../i18n/localized-text";
import { itemHandlers } from "../items/item-definitions";
import { loadData } from "../load-data";
import { POKEMON_INDEX } from "../loaders/reference-index";
import { isAbilityImplemented, isItemImplemented } from "./implementation-flags";
import { getLegalAbilities } from "./learnset-resolver";

export interface CatalogPokemonAbilities {
  id: string;
  primary?: string;
  all: readonly string[];
}

export interface CatalogMove {
  id: string;
  type: string;
  category: string;
  power: number | null;
  accuracy: number | null;
  pp: number | null;
  /** Charge Time "tempo" rating 1..5 (heavier cost → the user acts again later). */
  costTempo: number;
  names: LocalizedText;
  shortDescription: LocalizedText;
}

export interface CatalogAbility {
  id: string;
  implemented: boolean;
  names: LocalizedText;
  shortDescription: LocalizedText;
}

export interface CatalogItem {
  id: HeldItemId;
  implemented: boolean;
  category: string;
  names: LocalizedText;
  shortDescription: LocalizedText;
}

interface ReferenceMoveRaw {
  id: string;
  type: string;
  category: string;
  power?: number | null;
  accuracy?: number | null;
  pp?: number | null;
  names: LocalizedText;
  shortDescription?: ReferenceLocalizedText;
}

interface ReferenceAbilityRaw {
  id: string;
  names: LocalizedText;
  shortDescription?: ReferenceLocalizedText;
}

interface ReferenceItemRaw {
  id: string;
  category?: string;
  names: LocalizedText;
  shortDescription?: ReferenceLocalizedText;
}

const EMPTY_DESCRIPTION: ReferenceLocalizedText = { en: null, fr: null, es: null };

let cachedAbilities: CatalogAbility[] | null = null;
let cachedItems: CatalogItem[] | null = null;
let cachedMoves: CatalogMove[] | null = null;

export function getCatalogAbilities(): readonly CatalogAbility[] {
  if (cachedAbilities !== null) {
    return cachedAbilities;
  }
  const result: CatalogAbility[] = [];
  for (const raw of abilitiesReference as unknown as ReferenceAbilityRaw[]) {
    result.push({
      id: raw.id,
      implemented: isAbilityImplemented(raw.id, abilityHandlers),
      names: raw.names,
      shortDescription: completeLocalizedText(raw.shortDescription ?? EMPTY_DESCRIPTION),
    });
  }
  cachedAbilities = result;
  return result;
}

export function getCatalogItems(): readonly CatalogItem[] {
  if (cachedItems !== null) {
    return cachedItems;
  }
  const result: CatalogItem[] = [];
  for (const raw of itemsReference as unknown as ReferenceItemRaw[]) {
    const id = raw.id as HeldItemId;
    result.push({
      id,
      implemented: isItemImplemented(id, itemHandlers),
      category: raw.category ?? "other",
      names: raw.names,
      shortDescription: completeLocalizedText(raw.shortDescription ?? EMPTY_DESCRIPTION),
    });
  }
  cachedItems = result;
  return result;
}

export function getCatalogMoves(): readonly CatalogMove[] {
  if (cachedMoves !== null) {
    return cachedMoves;
  }
  // What a move costs is read where the battle reads it, overrides included.
  const played = new Map(loadData().moves.map((move) => [move.id, move]));
  const result: CatalogMove[] = [];
  for (const raw of movesReference as unknown as ReferenceMoveRaw[]) {
    const move = played.get(raw.id);
    if (move === undefined) {
      continue;
    }
    result.push({
      id: raw.id,
      type: raw.type,
      category: raw.category,
      power: raw.power ?? null,
      accuracy: raw.accuracy ?? null,
      pp: raw.pp ?? null,
      costTempo: ctTempoOfCost(moveOwnCost(move)),
      names: raw.names,
      shortDescription: completeLocalizedText(raw.shortDescription ?? EMPTY_DESCRIPTION),
    });
  }
  cachedMoves = result;
  return result;
}

/** The abilities the team builder offers: a `special` one only appears once it is coded. */
export function getPokemonAbilities(pokemonId: string): CatalogPokemonAbilities {
  const abilities = POKEMON_INDEX.get(pokemonId)?.abilities;
  return {
    id: pokemonId,
    ...(abilities?.ability1 ? { primary: abilities.ability1 } : {}),
    all: getLegalAbilities(pokemonId).filter(
      (abilityId) =>
        abilityId !== abilities?.special || isAbilityImplemented(abilityId, abilityHandlers),
    ),
  };
}

export function resetTeamBuilderCatalogForTests(): void {
  cachedAbilities = null;
  cachedItems = null;
  cachedMoves = null;
}
