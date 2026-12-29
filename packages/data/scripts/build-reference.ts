#!/usr/bin/env -S npx tsx
/**
 * build-reference.ts — Generates the Pokemon reference knowledge base.
 *
 * Sources: Pokemon Showdown (primary) + PokeAPI v2 (enrichment).
 * Output:  packages/data/reference/*.json + indexes/
 *
 * Usage:   npx tsx packages/data/scripts/build-reference.ts
 *          npx tsx packages/data/scripts/build-reference.ts --fetch-only
 *          npx tsx packages/data/scripts/build-reference.ts --skip-fetch
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { playablePokemon } from "../src/playable/playable-pokemon";
import type { ChampionsOverride } from "./champions-override.types";
import {
  ABILITY_DESCRIPTION_OVERRIDES,
  type DescriptionOverride,
  ITEM_DESCRIPTION_OVERRIDES,
  MOVE_DESCRIPTION_OVERRIDES,
  SPANISH_ABILITY_DESCRIPTIONS,
} from "./description-overrides";
import { fetchChampionsData } from "./fetch-champions";
import { CACHE_DIR, cachedFetch, cachedFetchText, ensureDir } from "./fetch-utils";
import { type FormNames, resolveFormNames } from "./form-names";
import { megaStoneDescriptions } from "./mega-stone-descriptions";
import {
  FRENCH_ABILITY_NAMES,
  SPANISH_ABILITY_NAMES,
  SPANISH_ITEM_NAMES,
  SPANISH_MOVE_NAMES,
} from "./spanish-name-overrides";

// ─── Configuration ───────────────────────────────────────────────────────────

const Dirname = dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = join(Dirname, "..");
const REFERENCE_DIR = join(PACKAGE_ROOT, "reference");
const INDEXES_DIR = join(REFERENCE_DIR, "indexes");
const I18N_DIR = join(PACKAGE_ROOT, "src", "i18n");

const SHOWDOWN_BASE = "https://play.pokemonshowdown.com/data";
const POKEAPI_BASE = "https://pokeapi.co/api/v2";

const CONCURRENCY = 8;

const FETCH_ONLY = process.argv.includes("--fetch-only");
const SKIP_FETCH = process.argv.includes("--skip-fetch");

async function batchProcess<T, R>(
  items: T[],
  processor: (item: T) => Promise<R | null>,
  concurrency: number,
  label: string,
): Promise<R[]> {
  const results: R[] = [];
  let completed = 0;
  let failed = 0;
  for (let i = 0; i < items.length; i += concurrency) {
    const batch = items.slice(i, i + concurrency);
    const batchResults = await Promise.allSettled(batch.map(processor));
    for (const result of batchResults) {
      if (result.status === "fulfilled" && result.value !== null) {
        results.push(result.value);
      } else if (result.status === "rejected") {
        failed++;
      }
    }
    completed += batch.length;
    process.stdout.write(`\r  ${label}: ${completed}/${items.length} (${failed} failed)`);
  }
  console.log();
  return results;
}

function toKebabCase(name: string): string {
  return name
    .replace(/['']/g, "")
    .replace(/[^a-zA-Z0-9\u00C0-\u024F]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .toLowerCase();
}

function extractName(
  names: Array<{ language: { name: string }; name: string }>,
  language: string,
): string | null {
  return names.find((entry) => entry.language.name === language)?.name.trim() ?? null;
}

function extractFrGenus(
  genera: Array<{ language: { name: string }; genus: string }>,
): string | null {
  return genera.find((g) => g.language.name === "fr")?.genus ?? null;
}

function extractEnGenus(
  genera: Array<{ language: { name: string }; genus: string }>,
): string | null {
  return genera.find((g) => g.language.name === "en")?.genus ?? null;
}

function extractFlavorText(
  entries: Array<{
    flavor_text: string;
    language: { name: string };
    version_group?: { name: string };
    version?: { name: string };
  }>,
  lang: string,
): Record<string, string> {
  // Group by generation, take latest version per gen
  const byGen: Record<string, string> = {};
  const genVersionMap: Record<string, number> = {
    "red-blue": 1,
    yellow: 1,
    "gold-silver": 2,
    crystal: 2,
    "ruby-sapphire": 3,
    emerald: 3,
    "firered-leafgreen": 3,
    "diamond-pearl": 4,
    platinum: 4,
    "heartgold-soulsilver": 4,
    "black-white": 5,
    "black-2-white-2": 5,
    "x-y": 6,
    "omega-ruby-alpha-sapphire": 6,
    "sun-moon": 7,
    "ultra-sun-ultra-moon": 7,
    "lets-go-pikachu-lets-go-eevee": 7,
    "sword-shield": 8,
    "brilliant-diamond-and-shining-pearl": 8,
    "legends-arceus": 8,
    "scarlet-violet": 9,
    "the-teal-mask": 9,
    "the-indigo-disk": 9,
  };

  for (const entry of entries) {
    if (entry.language.name !== lang) {
      continue;
    }
    const versionName = entry.version_group?.name ?? entry.version?.name ?? "";
    const gen = genVersionMap[versionName];
    if (gen) {
      const key = `gen${gen}`;
      const text = entry.flavor_text ?? "";
      // PokeAPI's ability flavor texts also carry an ESCAPED line break — a backslash then `n` —
      // which reached the tooltips verbatim (plan 226, 188 abilities). Cleaned with the real ones.
      byGen[key] = text
        .replace(/\n|\f|\\n/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    }
  }
  return byGen;
}

function extractLatestFlavorText(
  entries: Array<{
    flavor_text: string;
    language: { name: string };
    version_group?: { name: string };
    version?: { name: string };
  }>,
  lang: string,
): string | null {
  // Get the latest (highest gen) flavor text
  const byGen = extractFlavorText(entries, lang);
  const gens = Object.keys(byGen).sort();
  return gens.length > 0 ? byGen[gens[gens.length - 1]] : null;
}

// ─── Showdown Data Fetching ──────────────────────────────────────────────────

interface ShowdownData {
  pokedex: Record<string, Record<string, unknown>>;
  moves: Record<string, Record<string, unknown>>;
  learnsets: Record<string, { learnset: Record<string, string[]> }>;
  abilityFlags: Map<string, Record<string, boolean>>;
  megaStones: Map<string, MegaEvolutionEntry[]>;
}

const SHOWDOWN_GH_RAW = "https://raw.githubusercontent.com/smogon/pokemon-showdown/master/data";

/**
 * Move descriptions from Showdown's `data/text/moves.ts`. Since mid-2026 the client `moves.json` no longer
 * carries `desc` / `shortDesc` (plan 223), so they are read here: the top-level texts (two-tab indent), then
 * those of the nested `champions: { … }` block over them. The other blocks (`gen4`, `championsregmb`)
 * describe older rules.
 */
interface MoveTexts {
  desc?: string;
  shortDesc?: string;
}

export function parseShowdownMoveTexts(tsSource: string): Map<string, MoveTexts> {
  const texts = new Map<string, MoveTexts>();
  let currentMove: string | null = null;
  let isInChampionsBlock = false;
  for (const line of tsSource.split("\n")) {
    const moveStart = line.match(/^\t"?([a-z0-9]+)"?: \{$/);
    if (moveStart) {
      currentMove = moveStart[1] ?? null;
      continue;
    }
    if (/^\t\t\S/.test(line)) {
      isInChampionsBlock = line === "\t\tchampions: {";
    }
    const text = line.match(/^\t\t(?<nesting>\t?)(?<field>desc|shortDesc): (?<value>".*"),$/);
    const isNested = text?.groups?.nesting !== "";
    if (currentMove !== null && text?.groups && isNested === isInChampionsBlock) {
      const entry = texts.get(currentMove) ?? {};
      const value = JSON.parse(text.groups.value ?? '""') as string;
      if (text.groups.field === "desc") {
        entry.desc = value;
      } else {
        entry.shortDesc = value;
      }
      texts.set(currentMove, entry);
    }
  }
  return texts;
}

/** Restores `desc` / `shortDesc` on each Showdown move from the separate text file (`text/moves.ts`). */
function withMoveTexts(
  moves: Record<string, Record<string, unknown>>,
  moveTextsTsSource: string,
): Record<string, Record<string, unknown>> {
  const texts = parseShowdownMoveTexts(moveTextsTsSource);
  for (const [id, move] of Object.entries(moves)) {
    const text = texts.get(id);
    if (text) {
      move.desc ??= text.desc ?? text.shortDesc;
      move.shortDesc ??= text.shortDesc;
    }
  }
  return moves;
}

/** The flags of each ability, written on one line (`flags: { breakable: 1 },`) or several. */
export function parseShowdownAbilityFlags(tsSource: string): Map<string, Record<string, boolean>> {
  const result = new Map<string, Record<string, boolean>>();
  let currentAbility: string | undefined;
  for (const match of tsSource.matchAll(/^\t(\w+):\s*\{|^\t\tflags:\s*\{([^}]*)\}/gm)) {
    const [, abilityKey, flagList] = match;
    if (abilityKey !== undefined) {
      currentAbility = abilityKey;
      continue;
    }
    const keys = [...(flagList ?? "").matchAll(/(\w+):/g)].map((pair) => pair[1]);
    if (currentAbility !== undefined && keys.length > 0) {
      result.set(currentAbility, Object.fromEntries(keys.map((key) => [key, true])));
    }
  }
  return result;
}

/** Who each Mega Stone turns into what, by Showdown item id (`megaStone: { "Absol": "Absol-Mega-Z" }`). */
export function parseShowdownMegaStones(tsSource: string): Map<string, MegaEvolutionEntry[]> {
  const result = new Map<string, MegaEvolutionEntry[]>();
  let currentItem: string | undefined;
  for (const match of tsSource.matchAll(/^\t(\w+):\s*\{|^\t\tmegaStone:\s*\{([^}]*)\}/gm)) {
    const [, itemKey, megas] = match;
    if (itemKey !== undefined) {
      currentItem = itemKey;
      continue;
    }
    const pairs = [...(megas ?? "").matchAll(/"([^"]+)": "([^"]+)"/g)].map(([, holder, mega]) => ({
      holderId: toKebabCase(holder ?? ""),
      definitionId: toKebabCase(mega ?? ""),
    }));
    if (currentItem !== undefined && pairs.length > 0) {
      result.set(currentItem, pairs);
    }
  }
  return result;
}

async function fetchShowdownData(): Promise<ShowdownData> {
  console.log("Fetching Showdown data (3 JSON + 3 TS)...");
  const [pokedex, moves, learnsets, abilitiesTsRaw, moveTextsTsRaw, itemsTsRaw] = await Promise.all(
    [
      cachedFetch(`${SHOWDOWN_BASE}/pokedex.json`, "showdown/pokedex.json"),
      cachedFetch(`${SHOWDOWN_BASE}/moves.json`, "showdown/moves.json"),
      cachedFetch(`${SHOWDOWN_BASE}/learnsets.json`, "showdown/learnsets.json"),
      cachedFetchText(`${SHOWDOWN_GH_RAW}/abilities.ts`, "showdown/abilities.ts"),
      cachedFetchText(`${SHOWDOWN_GH_RAW}/text/moves.ts`, "showdown/text-moves.ts"),
      cachedFetchText(`${SHOWDOWN_GH_RAW}/items.ts`, "showdown/items.ts"),
    ],
  );
  const abilityFlags = parseShowdownAbilityFlags(abilitiesTsRaw);
  console.log(`  Showdown data cached. Parsed flags for ${abilityFlags.size} abilities.`);
  return {
    pokedex: pokedex as Record<string, Record<string, unknown>>,
    moves: withMoveTexts(moves as Record<string, Record<string, unknown>>, moveTextsTsRaw),
    learnsets: learnsets as Record<string, { learnset: Record<string, string[]> }>,
    abilityFlags,
    megaStones: parseShowdownMegaStones(itemsTsRaw),
  };
}

// ─── PokeAPI Data Fetching ───────────────────────────────────────────────────

async function fetchPokeApiSpecies(dexNum: number): Promise<Record<string, unknown> | null> {
  try {
    return (await cachedFetch(
      `${POKEAPI_BASE}/pokemon-species/${dexNum}`,
      `pokeapi/species/${dexNum}.json`,
    )) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function fetchPokeApiPokemon(dexNum: number): Promise<Record<string, unknown> | null> {
  try {
    return (await cachedFetch(
      `${POKEAPI_BASE}/pokemon/${dexNum}`,
      `pokeapi/pokemon/${dexNum}.json`,
    )) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function fetchPokeApiMove(moveId: number): Promise<Record<string, unknown> | null> {
  try {
    return (await cachedFetch(
      `${POKEAPI_BASE}/move/${moveId}`,
      `pokeapi/moves/${moveId}.json`,
    )) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function fetchPokeApiAbility(abilityId: number): Promise<Record<string, unknown> | null> {
  try {
    return (await cachedFetch(
      `${POKEAPI_BASE}/ability/${abilityId}`,
      `pokeapi/abilities/${abilityId}.json`,
    )) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function fetchPokeApiItem(itemId: number): Promise<Record<string, unknown> | null> {
  try {
    return (await cachedFetch(
      `${POKEAPI_BASE}/item/${itemId}`,
      `pokeapi/items/${itemId}.json`,
    )) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function fetchPokeApiType(typeId: number): Promise<Record<string, unknown> | null> {
  try {
    return (await cachedFetch(
      `${POKEAPI_BASE}/type/${typeId}`,
      `pokeapi/types/${typeId}.json`,
    )) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function fetchAllPokeApiData(showdown: ShowdownData): Promise<{
  species: Map<number, Record<string, unknown>>;
  pokemon: Map<number, Record<string, unknown>>;
  moves: Map<number, Record<string, unknown>>;
  abilities: Map<number, Record<string, unknown>>;
  items: Map<number, Record<string, unknown>>;
  types: Map<number, Record<string, unknown>>;
}> {
  // Extract unique dex numbers from Showdown pokedex (base species only)
  const dexNumbers = new Set<number>();
  for (const entry of Object.values(showdown.pokedex)) {
    const num = entry.num as number;
    if (num > 0 && !entry.baseSpecies) {
      dexNumbers.add(num);
    }
  }
  const sortedDexNums = [...dexNumbers].sort((a, b) => a - b);
  const maxDex = sortedDexNums[sortedDexNums.length - 1];
  console.log(`Found ${sortedDexNums.length} base species (max dex: ${maxDex})`);

  // Extract unique move nums from Showdown moves
  const moveNums = new Set<number>();
  for (const move of Object.values(showdown.moves)) {
    const num = move.num as number;
    if (num > 0 && !move.isZ && !move.isMax) {
      moveNums.add(num);
    }
  }
  const sortedMoveNums = [...moveNums].sort((a, b) => a - b);
  console.log(`Found ${sortedMoveNums.length} moves to enrich`);

  // Extract unique ability IDs referenced in pokedex
  // We'll fetch by PokeAPI ID which we'll need to discover
  // For now, collect ability names and fetch the full ability list
  const abilityNames = new Set<string>();
  for (const entry of Object.values(showdown.pokedex)) {
    const abilities = entry.abilities as Record<string, string> | undefined;
    if (abilities) {
      for (const name of Object.values(abilities)) {
        abilityNames.add(name);
      }
    }
  }
  console.log(`Found ${abilityNames.size} unique abilities`);

  // Fetch species data
  console.log("Fetching PokeAPI species data...");
  const speciesResults = await batchProcess(
    sortedDexNums,
    async (num) => {
      const data = await fetchPokeApiSpecies(num);
      return data ? ([num, data] as [number, Record<string, unknown>]) : null;
    },
    CONCURRENCY,
    "Species",
  );
  const speciesMap = new Map(speciesResults.filter(Boolean) as [number, Record<string, unknown>][]);

  // Fetch pokemon data (for base_experience, cries, ev_yields)
  console.log("Fetching PokeAPI pokemon data...");
  const pokemonResults = await batchProcess(
    sortedDexNums,
    async (num) => {
      const data = await fetchPokeApiPokemon(num);
      return data ? ([num, data] as [number, Record<string, unknown>]) : null;
    },
    CONCURRENCY,
    "Pokemon",
  );
  const pokemonMap = new Map(pokemonResults.filter(Boolean) as [number, Record<string, unknown>][]);

  // Fetch move data (for FR names and descriptions)
  console.log("Fetching PokeAPI move data...");
  const moveResults = await batchProcess(
    sortedMoveNums,
    async (num) => {
      const data = await fetchPokeApiMove(num);
      return data ? ([num, data] as [number, Record<string, unknown>]) : null;
    },
    CONCURRENCY,
    "Moves",
  );
  const moveMap = new Map(moveResults.filter(Boolean) as [number, Record<string, unknown>][]);

  // Fetch ability data — need to map ability names to PokeAPI IDs
  // Fetch the full ability list first to get name→ID mapping
  console.log("Fetching PokeAPI ability list...");
  const abilityList = (await cachedFetch(
    `${POKEAPI_BASE}/ability?limit=500`,
    "pokeapi/ability-list.json",
  )) as { results: Array<{ name: string; url: string }> };

  const abilityNameToId = new Map<string, number>();
  for (const item of abilityList.results) {
    const id = Number.parseInt(item.url.split("/").filter(Boolean).pop()!, 10);
    abilityNameToId.set(item.name, id);
  }

  // Map Showdown ability names to PokeAPI IDs
  const abilityIds = new Set<number>();
  for (const name of abilityNames) {
    const kebab = toKebabCase(name);
    const id = abilityNameToId.get(kebab);
    if (id) {
      abilityIds.add(id);
    }
  }

  console.log("Fetching PokeAPI ability details...");
  const abilityResults = await batchProcess(
    [...abilityIds].sort((a, b) => a - b),
    async (id) => {
      const data = await fetchPokeApiAbility(id);
      return data ? ([id, data] as [number, Record<string, unknown>]) : null;
    },
    CONCURRENCY,
    "Abilities",
  );
  const abilityMap = new Map(abilityResults.filter(Boolean) as [number, Record<string, unknown>][]);

  // Fetch items — get the full list, filter by category, then fetch details
  console.log("Fetching PokeAPI item list...");
  const itemList = (await cachedFetch(
    `${POKEAPI_BASE}/item?limit=2500`,
    "pokeapi/item-list.json",
  )) as { results: Array<{ name: string; url: string }> };

  const allItemIds = itemList.results.map((item) => {
    return Number.parseInt(item.url.split("/").filter(Boolean).pop()!, 10);
  });
  console.log(`  Total items in PokeAPI: ${allItemIds.length}`);

  // Fetch item details (we'll filter after fetching based on category)
  console.log("Fetching PokeAPI item details...");
  const itemResults = await batchProcess(
    allItemIds,
    async (id) => {
      const data = await fetchPokeApiItem(id);
      return data ? ([id, data] as [number, Record<string, unknown>]) : null;
    },
    CONCURRENCY,
    "Items",
  );
  const itemMap = new Map(itemResults.filter(Boolean) as [number, Record<string, unknown>][]);

  // Fetch types (18 main types, IDs 1-18; skip "unknown" and "shadow")
  console.log("Fetching PokeAPI type data...");
  const typeIds = Array.from({ length: 18 }, (_, i) => i + 1);
  const typeResults = await batchProcess(
    typeIds,
    async (id) => {
      const data = await fetchPokeApiType(id);
      return data ? ([id, data] as [number, Record<string, unknown>]) : null;
    },
    CONCURRENCY,
    "Types",
  );
  const typeMap = new Map(typeResults.filter(Boolean) as [number, Record<string, unknown>][]);

  return {
    species: speciesMap,
    pokemon: pokemonMap,
    moves: moveMap,
    abilities: abilityMap,
    items: itemMap,
    types: typeMap,
  };
}

// ─── Transformers ────────────────────────────────────────────────────────────

// --- Pokemon ---

interface PokemonAbilities {
  ability1: string;
  ability2: string | null;
  hidden: string | null;
  /** Showdown's `S` slot: an ability of some individuals only (Synergie, Rassemblement). */
  special?: string;
}

interface PokemonLearnset {
  levelUp: Array<{ level: number; move: string }>;
  tm: string[];
  tutor: string[];
}

type PokemonGenderRatio = { male: number; female: number } | "genderless";

interface PokemonForm {
  id: string;
  formName: string;
  formType: "mega" | "regional" | "paradox" | "other";
  types: string[];
  baseStats: Record<string, number>;
  abilities: PokemonAbilities;
  height: number;
  weight: number;
  /** Only on a form chosen in the team builder (`form-names.ts`), like the fields below. */
  names?: FormNames;
  genderRatio?: PokemonGenderRatio;
  /** Whole learnset of the form; absent when it learns exactly what its species does. */
  learnset?: PokemonLearnset;
  evolvesFrom?: string;
  evolvesTo?: string[];
}

export interface PokemonEntry {
  dexNumber: number;
  id: string;
  generation: number;
  names: { en: string; fr: string; es: string };
  genus: { en: string | null; fr: string | null };
  types: string[];
  height: number;
  weight: number;
  color: string;
  shape: string | null;
  habitat: string | null;
  genderRatio: PokemonGenderRatio;
  catchRate: number | null;
  baseFriendship: number | null;
  baseExperience: number | null;
  growthRate: string | null;
  evYields: Record<string, number>;
  baseStats: Record<string, number>;
  abilities: PokemonAbilities;
  learnset: PokemonLearnset;
  evolvesFrom: string | null;
  evolutions: Array<{ toId: string; method: string; condition: string | null }>;
  pokedexEntries: Record<string, { en: string | null; fr: string | null }>;
  flags: {
    isLegendary: boolean;
    isMythical: boolean;
    isUltraBeast: boolean;
    isParadox: boolean;
  };
  cry: string | null;
  forms: PokemonForm[];
}

function deriveGeneration(dexNum: number): number {
  if (dexNum <= 151) {
    return 1;
  }
  if (dexNum <= 251) {
    return 2;
  }
  if (dexNum <= 386) {
    return 3;
  }
  if (dexNum <= 493) {
    return 4;
  }
  if (dexNum <= 649) {
    return 5;
  }
  if (dexNum <= 721) {
    return 6;
  }
  if (dexNum <= 809) {
    return 7;
  }
  if (dexNum <= 905) {
    return 8;
  }
  return 9;
}

function deriveFormType(
  forme: string,
  showdownEntry: Record<string, unknown>,
): PokemonForm["formType"] {
  const f = forme.toLowerCase();
  if (f.includes("mega")) {
    return "mega";
  }
  if (f.includes("alola") || f.includes("galar") || f.includes("hisui") || f.includes("paldea")) {
    return "regional";
  }
  const tags = showdownEntry.tags as string[] | undefined;
  if (tags?.includes("Paradox")) {
    return "paradox";
  }
  return "other";
}

function parseLearnset(
  learnsetData: Record<string, string[]> | undefined,
  rawMoveIdToKebab: ReadonlyMap<string, string>,
): PokemonLearnset {
  const result: PokemonLearnset = { levelUp: [], tm: [], tutor: [] };
  if (!learnsetData) {
    return result;
  }

  // Find the highest generation available among learnable sources (L/M/T).
  // Skip V (virtual console), E (egg), S (event), R (reminder) — they would
  // otherwise inflate maxGen and discard all real learnable entries for old
  // Pokemon whose only Gen 8+ presence is via Virtual Console.
  const LEARNABLE_TYPES = new Set(["L", "M", "T"]);
  let maxGen = 0;
  for (const entries of Object.values(learnsetData)) {
    for (const entry of entries) {
      if (!LEARNABLE_TYPES.has(entry[1])) {
        continue;
      }
      const gen = Number.parseInt(entry[0], 10);
      if (gen > maxGen) {
        maxGen = gen;
      }
    }
  }

  for (const [moveId, entries] of Object.entries(learnsetData)) {
    // Source learnset keys are compressed (`leechseed`, `phantomforce`) — map
    // them to our canonical kebab IDs (`leech-seed`, `phantom-force`) so the
    // reference is uniformly kebab-case.
    const kebabMove = rawMoveIdToKebab.get(moveId) ?? toKebabCase(moveId);
    for (const entry of entries) {
      const gen = Number.parseInt(entry[0], 10);
      if (gen !== maxGen) {
        continue;
      }
      const type = entry[1];
      const rest = entry.slice(2);

      if (type === "L") {
        const level = Number.parseInt(rest, 10) || 0;
        // Avoid duplicates
        if (!result.levelUp.some((e) => e.move === kebabMove && e.level === level)) {
          result.levelUp.push({ level, move: kebabMove });
        }
      } else if (type === "M") {
        if (!result.tm.includes(kebabMove)) {
          result.tm.push(kebabMove);
        }
      } else if (type === "T") {
        if (!result.tutor.includes(kebabMove)) {
          result.tutor.push(kebabMove);
        }
      }
      // Skip E (egg), S (special/event), V (virtual console), R (reminder)
    }
  }

  result.levelUp.sort((a, b) => a.level - b.level || a.move.localeCompare(b.move));
  result.tm.sort();
  result.tutor.sort();
  return result;
}

interface PokeApiLevelUpSource {
  move: { name: string };
  version_group_details: {
    level_learned_at: number;
    move_learn_method: { name: string };
    order: number | null;
    version_group: { name: string };
  }[];
}

/** One game per generation: the one Showdown's lists follow. */
const LEVEL_UP_GAMES: Readonly<Record<number, string>> = {
  7: "ultra-sun-ultra-moon",
  8: "sword-shield",
  9: "scarlet-violet",
};
const SINNOH_REMAKES = "brilliant-diamond-shining-pearl";
const SINNOH_REMAKES_GENERATION = 8;

/**
 * What a species learns by level in the most recent generation that has it, before the Champions
 * override (Champions has no levels). Never two games in one list. Showdown leaves the Sinnoh remakes
 * out, so a species it stops at generation 7 takes their list from PokeAPI. Within a level, moves keep
 * the order of the game, which decides the four a Pokémon knows; level 0 is learned on evolving.
 */
export function levelUpList(
  showdownLearnset: Record<string, string[]>,
  pokeApiMoves: readonly PokeApiLevelUpSource[],
  rawMoveIdToKebab: ReadonlyMap<string, string>,
): PokemonLearnset["levelUp"] {
  const kebabOf = (moveId: string): string => rawMoveIdToKebab.get(moveId) ?? toKebabCase(moveId);
  const inGame = (game: string | undefined) =>
    pokeApiMoves.flatMap(({ move, version_group_details }) =>
      version_group_details
        .filter((x) => x.version_group.name === game && x.move_learn_method.name === "level-up")
        .map((x) => ({
          level: x.level_learned_at,
          move: kebabOf(move.name.replace(/-/g, "")),
          order: x.order ?? 0,
        })),
    );
  const levels = Object.entries(showdownLearnset).flatMap(([moveId, sources]) =>
    sources
      .filter((source) => source[1] === "L")
      .map((source) => ({
        generation: Number(source[0]),
        level: Number(source.slice(2)),
        move: kebabOf(moveId),
      })),
  );
  const latest = Math.max(...levels.map((entry) => entry.generation));
  const remakes = latest < SINNOH_REMAKES_GENERATION ? inGame(SINNOH_REMAKES) : [];
  const game = inGame(LEVEL_UP_GAMES[latest]);
  const orderOf = (entry: { level: number; move: string }): number =>
    game.find((other) => other.level === entry.level && other.move === entry.move)?.order ?? 0;
  const list =
    remakes.length > 0
      ? remakes
      : levels
          .filter((entry) => entry.generation === latest)
          .map((entry) => ({ ...entry, order: orderOf(entry) }));
  return list
    .sort((a, b) => a.level - b.level || a.order - b.order || a.move.localeCompare(b.move))
    .map(({ level, move }) => ({ level, move }));
}

/**
 * What a form learns: its own list, or its species' list plus the moves the form change teaches
 * (Showdown source `R`: Necrozma). `undefined` when it adds nothing to its species.
 */
function parseFormLearnset(
  learnsetData: Record<string, string[]> | undefined,
  speciesLearnset: PokemonLearnset,
  rawMoveIdToKebab: ReadonlyMap<string, string>,
): PokemonLearnset | undefined {
  const own = parseLearnset(learnsetData, rawMoveIdToKebab);
  if (own.levelUp.length + own.tm.length + own.tutor.length > 0) {
    return own;
  }
  const taughtByFormChange = Object.entries(learnsetData ?? {}).flatMap(([moveId, sources]) =>
    sources.some((source) => source[1] === "R")
      ? [rawMoveIdToKebab.get(moveId) ?? toKebabCase(moveId)]
      : [],
  );
  if (taughtByFormChange.length === 0) {
    return undefined;
  }
  return { ...speciesLearnset, tutor: [...speciesLearnset.tutor, ...taughtByFormChange].sort() };
}

function parseGenderRatio(entry: Record<string, unknown>): PokemonGenderRatio {
  const ratio = entry.genderRatio as { M: number; F: number } | undefined;
  switch (entry.gender) {
    case "N":
      return "genderless";
    case "F":
      return { male: 0, female: 100 };
    case "M":
      return { male: 100, female: 0 };
    default:
      return ratio ? { male: ratio.M * 100, female: ratio.F * 100 } : { male: 50, female: 50 };
  }
}

function transformShowdownAbilities(
  abilities: Record<string, string> | undefined,
): PokemonAbilities {
  if (!abilities) {
    return { ability1: "unknown", ability2: null, hidden: null };
  }
  return {
    ability1: toKebabCase(abilities["0"] ?? "unknown"),
    ability2: abilities["1"] ? toKebabCase(abilities["1"]) : null,
    hidden: abilities.H ? toKebabCase(abilities.H) : null,
    ...(abilities.S ? { special: toKebabCase(abilities.S) } : {}),
  };
}

function buildRawMoveIdToKebabMap(
  rawMoves: Record<string, Record<string, unknown>>,
): Map<string, string> {
  const map = new Map<string, string>();
  for (const [rawId, move] of Object.entries(rawMoves)) {
    const name = move.name as string | undefined;
    if (name) {
      map.set(rawId, toKebabCase(name));
    }
  }
  return map;
}

function transformPokemon(
  showdown: ShowdownData,
  pokeapi: {
    species: Map<number, Record<string, unknown>>;
    pokemon: Map<number, Record<string, unknown>>;
  },
  rawMoveIdToKebab: ReadonlyMap<string, string>,
): PokemonEntry[] {
  console.log("Transforming Pokemon data...");
  const entries: PokemonEntry[] = [];

  // Group forms by base species
  const formsByBase = new Map<string, [string, Record<string, unknown>][]>();
  for (const [key, entry] of Object.entries(showdown.pokedex)) {
    if (entry.baseSpecies) {
      const baseKey = (entry.baseSpecies as string).toLowerCase().replace(/[^a-z0-9]/g, "");
      if (!formsByBase.has(baseKey)) {
        formsByBase.set(baseKey, []);
      }
      formsByBase.get(baseKey)?.push([key, entry]);
    }
  }

  for (const [showdownKey, sdEntry] of Object.entries(showdown.pokedex)) {
    // Skip forms (they'll be nested under base species)
    if (sdEntry.baseSpecies) {
      continue;
    }

    const dexNum = sdEntry.num as number;
    if (dexNum <= 0) {
      continue; // Skip CAP, etc.
    }

    const enName = sdEntry.name as string;
    const speciesData = pokeapi.species.get(dexNum);
    const pokemonData = pokeapi.pokemon.get(dexNum);

    const speciesNames =
      (speciesData?.names as Array<{ language: { name: string }; name: string }> | undefined) ?? [];
    const names: PokemonEntry["names"] = {
      en: enName,
      fr: extractName(speciesNames, "fr") ?? enName,
      es: extractName(speciesNames, "es") ?? enName,
    };

    // Genus
    const genera = speciesData?.genera as
      | Array<{ language: { name: string }; genus: string }>
      | undefined;

    // EV yields from PokeAPI
    const evYields: Record<string, number> = {};
    if (pokemonData) {
      const stats = pokemonData.stats as
        | Array<{ effort: number; stat: { name: string } }>
        | undefined;
      if (stats) {
        const statNameMap: Record<string, string> = {
          hp: "hp",
          attack: "atk",
          defense: "def",
          "special-attack": "spa",
          "special-defense": "spd",
          speed: "spe",
        };
        for (const s of stats) {
          if (s.effort > 0) {
            const key = statNameMap[s.stat.name];
            if (key) {
              evYields[key] = s.effort;
            }
          }
        }
      }
    }

    // Cries
    const cries = pokemonData?.cries as { latest?: string } | undefined;
    const cryUrl = cries?.latest ?? null;

    // Evolution
    const prevo = sdEntry.prevo as string | undefined;
    const evos = sdEntry.evos as string[] | undefined;
    const evolutions: PokemonEntry["evolutions"] = [];
    if (evos) {
      for (const evo of evos) {
        const evoKey = evo.toLowerCase().replace(/[^a-z0-9]/g, "");
        const evoEntry = showdown.pokedex[evoKey];
        if (evoEntry) {
          const method = (evoEntry.evoType as string) ?? "levelUp";
          const conditions: string[] = [];
          if (evoEntry.evoLevel) {
            conditions.push(`level ${evoEntry.evoLevel}`);
          }
          if (evoEntry.evoItem) {
            conditions.push(`item: ${evoEntry.evoItem}`);
          }
          if (evoEntry.evoCondition) {
            conditions.push(evoEntry.evoCondition as string);
          }
          evolutions.push({
            toId: toKebabCase(evo),
            method,
            condition: conditions.length > 0 ? conditions.join(", ") : null,
          });
        }
      }
    }

    // Flavor text from PokeAPI species
    const pokedexEntries: Record<string, { en: string | null; fr: string | null }> = {};
    if (speciesData) {
      const flavorEntries = speciesData.flavor_text_entries as
        | Array<{
            flavor_text: string;
            language: { name: string };
            version: { name: string };
          }>
        | undefined;
      if (flavorEntries) {
        const enByGen = extractFlavorText(flavorEntries, "en");
        const frByGen = extractFlavorText(flavorEntries, "fr");
        const allGens = new Set([...Object.keys(enByGen), ...Object.keys(frByGen)]);
        for (const gen of allGens) {
          pokedexEntries[gen] = { en: enByGen[gen] ?? null, fr: frByGen[gen] ?? null };
        }
      }
    }

    // Learnset
    const learnsetKey = showdownKey.toLowerCase().replace(/[^a-z0-9]/g, "");
    const learnsetData = showdown.learnsets[learnsetKey]?.learnset;
    const learnset = parseLearnset(learnsetData, rawMoveIdToKebab);

    // Flags
    const tags = sdEntry.tags as string[] | undefined;
    const isLegendary =
      (speciesData?.is_legendary as boolean) ?? tags?.some((t) => t.includes("Legendary")) ?? false;
    const isMythical = (speciesData?.is_mythical as boolean) ?? false;
    const isUltraBeast = tags?.includes("Ultra Beast") ?? false;
    const isParadox = tags?.includes("Paradox") ?? false;

    // Forms (excluding Gmax, Totem, Z-forms)
    const forms: PokemonForm[] = [];
    const formEntries = formsByBase.get(showdownKey) ?? [];
    for (const [formKey, formEntry] of formEntries) {
      const forme = formEntry.forme as string;
      if (!forme) {
        continue;
      }

      const formeLower = forme.toLowerCase();
      // Exclude Gigantamax, Totem, Eternamax, Starter (Pikachu cosplay forms)
      if (
        formeLower.includes("gmax") ||
        formeLower === "gigantamax" ||
        formeLower.includes("totem") ||
        formeLower.includes("eternamax")
      ) {
        continue;
      }

      const formId = toKebabCase(formEntry.name as string);
      const rawFormTypes = formEntry.types as string[] | undefined;
      if (!rawFormTypes) {
        continue; // Skip forms without type data
      }
      const formTypes = rawFormTypes.map((t) => t.toLowerCase());
      const formStats = (formEntry.baseStats as Record<string, number>) ?? sdEntry.baseStats;
      const formAbilities = transformShowdownAbilities(
        formEntry.abilities as Record<string, string>,
      );

      const form: PokemonForm = {
        id: formId,
        formName: forme,
        formType: deriveFormType(forme, formEntry),
        types: formTypes,
        baseStats: formStats,
        abilities: formAbilities,
        height: formEntry.heightm as number,
        weight: formEntry.weightkg as number,
      };
      const formNames = resolveFormNames(formId, forme, names);
      if (formNames) {
        const formLearnset = parseFormLearnset(
          showdown.learnsets[formKey]?.learnset,
          learnset,
          rawMoveIdToKebab,
        );
        form.names = formNames;
        form.genderRatio = parseGenderRatio(formEntry);
        if (formLearnset) {
          form.learnset = formLearnset;
        }
        if (formEntry.prevo) {
          form.evolvesFrom = toKebabCase(formEntry.prevo as string);
        }
        if (formEntry.evos) {
          form.evolvesTo = (formEntry.evos as string[]).map(toKebabCase);
        }
      }
      forms.push(form);
    }

    // Species metadata from PokeAPI
    const shape = speciesData?.shape ? (speciesData.shape as { name: string }).name : null;
    const habitat = speciesData?.habitat ? (speciesData.habitat as { name: string }).name : null;
    const growthRate = speciesData?.growth_rate
      ? (speciesData.growth_rate as { name: string }).name
      : null;

    entries.push({
      dexNumber: dexNum,
      id: toKebabCase(enName),
      generation: deriveGeneration(dexNum),
      names,
      genus: {
        en: genera ? extractEnGenus(genera) : null,
        fr: genera ? extractFrGenus(genera) : null,
      },
      types: (sdEntry.types as string[]).map((t) => t.toLowerCase()),
      height: sdEntry.heightm as number,
      weight: sdEntry.weightkg as number,
      color: ((sdEntry.color as string) ?? "").toLowerCase(),
      shape,
      habitat,
      genderRatio: parseGenderRatio(sdEntry),
      catchRate: (speciesData?.capture_rate as number) ?? null,
      baseFriendship: (speciesData?.base_happiness as number) ?? null,
      baseExperience: (pokemonData?.base_experience as number) ?? null,
      growthRate,
      evYields,
      baseStats: sdEntry.baseStats as Record<string, number>,
      abilities: transformShowdownAbilities(sdEntry.abilities as Record<string, string>),
      learnset,
      evolvesFrom: prevo ? toKebabCase(prevo) : null,
      evolutions,
      pokedexEntries,
      flags: { isLegendary, isMythical, isUltraBeast, isParadox },
      cry: cryUrl,
      forms,
    });
  }

  entries.sort((a, b) => a.dexNumber - b.dexNumber);
  console.log(
    `  Generated ${entries.length} Pokemon entries with ${entries.reduce((s, e) => s + e.forms.length, 0)} forms`,
  );
  return entries;
}

// --- Moves ---

export interface MoveEntry {
  id: string;
  generation: number;
  names: { en: string; fr: string; es: string };
  type: string;
  category: string;
  power: number | null;
  accuracy: number | null;
  pp: number;
  maxPp: number;
  priority: number;
  target: string;
  shortDescription: { en: string; fr: string | null; es: string | null };
  longDescription: { en: string | null; fr: string | null; es: string | null };
  secondary: {
    chance: number | null;
    status: string | null;
    boosts: Record<string, number> | null;
    volatileStatus: string | null;
  } | null;
  drain: number | null;
  recoil: number | null;
  critRatio: number;
  flags: Record<string, boolean>;
  ignoresAbility: boolean;
  isSignatureOf: string | null;
}

function transformMoves(
  showdown: ShowdownData,
  pokeapiMoves: Map<number, Record<string, unknown>>,
): MoveEntry[] {
  console.log("Transforming moves data...");
  const entries: MoveEntry[] = [];

  for (const [, sdMove] of Object.entries(showdown.moves)) {
    const num = sdMove.num as number;
    if (num <= 0) {
      continue;
    }

    // Skip Z-moves and Max moves
    if (sdMove.isZ || sdMove.isMax) {
      continue;
    }

    // Skip moves marked as non-standard (CAP moves, etc.) except "Past" which are real moves
    const isNonstandard = sdMove.isNonstandard as string | undefined;
    if (isNonstandard && isNonstandard !== "Past" && isNonstandard !== "Unobtainable") {
      continue;
    }

    const enName = sdMove.name as string;
    const id = toKebabCase(enName);
    const category = ((sdMove.category as string) ?? "Physical").toLowerCase();
    const basePower = sdMove.basePower as number;
    const accuracy = sdMove.accuracy as number | boolean;
    const pp = sdMove.pp as number;

    const pokeapiData = pokeapiMoves.get(num);
    const pokeapiNames =
      (pokeapiData?.names as Array<{ language: { name: string }; name: string }> | undefined) ?? [];
    const frName = extractName(pokeapiNames, "fr");
    const esName = extractName(pokeapiNames, "es") ?? SPANISH_MOVE_NAMES[id] ?? null;
    const moveFlavorEntries = pokeapiData?.flavor_text_entries as
      | Array<{ flavor_text: string; language: { name: string }; version_group: { name: string } }>
      | undefined;
    const frDesc = moveFlavorEntries ? extractLatestFlavorText(moveFlavorEntries, "fr") : null;
    const esDesc = moveFlavorEntries ? extractLatestFlavorText(moveFlavorEntries, "es") : null;

    // Flags
    const sdFlags = (sdMove.flags as Record<string, number>) ?? {};
    const flags: Record<string, boolean> = {};
    for (const [key, value] of Object.entries(sdFlags)) {
      flags[key] = value === 1;
    }

    // Secondary effect
    let secondary: MoveEntry["secondary"] = null;
    const sdSecondary = sdMove.secondary as Record<string, unknown> | undefined;
    const directStatus = sdMove.status as string | undefined;
    const directBoosts = sdMove.boosts as Record<string, number> | undefined;
    const directVolatile = sdMove.volatileStatus as string | undefined;

    if (sdSecondary) {
      secondary = {
        chance: (sdSecondary.chance as number) ?? null,
        status: (sdSecondary.status as string) ?? null,
        boosts: (sdSecondary.boosts as Record<string, number>) ?? null,
        volatileStatus: (sdSecondary.volatileStatus as string) ?? null,
      };
    } else if (directStatus || directBoosts || directVolatile) {
      secondary = {
        chance: 100,
        status: directStatus ?? null,
        boosts: directBoosts ?? null,
        volatileStatus: directVolatile ?? null,
      };
    }

    // Drain / Recoil
    const drainArr = sdMove.drain as [number, number] | undefined;
    const recoilArr = sdMove.recoil as [number, number] | undefined;
    const drain = drainArr ? drainArr[0] / drainArr[1] : null;
    const recoil = recoilArr ? recoilArr[0] / recoilArr[1] : null;

    // Generation
    const gen = (sdMove.gen as number) ?? deriveGeneration(0);

    entries.push({
      id,
      generation: gen,
      names: { en: enName, fr: frName ?? enName, es: esName ?? enName },
      type: ((sdMove.type as string) ?? "Normal").toLowerCase(),
      category,
      power: basePower > 0 ? basePower : null,
      accuracy: typeof accuracy === "number" ? accuracy : null,
      pp,
      maxPp: Math.floor(pp * 1.6),
      priority: (sdMove.priority as number) ?? 0,
      target: (sdMove.target as string) ?? "normal",
      shortDescription: {
        en: (sdMove.shortDesc as string) ?? "",
        fr: frDesc,
        es: esDesc,
      },
      longDescription: {
        en: (sdMove.desc as string) ?? null,
        fr: frDesc,
        es: esDesc,
      },
      secondary,
      drain,
      recoil,
      critRatio: (sdMove.critRatio as number) ?? 1,
      flags,
      ignoresAbility: (sdMove.ignoreAbility as boolean) ?? false,
      isSignatureOf: null, // Could be derived but complex
    });
  }

  entries.sort((a, b) => a.id.localeCompare(b.id));
  console.log(`  Generated ${entries.length} move entries`);
  return entries;
}

// --- Abilities ---

export interface AbilityEntry {
  id: string;
  generation: number;
  names: { en: string; fr: string; es: string };
  shortDescription: { en: string | null; fr: string | null; es: string | null };
  longDescription: { en: string | null; fr: string | null; es: string | null };
  flags: {
    breakable: boolean;
    ignorable: boolean;
    unsuppressable: boolean;
    uncopyable: boolean;
    inertOnCopy: boolean;
  };
}

function transformAbilities(
  pokeapiAbilities: Map<number, Record<string, unknown>>,
  showdownAbilityFlags: Map<string, Record<string, boolean>>,
): AbilityEntry[] {
  console.log("Transforming abilities data...");
  const entries: AbilityEntry[] = [];

  for (const [, data] of pokeapiAbilities) {
    const id = (data.name as string) ?? "";
    const gen = (data.generation as { name: string })?.name;
    const genNum = gen ? Number.parseInt(gen.replace("generation-", ""), 10) : 0;
    const romanToNum: Record<string, number> = {
      i: 1,
      ii: 2,
      iii: 3,
      iv: 4,
      v: 5,
      vi: 6,
      vii: 7,
      viii: 8,
      ix: 9,
    };
    const generation = romanToNum[gen?.replace("generation-", "") ?? ""] ?? genNum;

    const names = data.names as Array<{ language: { name: string }; name: string }>;
    const enName = names?.find((n) => n.language.name === "en")?.name ?? id;
    const frName = extractName(names ?? [], "fr");
    const esName = extractName(names ?? [], "es");

    const effectEntries = data.effect_entries as
      | Array<{ effect: string; short_effect: string; language: { name: string } }>
      | undefined;
    const enEffect = effectEntries?.find((e) => e.language.name === "en");

    const flavorEntries = data.flavor_text_entries as
      | Array<{
          flavor_text: string;
          language: { name: string };
          version_group: { name: string };
        }>
      | undefined;
    const frFlavor = flavorEntries ? extractLatestFlavorText(flavorEntries, "fr") : null;
    const esFlavor = flavorEntries ? extractLatestFlavorText(flavorEntries, "es") : null;

    entries.push({
      id,
      generation,
      names: {
        en: enName,
        fr: frName ?? FRENCH_ABILITY_NAMES[id] ?? enName,
        es: esName ?? SPANISH_ABILITY_NAMES[id] ?? enName,
      },
      shortDescription: {
        en: enEffect?.short_effect ?? null,
        fr: frFlavor,
        es: esFlavor,
      },
      longDescription: {
        en: enEffect?.effect ?? null,
        fr: frFlavor,
        es: esFlavor,
      },
      flags: (() => {
        // Showdown key is lowercase no separators: "solar-power" → "solarpower"
        const sdKey = id.replace(/-/g, "");
        const sdFlags = showdownAbilityFlags.get(sdKey);
        return {
          breakable: sdFlags?.breakable ?? false,
          ignorable: sdFlags?.breakable ?? false, // "breakable" = ignorable by Mold Breaker
          unsuppressable: sdFlags?.cantsuppress ?? false,
          uncopyable: sdFlags?.failroleplay ?? false,
          inertOnCopy: sdFlags?.notransform ?? false,
        };
      })(),
    });
  }

  entries.sort((a, b) => a.id.localeCompare(b.id));
  console.log(`  Generated ${entries.length} ability entries`);
  return entries;
}

// --- Items ---

export interface ItemEntry {
  id: string;
  generation: number;
  names: { en: string; fr: string; es: string };
  category: string;
  shortDescription: { en: string | null; fr: string | null; es: string | null };
  longDescription: { en: string | null; fr: string | null; es: string | null };
  flingPower: number | null;
  flingEffect: string | null;
  naturalGift: { type: string; power: number } | null;
  consumable: boolean;
  price: number | null;
  /** Mega Stones only: what each of its holders turns into. */
  megaEvolutions?: MegaEvolutionEntry[];
}

export interface MegaEvolutionEntry {
  holderId: string;
  definitionId: string;
}

// Categories to exclude
const EXCLUDED_ITEM_CATEGORIES = new Set([
  "unused",
  "loot",
  "all-mail",
  "all-machines",
  "gameplay",
  "plot-advancement",
  "species-candies",
  "dynamax-crystals",
  "tera-shard",
  "picnic",
]);

// Items PokeAPI files under an excluded category and that a form needs (plan 314).
const KEPT_ITEMS = new Set(["adamant-crystal", "lustrous-globe"]);

// Z-crystal and Tera-related item name patterns
const EXCLUDED_ITEM_PATTERNS = [
  /[^-]z$/i, // Z-crystals; Absolite Z is a Mega Stone
  /ium-z$/i, // e.g., normalium-z
  /tera-shard/i,
  /dynamax/i,
];

/** Dégommage: powers PokeAPI lacks, from Showdown's items. */
const FLING_POWER_OVERRIDES: Readonly<Record<string, number>> = {
  "cornerstone-mask": 60,
  "hearthflame-mask": 60,
  "wellspring-mask": 60,
};

function transformItems(
  pokeapiItems: Map<number, Record<string, unknown>>,
  megaStones: ReadonlyMap<string, MegaEvolutionEntry[]>,
): ItemEntry[] {
  console.log("Transforming items data...");
  const entries: ItemEntry[] = [];

  for (const [, data] of pokeapiItems) {
    const id = data.name as string;
    const category = (data.category as { name: string })?.name ?? "unknown";

    // Filter by category
    if (EXCLUDED_ITEM_CATEGORIES.has(category) && !KEPT_ITEMS.has(id)) {
      continue;
    }

    // Filter Z-crystals and Tera items by name pattern
    if (category === "z-crystals") {
      continue;
    }

    // Skip by name patterns
    if (EXCLUDED_ITEM_PATTERNS.some((p) => p.test(id))) {
      continue;
    }

    const names = data.names as Array<{ language: { name: string }; name: string }>;
    // PokeAPI lists Baie Selro twice, once as an empty record.
    if (!names?.length) {
      continue;
    }
    const enName = names.find((n) => n.language.name === "en")?.name ?? id;
    const frName = extractName(names, "fr");
    const esName = extractName(names, "es");

    const effectEntries = data.effect_entries as
      | Array<{ effect: string; short_effect: string; language: { name: string } }>
      | undefined;
    const enEffect = effectEntries?.find((e) => e.language.name === "en");

    // PokeAPI range le texte des objets sous `text` (et non `flavor_text` comme moves/talents/espèces)
    const itemTextEntries = data.flavor_text_entries as
      | Array<{
          text: string;
          language: { name: string };
          version_group: { name: string };
        }>
      | undefined;
    const flavorEntries = itemTextEntries?.map((entry) => ({
      ...entry,
      flavor_text: entry.text,
    }));
    const frFlavor = flavorEntries ? extractLatestFlavorText(flavorEntries, "fr") : null;
    const esFlavor = flavorEntries ? extractLatestFlavorText(flavorEntries, "es") : null;

    const flingEffect = data.fling_effect as { name: string } | null;
    const flingPower = data.fling_power as number | null;
    const cost = data.cost as number;

    // Determine generation from game_indices
    const gameIndices = data.game_indices as Array<{ generation: { name: string } }> | undefined;
    let generation = 0;
    if (gameIndices && gameIndices.length > 0) {
      const romanToNum: Record<string, number> = {
        i: 1,
        ii: 2,
        iii: 3,
        iv: 4,
        v: 5,
        vi: 6,
        vii: 7,
        viii: 8,
        ix: 9,
      };
      for (const gi of gameIndices) {
        const genName = gi.generation.name.replace("generation-", "");
        const num = romanToNum[genName] ?? 0;
        if (generation === 0 || num < generation) {
          generation = num;
        }
      }
    }

    // Determine if consumable
    const attributes = data.attributes as Array<{ name: string }> | undefined;
    const consumable = attributes?.some((a) => a.name === "consumable") ?? false;

    // Determine if it's a mega stone
    const isMegaStone =
      category === "mega-stones" ||
      id.endsWith("ite") ||
      id.endsWith("ite-x") ||
      id.endsWith("ite-y");

    // Map PokeAPI category to our simplified categories
    let ourCategory: string;
    if (category === "mega-stones" || isMegaStone) {
      ourCategory = "mega-stone";
    } else if (category.includes("berries")) {
      ourCategory = "berry";
    } else if (category === "evolution") {
      ourCategory = "evolution";
    } else if (
      category.includes("medicine") ||
      category.includes("healing") ||
      category.includes("revival") ||
      category.includes("status-cures") ||
      category.includes("pp-recovery")
    ) {
      ourCategory = "medicine";
    } else if (
      category.includes("held") ||
      category.includes("choice") ||
      category.includes("type-enhancement") ||
      category.includes("type-protection") ||
      category.includes("stat-boosts") ||
      category.includes("effort") ||
      category.includes("species-specific") ||
      category.includes("in-a-pinch")
    ) {
      ourCategory = "heldItem";
    } else if (category.includes("battle")) {
      ourCategory = "battle";
    } else {
      ourCategory = "other";
    }

    const megaEvolutions = megaStones.get(id.replaceAll("-", ""));

    entries.push({
      id,
      generation,
      names: { en: enName, fr: frName ?? enName, es: esName ?? SPANISH_ITEM_NAMES[id] ?? enName },
      category: ourCategory,
      shortDescription: { en: enEffect?.short_effect ?? null, fr: frFlavor, es: esFlavor },
      longDescription: { en: enEffect?.effect ?? null, fr: frFlavor, es: esFlavor },
      flingPower: flingPower ?? FLING_POWER_OVERRIDES[id] ?? null,
      flingEffect: flingEffect?.name ?? null,
      naturalGift: null, // PokeAPI doesn't expose natural gift data structured easily
      consumable,
      price: cost > 0 ? cost : null,
      ...(megaEvolutions === undefined ? {} : { megaEvolutions }),
    });
  }

  entries.sort((a, b) => a.id.localeCompare(b.id));
  console.log(`  Generated ${entries.length} item entries`);
  return entries;
}

// --- Type Chart ---

interface TypeChartEntry {
  types: string[];
  effectiveness: Record<string, Record<string, number>>;
}

function transformTypeChart(pokeapiTypes: Map<number, Record<string, unknown>>): TypeChartEntry {
  console.log("Transforming type chart from PokeAPI...");

  const types: string[] = [];
  // effectiveness[attackingType][defendingType] = multiplier
  const effectiveness: Record<string, Record<string, number>> = {};

  for (const [, typeData] of pokeapiTypes) {
    const typeName = (typeData.name as string).toLowerCase();
    types.push(typeName);

    const damageRelations = typeData.damage_relations as {
      double_damage_to: Array<{ name: string }>;
      half_damage_to: Array<{ name: string }>;
      no_damage_to: Array<{ name: string }>;
    };

    effectiveness[typeName] = {};
    // Default is 1x (neutral)
    for (const other of types) {
      effectiveness[typeName][other] = 1;
    }
    for (const t of damageRelations.double_damage_to) {
      effectiveness[typeName][t.name] = 2;
    }
    for (const t of damageRelations.half_damage_to) {
      effectiveness[typeName][t.name] = 0.5;
    }
    for (const t of damageRelations.no_damage_to) {
      effectiveness[typeName][t.name] = 0;
    }
  }

  // Second pass: fill in 1x for any missing pairs (types loaded in order)
  for (const atk of types) {
    for (const def of types) {
      if (effectiveness[atk][def] === undefined) {
        effectiveness[atk][def] = 1;
      }
    }
  }

  types.sort();
  console.log(`  Generated type chart with ${types.length} types`);
  return { types, effectiveness };
}

// ─── Index Generators ────────────────────────────────────────────────────────

type Index = Record<string, string[]>;

function addToIndex(index: Index, key: string, value: string): void {
  if (!index[key]) {
    index[key] = [];
  }
  if (!index[key].includes(value)) {
    index[key].push(value);
  }
}

function generateMoveIndexes(moves: MoveEntry[]): Record<string, Index> {
  console.log("Generating move indexes...");

  const byType: Index = {};
  const byCategory: Index = {};
  const byFlag: Index = {};
  const byTarget: Index = {};
  const bySecondaryStatus: Index = {};
  const byStatChange: Index = {};
  const byPowerBracket: Index = {};
  const byPriority: Index = {};
  const byGeneration: Index = {};

  for (const move of moves) {
    // by-type
    addToIndex(byType, move.type, move.id);

    // by-category
    addToIndex(byCategory, move.category, move.id);

    // by-flag
    for (const [flag, active] of Object.entries(move.flags)) {
      if (active) {
        addToIndex(byFlag, flag, move.id);
      }
    }

    // by-target
    addToIndex(byTarget, move.target, move.id);

    // by-secondary-status
    if (move.secondary?.status) {
      const statusMap: Record<string, string> = {
        brn: "burn",
        par: "paralysis",
        slp: "sleep",
        frz: "freeze",
        psn: "poison",
        tox: "toxic",
      };
      addToIndex(
        bySecondaryStatus,
        statusMap[move.secondary.status] ?? move.secondary.status,
        move.id,
      );
    }
    if (move.secondary?.volatileStatus) {
      const volatileMap: Record<string, string> = {
        flinch: "flinch",
        confusion: "confusion",
      };
      addToIndex(
        bySecondaryStatus,
        volatileMap[move.secondary.volatileStatus] ?? move.secondary.volatileStatus,
        move.id,
      );
    }

    // by-stat-change
    if (move.secondary?.boosts) {
      for (const [stat, amount] of Object.entries(move.secondary.boosts)) {
        const sign = amount > 0 ? "+" : "";
        addToIndex(byStatChange, `${stat}${sign}${amount}`, move.id);
      }
    }

    // by-power-bracket
    if (move.power === null) {
      addToIndex(byPowerBracket, "status", move.id);
    } else if (move.power === 0) {
      addToIndex(byPowerBracket, "status", move.id);
    } else if (move.power <= 40) {
      addToIndex(byPowerBracket, "1-40", move.id);
    } else if (move.power <= 70) {
      addToIndex(byPowerBracket, "41-70", move.id);
    } else if (move.power <= 90) {
      addToIndex(byPowerBracket, "71-90", move.id);
    } else if (move.power <= 110) {
      addToIndex(byPowerBracket, "91-110", move.id);
    } else {
      addToIndex(byPowerBracket, "111+", move.id);
    }
    // Variable power moves (basePowerCallback in Showdown) would need special handling
    // For now they go in their nominal bracket

    // by-priority
    addToIndex(byPriority, `${move.priority >= 0 ? "+" : ""}${move.priority}`, move.id);

    // by-generation
    addToIndex(byGeneration, String(move.generation), move.id);
  }

  return {
    "moves-by-type": byType,
    "moves-by-category": byCategory,
    "moves-by-flag": byFlag,
    "moves-by-target": byTarget,
    "moves-by-secondary-status": bySecondaryStatus,
    "moves-by-stat-change": byStatChange,
    "moves-by-power-bracket": byPowerBracket,
    "moves-by-priority": byPriority,
    "moves-by-generation": byGeneration,
  };
}

function generatePokemonIndexes(pokemon: PokemonEntry[]): Record<string, Index | string[]> {
  console.log("Generating Pokemon indexes...");

  const byType: Index = {};
  const byAbility: Index = {};
  const byMove: Index = {};
  const byGeneration: Index = {};
  const byFlag: Index = {};
  const byTopStat: Index = {};
  const byBstBracket: Index = {};
  const withMega: string[] = [];

  for (const pkmn of pokemon) {
    // by-type (base + forms)
    for (const type of pkmn.types) {
      addToIndex(byType, type, pkmn.id);
    }
    for (const form of pkmn.forms) {
      for (const type of form.types) {
        addToIndex(byType, type, form.id);
      }
    }

    // by-ability (base + forms)
    const abilities = [
      pkmn.abilities.ability1,
      pkmn.abilities.ability2,
      pkmn.abilities.hidden,
      pkmn.abilities.special,
    ];
    for (const ability of abilities) {
      if (ability) {
        addToIndex(byAbility, ability, pkmn.id);
      }
    }
    for (const form of pkmn.forms) {
      const fAbilities = [
        form.abilities.ability1,
        form.abilities.ability2,
        form.abilities.hidden,
        form.abilities.special,
      ];
      for (const ability of fAbilities) {
        if (ability) {
          addToIndex(byAbility, ability, form.id);
        }
      }
    }

    // by-move (learnset inversé ; une forme n'y figure que si elle a sa propre liste)
    for (const { id, learnset } of [pkmn, ...pkmn.forms]) {
      const moves = learnset
        ? [...learnset.levelUp.map((entry) => entry.move), ...learnset.tm, ...learnset.tutor]
        : [];
      for (const move of moves) {
        addToIndex(byMove, move, id);
      }
    }

    // by-generation
    addToIndex(byGeneration, String(pkmn.generation), pkmn.id);

    // by-flag
    if (pkmn.flags.isLegendary) {
      addToIndex(byFlag, "legendary", pkmn.id);
    }
    if (pkmn.flags.isMythical) {
      addToIndex(byFlag, "mythical", pkmn.id);
    }
    if (pkmn.flags.isUltraBeast) {
      addToIndex(byFlag, "ultraBeast", pkmn.id);
    }
    if (pkmn.flags.isParadox) {
      addToIndex(byFlag, "paradox", pkmn.id);
    }

    // by-top-stat (base form only)
    const stats = pkmn.baseStats;
    let topStat = "hp";
    let topValue = 0;
    for (const [stat, value] of Object.entries(stats)) {
      if (value > topValue) {
        topValue = value;
        topStat = stat;
      }
    }
    addToIndex(byTopStat, topStat, pkmn.id);

    // by-bst-bracket
    const bst = Object.values(pkmn.baseStats).reduce((sum, v) => sum + v, 0);
    let bracket: string;
    if (bst < 350) {
      bracket = "<350";
    } else if (bst <= 450) {
      bracket = "350-450";
    } else if (bst <= 525) {
      bracket = "450-525";
    } else if (bst <= 600) {
      bracket = "525-600";
    } else {
      bracket = "600+";
    }
    addToIndex(byBstBracket, bracket, pkmn.id);

    // pokemon-with-mega
    if (pkmn.forms.some((f) => f.formType === "mega")) {
      withMega.push(pkmn.id);
    }
  }

  return {
    "pokemon-by-type": byType,
    "pokemon-by-ability": byAbility,
    "pokemon-by-move": byMove,
    "pokemon-by-generation": byGeneration,
    "pokemon-by-flag": byFlag,
    "pokemon-by-top-stat": byTopStat,
    "pokemon-by-bst-bracket": byBstBracket,
    "pokemon-with-mega": withMega,
  };
}

function generateItemIndexes(items: ItemEntry[]): Record<string, Index> {
  const byCategory: Index = {};
  for (const item of items) {
    addToIndex(byCategory, item.category, item.id);
  }
  return { "items-by-category": byCategory };
}

function generateAbilityIndexes(abilities: AbilityEntry[]): Record<string, Index> {
  const byFlag: Index = {};
  for (const ability of abilities) {
    if (ability.flags.breakable) {
      addToIndex(byFlag, "breakable", ability.id);
    }
    if (ability.flags.ignorable) {
      addToIndex(byFlag, "ignorable", ability.id);
    }
    if (ability.flags.unsuppressable) {
      addToIndex(byFlag, "unsuppressable", ability.id);
    }
    if (ability.flags.uncopyable) {
      addToIndex(byFlag, "uncopyable", ability.id);
    }
    if (ability.flags.inertOnCopy) {
      addToIndex(byFlag, "inertOnCopy", ability.id);
    }
  }
  return { "abilities-by-flag": byFlag };
}

// ─── Champions Overrides Application ─────────────────────────────────────────

interface ApplyOverrideSummary {
  moves: number;
  abilities: number;
  items: number;
  learnsets: number;
  skippedUnknownIds: string[];
}

/**
 * Applique les overrides Champions aux entrées transformées.
 *
 * Mutation in-place des entrées. Les champs non overridés sont préservés.
 * `maxPp` est recalculé automatiquement quand `pp` change.
 * Lance une erreur si un override cible un ID inexistant dans la base Showdown
 * (protection contre les typos).
 */
/**
 * Convertit un ID kebab-case ("aurora-beam") vers le format Showdown
 * lowercase-concatenated ("aurorabeam") utilisé comme clé dans les mods Champions.
 */
function toShowdownId(kebabId: string): string {
  return kebabId.replace(/-/g, "");
}

export function applyChampionsOverrides(
  moves: MoveEntry[],
  abilities: AbilityEntry[],
  items: ItemEntry[],
  pokemonEntries: PokemonEntry[],
  overrides: ChampionsOverride,
  rawMoveIdToKebab: ReadonlyMap<string, string> = new Map(),
): ApplyOverrideSummary {
  const summary: ApplyOverrideSummary = {
    moves: 0,
    abilities: 0,
    items: 0,
    learnsets: 0,
    skippedUnknownIds: [],
  };

  // Les overrides Champions utilisent les IDs Showdown (lowercase-concat).
  // Nos entries utilisent kebab-case. On indexe par le format Showdown pour matcher.
  const moveById = new Map(moves.map((m) => [toShowdownId(m.id), m]));
  const abilityById = new Map(abilities.map((a) => [toShowdownId(a.id), a]));
  const itemById = new Map(items.map((i) => [toShowdownId(i.id), i]));
  // A form is only listed when it is written complete (`names`): the others borrow their species'.
  const learnersById = new Map<string, PokemonEntry | PokemonForm>();
  for (const pokemon of pokemonEntries) {
    learnersById.set(toShowdownId(pokemon.id), pokemon);
    for (const form of pokemon.forms.filter((candidate) => candidate.names)) {
      learnersById.set(toShowdownId(form.id), form);
    }
  }

  // Moves
  for (const [id, override] of Object.entries(overrides.moves)) {
    const entry = moveById.get(id);
    if (entry === undefined) {
      summary.skippedUnknownIds.push(`move:${id}`);
      continue;
    }
    if (applyMoveOverride(entry, override)) {
      summary.moves++;
    }
  }

  // Abilities
  for (const [id, override] of Object.entries(overrides.abilities)) {
    const entry = abilityById.get(id);
    if (entry === undefined) {
      summary.skippedUnknownIds.push(`ability:${id}`);
      continue;
    }
    if (applyAbilityOverride(entry, override)) {
      summary.abilities++;
    }
  }

  // Items
  for (const [id, override] of Object.entries(overrides.items)) {
    const entry = itemById.get(id);
    if (entry === undefined) {
      summary.skippedUnknownIds.push(`item:${id}`);
      continue;
    }
    if (applyItemOverride(entry, override)) {
      summary.items++;
    }
  }

  // Learnsets — remplacement total pour les Pokemon présents dans l'override
  for (const [id, override] of Object.entries(overrides.learnsets)) {
    const entry = learnersById.get(id);
    if (entry === undefined) {
      summary.skippedUnknownIds.push(`learnset:${id}`);
      continue;
    }
    if (Object.keys(override.learnset).length > 0) {
      applyLearnsetOverride(entry, override, rawMoveIdToKebab);
    } else if ("formName" in entry) {
      entry.learnset = undefined;
    }
    summary.learnsets++;
  }

  return summary;
}

function applyMoveOverride(
  entry: MoveEntry,
  override: ChampionsOverride["moves"][string],
): boolean {
  let mutated = false;

  if (override.basePower !== undefined) {
    entry.power = override.basePower > 0 ? override.basePower : null;
    mutated = true;
  }
  if (override.pp !== undefined) {
    entry.pp = override.pp;
    entry.maxPp = Math.floor(override.pp * 1.6);
    mutated = true;
  }
  if (override.accuracy !== undefined) {
    entry.accuracy = override.accuracy === true ? null : override.accuracy;
    mutated = true;
  }
  if (override.type !== undefined) {
    entry.type = override.type.toLowerCase();
    mutated = true;
  }
  if (override.category !== undefined) {
    entry.category = override.category.toLowerCase();
    mutated = true;
  }
  if (override.priority !== undefined) {
    entry.priority = override.priority;
    mutated = true;
  }
  if (override.target !== undefined) {
    entry.target = override.target;
    mutated = true;
  }
  if (override.shortDesc !== undefined) {
    entry.shortDescription = { ...entry.shortDescription, en: override.shortDesc };
    mutated = true;
  }
  if (override.desc !== undefined) {
    entry.longDescription = { ...entry.longDescription, en: override.desc };
    mutated = true;
  }
  if (override.flags !== undefined) {
    const newFlags: Record<string, boolean> = {};
    for (const [flagKey, flagValue] of Object.entries(override.flags)) {
      newFlags[flagKey] = flagValue === 1;
    }
    entry.flags = newFlags;
    mutated = true;
  }
  if (override.secondary === null) {
    entry.secondary = null;
    mutated = true;
  } else if (override.secondary !== undefined) {
    entry.secondary = {
      chance: override.secondary.chance,
      status: override.secondary.status ?? null,
      boosts: (override.secondary.boosts as Record<string, number> | undefined) ?? null,
      volatileStatus: override.secondary.volatileStatus ?? null,
    };
    mutated = true;
  }

  return mutated;
}

function applyAbilityOverride(
  entry: AbilityEntry,
  override: ChampionsOverride["abilities"][string],
): boolean {
  let mutated = false;
  if (override.shortDesc !== undefined) {
    entry.shortDescription = { ...entry.shortDescription, en: override.shortDesc };
    mutated = true;
  }
  if (override.desc !== undefined) {
    entry.longDescription = { ...entry.longDescription, en: override.desc };
    mutated = true;
  }
  // isNonstandard n'est pas stocké dans AbilityEntry — ignoré silencieusement
  return mutated;
}

function applyItemOverride(
  entry: ItemEntry,
  override: ChampionsOverride["items"][string],
): boolean {
  let mutated = false;
  if (override.shortDesc !== undefined) {
    entry.shortDescription = { ...entry.shortDescription, en: override.shortDesc };
    mutated = true;
  }
  if (override.desc !== undefined) {
    entry.longDescription = { ...entry.longDescription, en: override.desc };
    mutated = true;
  }
  return mutated;
}

/**
 * Remplace entièrement le learnset du Pokemon par celui de Champions.
 * Convertit les codes Showdown ("9M", "9L15", "9T") vers notre structure
 * { levelUp, tm, tutor }.
 */
function applyLearnsetOverride(
  entry: { learnset?: PokemonLearnset },
  override: ChampionsOverride["learnsets"][string],
  rawMoveIdToKebab: ReadonlyMap<string, string>,
): void {
  const levelUp: Array<{ level: number; move: string }> = [];
  const tm: string[] = [];
  const tutor: string[] = [];

  for (const [moveId, codes] of Object.entries(override.learnset)) {
    const kebabMove = rawMoveIdToKebab.get(moveId) ?? toKebabCase(moveId);
    for (const code of codes) {
      // Format : "9M" = TM gen 9, "9L15" = level-up at 15, "9T" = tutor
      // On ignore la génération (toujours 9 pour Champions)
      const body = code.slice(1); // retire le préfixe gen
      if (body.startsWith("M")) {
        tm.push(kebabMove);
        break; // un seul M suffit
      } else if (body.startsWith("L")) {
        const level = Number(body.slice(1)) || 1;
        levelUp.push({ level, move: kebabMove });
      } else if (body.startsWith("T")) {
        tutor.push(kebabMove);
        break;
      }
    }
  }

  // Dédoublonne TM et tutor
  entry.learnset = {
    levelUp: levelUp.sort((a, b) => a.level - b.level),
    tm: [...new Set(tm)],
    tutor: [...new Set(tutor)],
  };
}

// ─── i18n generation ─────────────────────────────────────────────────────────

/** Our own wording, applied last to the short AND long description (plan 223, items since plan 225). */
function applyDescriptionOverrides(
  entries: readonly {
    id: string;
    shortDescription: Record<string, string | null>;
    longDescription: Record<string, string | null>;
  }[],
  overrides: Readonly<Record<string, DescriptionOverride>>,
): void {
  for (const entry of entries) {
    const description = overrides[entry.id];
    if (description) {
      entry.shortDescription = { ...description };
      entry.longDescription = { ...description };
    }
  }
}

/** Alphabetically-sorted `{ id: name }` map — stable output regardless of source order. */
function sortedNameMap(pairs: [string, string][]): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [id, name] of pairs.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    result[id] = name;
  }
  return result;
}

/**
 * Derives the four i18n name maps from the reference entries — single source of truth
 * for `src/i18n/*.json`. Moves cover every reference move (both languages). Pokemon names
 * cover only the playable roster (`playablePokemon`); a custom-only entry with no reference
 * counterpart (e.g. `dummy`) falls back to its `custom.name` in both languages. Guarantees
 * en↔fr parity so a data batch can never again leave a name untranslated (backlog 2026-06-04 / 2026-06-29).
 */
export function buildI18nMaps(
  moveEntries: MoveEntry[],
  pokemonEntries: PokemonEntry[],
): {
  movesFr: Record<string, string>;
  movesEn: Record<string, string>;
  movesEs: Record<string, string>;
  pokemonNamesFr: Record<string, string>;
  pokemonNamesEn: Record<string, string>;
  pokemonNamesEs: Record<string, string>;
} {
  const movesFr = sortedNameMap(moveEntries.map((move) => [move.id, move.names.fr]));
  const movesEn = sortedNameMap(moveEntries.map((move) => [move.id, move.names.en]));
  const movesEs = sortedNameMap(moveEntries.map((move) => [move.id, move.names.es]));

  const referenceNamesById = new Map(
    pokemonEntries.flatMap((pokemon) =>
      [pokemon, ...pokemon.forms].map((entry) => [entry.id, entry.names] as const),
    ),
  );
  const frPairs: [string, string][] = [];
  const enPairs: [string, string][] = [];
  const esPairs: [string, string][] = [];
  for (const entry of playablePokemon) {
    const referenceNames = referenceNamesById.get(entry.id);
    if (referenceNames) {
      frPairs.push([entry.id, referenceNames.fr]);
      enPairs.push([entry.id, referenceNames.en]);
      esPairs.push([entry.id, referenceNames.es]);
    } else if (entry.custom) {
      frPairs.push([entry.id, entry.custom.name]);
      enPairs.push([entry.id, entry.custom.name]);
      esPairs.push([entry.id, entry.custom.name]);
    } else {
      throw new Error(
        `Playable pokemon "${entry.id}" is absent from the reference and has no custom name — cannot derive its i18n name.`,
      );
    }
  }

  return {
    movesFr,
    movesEn,
    movesEs,
    pokemonNamesFr: sortedNameMap(frPairs),
    pokemonNamesEn: sortedNameMap(enPairs),
    pokemonNamesEs: sortedNameMap(esPairs),
  };
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const startTime = Date.now();
  console.log("=== Pokemon Reference Knowledge Base Builder ===\n");

  await ensureDir(CACHE_DIR);
  await ensureDir(REFERENCE_DIR);
  await ensureDir(INDEXES_DIR);

  // Step 1: Fetch data
  let showdown: ShowdownData;
  let pokeapi: Awaited<ReturnType<typeof fetchAllPokeApiData>>;

  if (SKIP_FETCH) {
    console.log("Loading cached data (--skip-fetch)...");
    // Read from cache
    const abilitiesTsRaw = await readFile(join(CACHE_DIR, "showdown/abilities.ts"), "utf-8");
    const moveTextsTsRaw = await readFile(join(CACHE_DIR, "showdown/text-moves.ts"), "utf-8");
    const itemsTsRaw = await readFile(join(CACHE_DIR, "showdown/items.ts"), "utf-8");
    showdown = {
      pokedex: JSON.parse(await readFile(join(CACHE_DIR, "showdown/pokedex.json"), "utf-8")),
      moves: withMoveTexts(
        JSON.parse(await readFile(join(CACHE_DIR, "showdown/moves.json"), "utf-8")),
        moveTextsTsRaw,
      ),
      learnsets: JSON.parse(await readFile(join(CACHE_DIR, "showdown/learnsets.json"), "utf-8")),
      abilityFlags: parseShowdownAbilityFlags(abilitiesTsRaw),
      megaStones: parseShowdownMegaStones(itemsTsRaw),
    };
    // For --skip-fetch, we still need PokeAPI data from cache
    // This will read from cache since files exist
    pokeapi = await fetchAllPokeApiData(showdown);
  } else {
    showdown = await fetchShowdownData();
    if (FETCH_ONLY) {
      console.log("\nFetch-only mode. Running PokeAPI fetch...");
    }
    pokeapi = await fetchAllPokeApiData(showdown);
    if (FETCH_ONLY) {
      console.log(`\nFetch complete in ${((Date.now() - startTime) / 1000).toFixed(1)}s`);
      return;
    }
  }

  // Step 2: Transform
  console.log("\n--- Transforming data ---\n");

  const rawMoveIdToKebab = buildRawMoveIdToKebabMap(showdown.moves);
  const pokemonEntries = transformPokemon(showdown, pokeapi, rawMoveIdToKebab);
  const moveEntries = transformMoves(showdown, pokeapi.moves);
  const abilityEntries = transformAbilities(pokeapi.abilities, showdown.abilityFlags);
  const itemEntries = transformItems(pokeapi.items, showdown.megaStones);
  const typeChart = transformTypeChart(pokeapi.types);
  const levelUpLists = pokemonEntries.map(({ id, dexNumber }) => {
    const moves = pokeapi.pokemon.get(dexNumber)?.moves as PokeApiLevelUpSource[] | undefined;
    const showdownLearnset = showdown.learnsets[id.replace(/[^a-z0-9]/g, "")]?.learnset ?? {};
    return [id, levelUpList(showdownLearnset, moves ?? [], rawMoveIdToKebab)] as const;
  });

  // Step 2b: Apply Champions overrides
  console.log("\n--- Applying Champions overrides ---\n");
  const championsOverride = await fetchChampionsData();
  const overrideSummary = applyChampionsOverrides(
    moveEntries,
    abilityEntries,
    itemEntries,
    pokemonEntries,
    championsOverride,
    rawMoveIdToKebab,
  );
  applyDescriptionOverrides(moveEntries, MOVE_DESCRIPTION_OVERRIDES);
  applyDescriptionOverrides(abilityEntries, ABILITY_DESCRIPTION_OVERRIDES);
  applyDescriptionOverrides(itemEntries, ITEM_DESCRIPTION_OVERRIDES);
  for (const entry of abilityEntries) {
    entry.shortDescription.es ??= SPANISH_ABILITY_DESCRIPTIONS[entry.id] ?? null;
    entry.longDescription.es ??= SPANISH_ABILITY_DESCRIPTIONS[entry.id] ?? null;
  }
  applyDescriptionOverrides(
    itemEntries,
    megaStoneDescriptions(itemEntries, pokemonEntries, abilityEntries),
  );
  console.log(
    `  Applied: ${overrideSummary.moves} moves, ${overrideSummary.abilities} abilities, ${overrideSummary.items} items, ${overrideSummary.learnsets} learnsets`,
  );
  if (overrideSummary.skippedUnknownIds.length > 0) {
    // Groupe les IDs inconnus par catégorie (move:, ability:, item:, learnset:)
    const byCategory = new Map<string, string[]>();
    for (const prefixed of overrideSummary.skippedUnknownIds) {
      const colonIdx = prefixed.indexOf(":");
      const category = prefixed.slice(0, colonIdx);
      const id = prefixed.slice(colonIdx + 1);
      const existing = byCategory.get(category) ?? [];
      existing.push(id);
      byCategory.set(category, existing);
    }
    console.log(
      `  Info: ${overrideSummary.skippedUnknownIds.length} override(s) target IDs not in our base (new to Champions, skipped):`,
    );
    for (const [category, ids] of byCategory) {
      const preview = ids.slice(0, 3).join(", ");
      const suffix = ids.length > 3 ? `, … (${ids.length} total)` : "";
      console.log(`    ${category}: ${preview}${suffix}`);
    }
  }

  // Step 3: Write main files
  console.log("\n--- Writing output files ---\n");

  const writeJson = async (filename: string, data: unknown): Promise<void> => {
    const path = join(REFERENCE_DIR, filename);
    const json = JSON.stringify(data, null, 2);
    await writeFile(path, json, "utf-8");
    const sizeMb = (Buffer.byteLength(json) / 1024 / 1024).toFixed(2);
    console.log(`  ${filename}: ${sizeMb} MB`);
  };

  await writeJson("pokemon.json", pokemonEntries);
  await writeFile(
    join(REFERENCE_DIR, "level-up-moves.json"),
    // One species per line: a list change reads in the diff.
    `{\n${levelUpLists.map(([id, list]) => `"${id}":${JSON.stringify(list)}`).join(",\n")}\n}\n`,
    "utf-8",
  );
  await writeJson("moves.json", moveEntries);
  await writeJson("abilities.json", abilityEntries);
  await writeJson("items.json", itemEntries);
  await writeJson("type-chart.json", typeChart);
  await writeJson("champions-status.json", {
    source: championsOverride.source,
    fetchedAt: championsOverride.fetchedAt,
    status: championsOverride.status,
  });

  // Step 3b: Generate i18n name maps (derived from reference — never hand-maintained)
  console.log("\n--- Writing i18n name maps ---\n");

  const writeI18n = async (filename: string, data: Record<string, string>): Promise<void> => {
    const path = join(I18N_DIR, filename);
    await writeFile(path, `${JSON.stringify(data, null, 2)}\n`, "utf-8");
    console.log(`  ${filename}: ${Object.keys(data).length} keys`);
  };

  const i18n = buildI18nMaps(moveEntries, pokemonEntries);
  await writeI18n("moves.fr.json", i18n.movesFr);
  await writeI18n("moves.en.json", i18n.movesEn);
  await writeI18n("moves.es.json", i18n.movesEs);
  await writeI18n("pokemon-names.fr.json", i18n.pokemonNamesFr);
  await writeI18n("pokemon-names.en.json", i18n.pokemonNamesEn);
  await writeI18n("pokemon-names.es.json", i18n.pokemonNamesEs);

  // Step 4: Generate indexes
  console.log("\n--- Generating indexes ---\n");

  const moveIndexes = generateMoveIndexes(moveEntries);
  const pokemonIndexes = generatePokemonIndexes(pokemonEntries);
  const itemIndexes = generateItemIndexes(itemEntries);
  const abilityIndexes = generateAbilityIndexes(abilityEntries);

  const allIndexes = { ...moveIndexes, ...pokemonIndexes, ...itemIndexes, ...abilityIndexes };
  let indexCount = 0;
  for (const [name, data] of Object.entries(allIndexes)) {
    const path = join(INDEXES_DIR, `${name}.json`);
    const json = JSON.stringify(data, null, 2);
    await writeFile(path, json, "utf-8");
    indexCount++;
  }
  console.log(`  Generated ${indexCount} index files`);

  // Summary
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n=== Done in ${elapsed}s ===`);
  console.log(
    `  Pokemon: ${pokemonEntries.length} species + ${pokemonEntries.reduce((s, e) => s + e.forms.length, 0)} forms`,
  );
  console.log(`  Moves: ${moveEntries.length}`);
  console.log(`  Abilities: ${abilityEntries.length}`);
  console.log(`  Items: ${itemEntries.length}`);
  console.log(`  Type chart: ${typeChart.types.length} types`);
  console.log(`  Indexes: ${indexCount} files`);
}

// Ne lance main() que quand le fichier est exécuté directement (via tsx build-reference.ts),
// pas quand il est importé par un test ou un autre module.
if (process.argv[1]?.endsWith("build-reference.ts")) {
  main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
}
