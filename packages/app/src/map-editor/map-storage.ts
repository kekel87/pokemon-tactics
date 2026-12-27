import {
  type CustomMap,
  type CustomMapReading,
  parseCustomMap,
  stringifyCustomMap,
} from "@pokemon-tactic/data";
import { readStored, writeStored } from "../app/unreadable-copies";

/** One entry per map: a damaged map never takes the others with it. */
const MAP_KEY_PREFIX = "pokemon-tactics:map:";
/** The map being edited, saved or not: a reload or a trial battle brings it back. */
const DRAFT_KEY = "pokemon-tactics:map-draft";

export interface SavedMap {
  readonly id: string;
  /** The file as stored, exported as is even when the game cannot read it. */
  readonly text: string;
  readonly reading: CustomMapReading;
}

function savedMapKeys(): string[] {
  try {
    return Array.from(
      { length: localStorage.length },
      (_, index) => localStorage.key(index) ?? "",
    ).filter((key) => key.startsWith(MAP_KEY_PREFIX));
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: un stockage refusé doit laisser une trace
    console.error("storage unavailable", error);
    return [];
  }
}

export function listSavedMaps(): SavedMap[] {
  const nameOf = ({ id, reading }: SavedMap): string => (reading.ok ? reading.map.name : id);
  return savedMapKeys()
    .flatMap((key): SavedMap[] => {
      const text = readStored(key);
      return text === null
        ? []
        : [{ id: key.slice(MAP_KEY_PREFIX.length), text, reading: parseCustomMap(text) }];
    })
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
}

/** `name`, numbered if another saved map already bears it: two of a name cannot be told apart in a list. */
export function freeMapName(name: string, ownId?: string): string {
  const taken = new Set(
    listSavedMaps().flatMap(({ id, reading }) =>
      reading.ok && id !== ownId ? [reading.map.name] : [],
    ),
  );
  const base = name.replace(/ \d+$/, "");
  let free = name;
  for (let number = 2; taken.has(free); number++) {
    free = `${base} ${number}`;
  }
  return free;
}

/** False when the browser refused to write. */
export function saveMap(map: CustomMap): boolean {
  return writeStored(MAP_KEY_PREFIX + map.id, stringifyCustomMap(map));
}

export function deleteSavedMap(id: string): void {
  localStorage.removeItem(MAP_KEY_PREFIX + id);
}

/** Whether what is stored under this map's id is this very map. */
export function isMapSaved(map: CustomMap): boolean {
  return readStored(MAP_KEY_PREFIX + map.id) === stringifyCustomMap(map);
}

export function saveDraft(map: CustomMap): boolean {
  return writeStored(DRAFT_KEY, stringifyCustomMap(map));
}

/** A draft the game cannot read joins the saved maps, to be exported: the next gesture writes over it. */
export function loadDraft(): CustomMap | null {
  const text = readStored(DRAFT_KEY);
  if (text === null) {
    return null;
  }
  const reading = parseCustomMap(text);
  if (reading.ok) {
    return reading.map;
  }
  if (writeStored(MAP_KEY_PREFIX + newMapId(), text)) {
    localStorage.removeItem(DRAFT_KEY);
  }
  return null;
}

/** An id no other map has, so that saving a copy never writes over its model. */
export function newMapId(): string {
  return `carte-${crypto.randomUUID()}`;
}
