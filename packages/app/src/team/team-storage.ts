import type { TeamSet } from "@pokemon-tactic/core";
import { readStored, writeStoredOrHold } from "../app/game-storage";
import { unreadableCopies } from "../app/unreadable-copies";

const STORAGE_KEY = "pokemon-tactics:teams";
const SCHEMA_VERSION = 1;

interface TeamStorageSchema {
  version: number;
  teams: Record<string, TeamSet>;
}

export interface TeamSummary {
  id: string;
  name: string;
  pokemonCount: number;
  updatedAt: number;
}

/** Les équipes que le jeu n'a pas pu ouvrir, avec tout ce que le stockage contenait alors. */
export const unreadableTeams = unreadableCopies(STORAGE_KEY);

/** Ce que les écrans lisent d'une équipe sans précaution ; un id inconnu, lui, ne les gêne pas. */
function isReadableTeam(value: unknown): value is TeamSet {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    Array.isArray(value.slots) &&
    value.slots.every(
      (slot: unknown) =>
        isRecord(slot) &&
        typeof slot.pokemonId === "string" &&
        Array.isArray(slot.moveIds) &&
        isRecord(slot.statSpread),
    )
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseTeams(raw: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return isRecord(parsed) && parsed.version === SCHEMA_VERSION && isRecord(parsed.teams)
      ? parsed.teams
      : null;
  } catch {
    return null;
  }
}

/** Une équipe abîmée ne cache pas les autres ; ce qui ne se lit pas est mis de côté avant toute écriture. */
function readStorage(): TeamStorageSchema {
  const teams: Record<string, TeamSet> = {};
  const raw = readStored(STORAGE_KEY);
  if (raw !== null) {
    const stored = parseTeams(raw);
    for (const [id, team] of Object.entries(stored ?? {})) {
      if (isReadableTeam(team)) {
        teams[id] = team;
      }
    }
    if (stored === null || Object.keys(teams).length < Object.keys(stored).length) {
      unreadableTeams.keep(raw);
    }
  }
  return { version: SCHEMA_VERSION, teams };
}

function writeStorage(data: TeamStorageSchema): boolean {
  return writeStoredOrHold(STORAGE_KEY, JSON.stringify(data));
}

export function listTeamSummaries(): TeamSummary[] {
  const schema = readStorage();
  return Object.values(schema.teams).map((team) => ({
    id: team.id,
    name: team.name,
    pokemonCount: team.slots.length,
    updatedAt: team.updatedAt,
  }));
}

export function listTeams(): TeamSet[] {
  const schema = readStorage();
  return Object.values(schema.teams);
}

export function loadTeam(id: string): TeamSet | null {
  const schema = readStorage();
  return schema.teams[id] ?? null;
}

/** False when the browser refused to write: the team lives until the page closes. */
export function saveTeam(team: TeamSet): boolean {
  const schema = readStorage();
  schema.teams[team.id] = team;
  return writeStorage(schema);
}

export function deleteTeam(id: string): void {
  const schema = readStorage();
  delete schema.teams[id];
  writeStorage(schema);
}

export function clearAllTeams(): void {
  writeStorage({ version: SCHEMA_VERSION, teams: {} });
}
