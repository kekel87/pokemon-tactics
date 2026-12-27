import { readStored, removeStored, writeStoredOrHold } from "../app/game-storage";

const STORAGE_KEY = "pt:team-select:last-v1";

export type LastSelection = Record<number, string>;

interface StoredSchema {
  version: number;
  bySlot: LastSelection;
}

const SCHEMA_VERSION = 1;

export function loadLastSelection(): LastSelection {
  const raw = readStored(STORAGE_KEY);
  if (raw === null) {
    return {};
  }
  try {
    const parsed = JSON.parse(raw) as StoredSchema;
    if (parsed.version !== SCHEMA_VERSION) {
      return {};
    }
    return { ...parsed.bySlot };
  } catch {
    return {};
  }
}

export function saveLastSelectionEntry(slotIndex: number, teamId: string | null): void {
  const current = loadLastSelection();
  if (teamId === null) {
    delete current[slotIndex];
  } else {
    current[slotIndex] = teamId;
  }
  const next: StoredSchema = { version: SCHEMA_VERSION, bySlot: current };
  writeStoredOrHold(STORAGE_KEY, JSON.stringify(next));
}

export function clearLastSelection(): void {
  removeStored(STORAGE_KEY);
}
