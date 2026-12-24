/**
 * The sound bundle (plan 238), built by `pnpm build-audio` and split like the sprites (plan 267):
 *   - `sounds-manifest.json` — file, byte range and duration of each sound, each move's timed sounds;
 *   - `sounds-base.bin`      — every sound any battle may play: moves, hits, effects;
 *   - `sounds-gen-<n>.bin`   — the cries of one generation's species.
 * Each `.bin` is small mp3 files end to end. A battle fetches the base file and its Pokémon's
 * generations as it mounts — its loading veil waits for them, the splash screen never does — and any
 * other cry brings its file in when asked for. Then each sound is decoded on demand and kept.
 *
 * Sound ids: `move:<PokeRogue sound name>`, `hit:normal|strong|weak`, `cry:<species id>`.
 *
 * The interface sounds (`ui:move|open|error`, plan 240) are not in the bundle: a file each, a few
 * kB, so that a click in a menu never fetches what only a battle needs.
 */

import { manifestUrl } from "../utils/manifest-url";

const BUNDLE_PATH = "assets/audio";
const INTERFACE_PREFIX = "ui:";
/** The file of the sounds any battle may play. */
const BASE_FILE = "base";

/** One timed sound of a move: `[atMs, soundId, volume, rate]`, `atMs` from the attack's start. */
export type MoveSoundEvent = readonly [atMs: number, soundId: string, volume: number, rate: number];

/** Where a sound lives: a byte range of `sounds-<file>.bin`. */
type SoundEntry = readonly [offset: number, length: number, durationMs: number, file: string];

interface SoundManifest {
  /** Content hash of each `.bin`, by file key. */
  files: Record<string, string>;
  sounds: Record<string, SoundEntry>;
  moves: Record<string, readonly MoveSoundEvent[]>;
  /** Timed sounds of our own effects (a heal, a status biting…), by effect key. */
  effects: Record<string, readonly MoveSoundEvent[]>;
}

let manifest: Promise<SoundManifest | null> | null = null;
/** One download per file for the session; null when it failed. */
const files = new Map<string, Promise<ArrayBuffer | null>>();
/** The files in memory and the manifest, for `isSoundLoaded`, which cannot wait. */
const loadedFiles = new Set<string>();
let loadedManifest: SoundManifest | null = null;
const decoded = new Map<string, Promise<AudioBuffer | null>>();

/**
 * Start fetching what a battle about to start plays: the base file, and the files of `soundIds`
 * (its Pokémon's cries). Idempotent.
 */
export function preloadSoundBundle(soundIds: Iterable<string> = []): void {
  void soundBundleReady(soundIds);
}

/** Resolves once those files are in, or have failed: what a battle's loading veil waits on. */
export async function soundBundleReady(soundIds: Iterable<string> = []): Promise<void> {
  const sounds = (await loadManifest())?.sounds;
  if (sounds === undefined) {
    return;
  }
  const keys = [...soundIds].flatMap((soundId) => sounds[soundId]?.[3] ?? []);
  await Promise.all([...new Set([BASE_FILE, ...keys])].map(loadFile));
}

/**
 * The sound can be played without waiting for the network. The combat skips one that cannot: played
 * when its file comes in, it would be late, and waiting for it would hold the battle.
 */
export function isSoundLoaded(soundId: string): boolean {
  const file = loadedManifest?.sounds[soundId]?.[3];
  return file !== undefined && loadedFiles.has(file);
}

async function fetchOk(url: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(url, init);
  if (!response.ok) {
    throw new Error(`${url}: ${response.status}`);
  }
  return response;
}

function loadManifest(): Promise<SoundManifest | null> {
  manifest ??= fetchOk(manifestUrl(`${BUNDLE_PATH}/sounds-manifest.json`))
    .then((response) => response.json() as Promise<SoundManifest>)
    .then((loaded) => {
      loadedManifest = loaded;
      return loaded;
    })
    // No sound is not worth a broken game: the bundle failing to load just leaves it silent.
    .catch(() => null);
  return manifest;
}

async function fetchFile(key: string): Promise<ArrayBuffer | null> {
  const hash = (await loadManifest())?.files[key];
  if (hash === undefined) {
    return null;
  }
  try {
    // The hash makes a rebuilt file a new URL: its former bytes, still in the browser's cache, would
    // not match this manifest's ranges.
    // Low priority: a battle opens without its sounds, never without its sprites.
    const response = await fetchOk(`${BUNDLE_PATH}/sounds-${key}.bin?v=${hash}`, {
      priority: "low",
    });
    const bytes = await response.arrayBuffer();
    loadedFiles.add(key);
    return bytes;
  } catch {
    return null;
  }
}

function loadFile(key: string): Promise<ArrayBuffer | null> {
  let file = files.get(key);
  if (file === undefined) {
    file = fetchFile(key);
    files.set(key, file);
  }
  return file;
}

/** The timed sounds of a move, empty when it has none. */
export async function moveSoundEvents(moveId: string): Promise<readonly MoveSoundEvent[]> {
  return (await loadManifest())?.moves[moveId] ?? [];
}

/** The timed sounds of one of our effects (`heal`, `drain`, `status:poisoned`…), empty when none. */
export async function effectSoundEvents(effect: string): Promise<readonly MoveSoundEvent[]> {
  return (await loadManifest())?.effects[effect] ?? [];
}

/**
 * How long a sound lasts at its recorded rate, in ms, once its file is in — 0 when the bundle has no
 * such sound, or its file failed to load.
 */
export async function soundDurationMs(soundId: string): Promise<number> {
  const entry = (await loadManifest())?.sounds[soundId];
  if (entry === undefined) {
    return 0;
  }
  const [, , durationMs, file] = entry;
  return (await loadFile(file)) === null ? 0 : durationMs;
}

/** The decoded sound, or null when the bundle has no such sound (a species without a cry). */
export function decodeSound(
  context: BaseAudioContext,
  soundId: string,
): Promise<AudioBuffer | null> {
  let sound = decoded.get(soundId);
  if (sound === undefined && soundId.startsWith(INTERFACE_PREFIX)) {
    sound = fetchOk(`${BUNDLE_PATH}/ui/${soundId.slice(INTERFACE_PREFIX.length)}.mp3`)
      .then((response) => response.arrayBuffer())
      .then((encoded) => context.decodeAudioData(encoded))
      // A missing or undecodable sound is a silent one — and not kept: the next press asks again.
      .catch(() => {
        decoded.delete(soundId);
        return null;
      });
    decoded.set(soundId, sound);
  }
  if (sound === undefined) {
    sound = decodeFromBundle(context, soundId);
    decoded.set(soundId, sound);
  }
  return sound;
}

async function decodeFromBundle(
  context: BaseAudioContext,
  soundId: string,
): Promise<AudioBuffer | null> {
  const entry = (await loadManifest())?.sounds[soundId];
  if (entry === undefined) {
    return null;
  }
  const [offset, length, , file] = entry;
  const bytes = await loadFile(file);
  if (bytes === null) {
    return null;
  }
  try {
    // `decodeAudioData` detaches the buffer it is handed: decode a copy of the slice.
    return await context.decodeAudioData(bytes.slice(offset, offset + length));
  } catch {
    // An undecodable sound is a silent one, like a missing bundle.
    return null;
  }
}
