import type { HeldItemId } from "../enums/held-item-id";
import { Nature } from "../enums/nature";
import { PokemonGender } from "../enums/pokemon-gender";
import type { BaseStats } from "../types/base-stats";
import { type EvSpread, evToSp } from "./sp-ev-conversion";
import type { TeamSet } from "./team-set";
import type { TeamSlot } from "./team-slot";
import { DEFAULT_MAX_SLOTS, MAX_MOVES_PER_SLOT } from "./team-validator";

export interface ShowdownImportRegistry {
  pokemonByShowdownId: ReadonlyMap<string, string>;
  abilityByShowdownId: ReadonlyMap<string, string>;
  itemByShowdownId: ReadonlyMap<string, HeldItemId>;
  moveByShowdownId: ReadonlyMap<string, string>;
  natureByName: ReadonlyMap<string, Nature>;
  getLegalAbilities(pokemonId: string): readonly string[];
}

export interface ShowdownImportWarning {
  slotIndex: number;
  kind:
    | "unknown-pokemon"
    | "unknown-move"
    | "unknown-ability"
    | "unknown-item"
    | "unknown-nature"
    | "ev-total-exceeded"
    | "ev-stat-exceeded"
    | "too-many-pokemon"
    | "too-many-moves"
    | "unknown-line";
  /** The offending text or value as pasted, raw: the screen words the sentence and must escape it. */
  detail: string;
}

export interface ShowdownImportResult {
  team: TeamSet | null;
  warnings: ShowdownImportWarning[];
}

const STAT_KEY_BY_LABEL: Record<string, keyof BaseStats> = {
  hp: "hp",
  atk: "attack",
  def: "defense",
  spa: "spAttack",
  spd: "spDefense",
  spe: "speed",
};

const IGNORED_PREFIXES = [
  "iv:",
  "ivs:",
  "tera type:",
  "happiness:",
  "shiny:",
  "pokeball:",
  "dynamax level:",
  "gigantamax:",
];

/** The title Showdown writes above a team in a backup: `=== [gen9ou] My team ===`. */
const TEAM_TITLE = /^===.*===$/;

function toCompressed(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

function parseSpeciesLine(line: string): {
  speciesRaw: string;
  gender?: PokemonGender;
  itemRaw?: string;
} {
  let working = line.trim();
  let itemRaw: string | undefined;
  const atIndex = working.indexOf(" @ ");
  if (atIndex !== -1) {
    itemRaw = working.slice(atIndex + 3).trim();
    working = working.slice(0, atIndex).trim();
  }

  let gender: PokemonGender | undefined;
  const genderMatch = working.match(/\s*\((M|F)\)\s*$/i);
  if (genderMatch !== null) {
    const letter = genderMatch[1] ?? "";
    gender = letter.toUpperCase() === "M" ? PokemonGender.Male : PokemonGender.Female;
    working = working.slice(0, genderMatch.index).trim();
  }

  let speciesRaw = working;
  const parenMatch = working.match(/^(.+?)\s+\((.+?)\)$/);
  if (parenMatch !== null) {
    speciesRaw = (parenMatch[2] ?? "").trim();
  }

  return { speciesRaw, gender, itemRaw };
}

function parseEvs(line: string): EvSpread {
  const result: EvSpread = {};
  const parts = line.slice("EVs:".length).split("/");
  for (const part of parts) {
    const match = part.trim().match(/^(\d+)\s+([A-Za-z]+)$/);
    if (!match) {
      continue;
    }
    const value = Number.parseInt(match[1] ?? "0", 10);
    const key = STAT_KEY_BY_LABEL[(match[2] ?? "").toLowerCase()];
    if (key !== undefined && value > 0) {
      result[key] = value;
    }
  }
  return result;
}

/**
 * The Pokémon a Showdown name designates. A form the roster lacks (`Arceus-Fire`, `Gastrodon-East`)
 * falls back on what comes before its last hyphen, down to its species.
 */
function resolvePokemonId(
  showdownName: string,
  registry: ShowdownImportRegistry,
): { pokemonId: string; isFallback: boolean } | null {
  for (let end = showdownName.length; end > 0; end = showdownName.lastIndexOf("-", end - 1)) {
    const pokemonId = registry.pokemonByShowdownId.get(toCompressed(showdownName.slice(0, end)));
    if (pokemonId !== undefined) {
      return { pokemonId, isFallback: end < showdownName.length };
    }
  }
  return null;
}

function readBlockLines(block: string): string[] {
  return block
    .split("\n")
    .map((l) => l.trim())
    .filter(
      (l) => l.length > 0 && !l.startsWith("#") && !l.startsWith("//") && !TEAM_TITLE.test(l),
    );
}

function parseSlot(
  lines: readonly string[],
  slotIndex: number,
  registry: ShowdownImportRegistry,
  warnings: ShowdownImportWarning[],
): TeamSlot | null {
  const { speciesRaw, gender, itemRaw } = parseSpeciesLine(lines[0] ?? "");
  const resolved = resolvePokemonId(speciesRaw, registry);
  if (resolved === null) {
    warnings.push({
      slotIndex,
      kind: "unknown-pokemon",
      detail: speciesRaw,
    });
    return null;
  }

  let ability: string | undefined;
  let heldItemId: HeldItemId | undefined;
  let nature: Nature | undefined;
  let evSpread: EvSpread = {};
  const moveIds: string[] = [];

  if (itemRaw !== undefined) {
    const itemId = registry.itemByShowdownId.get(toCompressed(itemRaw));
    if (itemId === undefined) {
      warnings.push({
        slotIndex,
        kind: "unknown-item",
        detail: itemRaw,
      });
    } else {
      heldItemId = itemId;
    }
  }

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i] ?? "";
    const lower = line.toLowerCase();

    if (lower.startsWith("ability:")) {
      const raw = line.slice(line.indexOf(":") + 1).trim();
      const abilityId = registry.abilityByShowdownId.get(toCompressed(raw));
      if (abilityId === undefined) {
        warnings.push({
          slotIndex,
          kind: "unknown-ability",
          detail: raw,
        });
      } else {
        ability = abilityId;
      }
      continue;
    }

    if (lower.startsWith("level:")) {
      continue;
    }

    if (lower.startsWith("evs:")) {
      evSpread = parseEvs(line);
      continue;
    }

    if (IGNORED_PREFIXES.some((p) => lower.startsWith(p))) {
      continue;
    }

    if (lower.endsWith(" nature")) {
      const raw = line.slice(0, -" Nature".length).trim();
      const natureValue = registry.natureByName.get(raw);
      if (natureValue === undefined) {
        warnings.push({
          slotIndex,
          kind: "unknown-nature",
          detail: raw,
        });
      } else {
        nature = natureValue;
      }
      continue;
    }

    if (line.startsWith("-")) {
      const moveRaw = line.slice(1).trim();
      const moveId = registry.moveByShowdownId.get(toCompressed(moveRaw));
      if (moveId === undefined) {
        warnings.push({
          slotIndex,
          kind: "unknown-move",
          detail: moveRaw,
        });
      } else if (moveIds.includes(moveId)) {
        continue;
      } else if (moveIds.length === MAX_MOVES_PER_SLOT) {
        warnings.push({
          slotIndex,
          kind: "too-many-moves",
          detail: moveRaw,
        });
      } else {
        moveIds.push(moveId);
      }
      continue;
    }

    warnings.push({
      slotIndex,
      kind: "unknown-line",
      detail: line,
    });
  }

  const { pokemonId, isFallback } = resolved;
  if (isFallback && ability !== undefined) {
    // The form's own ability (Lévitation on Giratina-Origin) comes back with its item: the team keeps
    // one of the species'.
    const legalAbilities = registry.getLegalAbilities(pokemonId);
    ability = legalAbilities.includes(ability) ? ability : legalAbilities[0];
  }

  let evTotal = 0;
  let overStat: string | undefined;
  for (const [key, value] of Object.entries(evSpread)) {
    const v = value ?? 0;
    if (v > 252 && overStat === undefined) {
      overStat = key;
    }
    evTotal += v;
  }
  if (overStat !== undefined) {
    warnings.push({
      slotIndex,
      kind: "ev-stat-exceeded",
      detail: overStat,
    });
  }
  if (evTotal > 510) {
    warnings.push({
      slotIndex,
      kind: "ev-total-exceeded",
      detail: String(evTotal),
    });
  }

  return {
    pokemonId,
    ability: ability ?? "",
    heldItemId,
    nature: nature ?? Nature.Hardy,
    moveIds,
    statSpread: evToSp(evSpread),
    gender,
  };
}

export function importShowdownTeam(
  text: string,
  registry: ShowdownImportRegistry,
  teamName = "Imported",
): ShowdownImportResult {
  const warnings: ShowdownImportWarning[] = [];
  const blocks = text
    .split(/\n\s*\n/)
    .map(readBlockLines)
    .filter((lines) => lines.length > 0);
  const slots: TeamSlot[] = [];
  for (const [index, block] of blocks.entries()) {
    if (slots.length === DEFAULT_MAX_SLOTS) {
      warnings.push({
        slotIndex: index,
        kind: "too-many-pokemon",
        detail: parseSpeciesLine(block[0] ?? "").speciesRaw,
      });
      continue;
    }
    const slot = parseSlot(block, index, registry, warnings);
    if (slot !== null) {
      slots.push(slot);
    }
  }
  if (slots.length === 0) {
    return { team: null, warnings };
  }
  const now = Date.now();
  return {
    team: {
      id: `imported-${now}`,
      name: teamName,
      slots,
      createdAt: now,
      updatedAt: now,
    },
    warnings,
  };
}
