/**
 * The sound bundle (plan 238), built by `pnpm build-audio` and split like the sprites (plan 267):
 *   - `sounds-manifest.json` — file, byte range and duration of each sound, each move's timed sounds;
 *   - `sounds-base.bin`      — every sound any battle may play: moves, hits, effects;
 *   - `sounds-dex-<n>.bin`   — the cries of ten species, by Pokédex number;
 *   - `sounds-adventure.bin` — the Adventure's jingles and thrown ball.
 * Each `.bin` is small mp3 files end to end. A battle fetches the base file and its Pokémon's
 * cries as it mounts — its loading veil waits for them, the splash screen never does — and any
 * other cry brings its file in when asked for. Then each sound is decoded on demand and kept.
 *
 * Sound ids: `move:<PokeRogue sound name>`, `hit:normal|strong|weak`, `cry:<species id>`,
 * `jingle:heal|item` (the Adventure's jingles).
 *
 * The interface sounds (`ui:move|open|error`, plan 240) are not in the bundle: a file each, a few
 * kB, so that a click in a menu never fetches what only a battle needs.
 */

import { manifestUrl } from "../utils/manifest-url";

const BUNDLE_PATH = "assets/audio";
const INTERFACE_PREFIX = "ui:";
/** The file of the sounds any battle may play. */
const BASE_FILE = "base";
/** Preloading one sound brings its whole file in: this one, all the Adventure's jingles and ball. */
export const ADVENTURE_SOUND_IDS: readonly string[] = ["jingle:item"];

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

/** A downloaded file, with the ranges of the manifest that describes it. */
interface SoundFile {
  bytes: ArrayBuffer;
  sounds: SoundManifest["sounds"];
}

/** One download for the session; null when it failed, until `forgetFailedSounds`. */
let manifest: Promise<SoundManifest | null> | null = null;
const files = new Map<string, Promise<SoundFile | null>>();
let manifestFailed = false;
const failedFiles = new Set<string>();
/** What is in memory, for `isSoundLoaded`, which cannot wait. */
const loadedFiles = new Map<string, SoundFile>();
let loadedManifest: SoundManifest | null = null;
/** The manifest read again after a release (see `fetchFile`), for the files still to come. */
let latestManifest: SoundManifest | null = null;
let refreshing: Promise<SoundManifest> | null = null;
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
  // The named sounds first: next to the base file, thirty times their size, a cry pointed at in a
  // menu or the Adventure's jingles would come in with it, long after they were wanted.
  await Promise.all([...new Set(keys)].map(loadFile));
  await loadFile(BASE_FILE);
}

/**
 * The sound can be played without waiting for the network. The combat skips one that cannot: played
 * when its file comes in, it would be late, and waiting for it would hold the battle.
 */
export function isSoundLoaded(soundId: string): boolean {
  const file = loadedManifest?.sounds[soundId]?.[3];
  return file !== undefined && loadedFiles.get(file)?.sounds[soundId] !== undefined;
}

/**
 * Lets what failed to download be asked for again. Called as a battle loads, and only then: a failure
 * is otherwise kept, or a battle played offline would send a request with every sound.
 */
export function forgetFailedSounds(): void {
  if (manifestFailed) {
    manifest = null;
    manifestFailed = false;
  }
  for (const key of failedFiles) {
    files.delete(key);
  }
  failedFiles.clear();
}

async function fetchOk(url: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(url, init);
  if (!response.ok) {
    throw new Error(`${url}: ${response.status}`);
  }
  return response;
}

async function fetchManifest(init?: RequestInit): Promise<SoundManifest> {
  const response = await fetchOk(manifestUrl(`${BUNDLE_PATH}/sounds-manifest.json`), init);
  return (await response.json()) as SoundManifest;
}

function loadManifest(): Promise<SoundManifest | null> {
  manifest ??= fetchManifest()
    .then((loaded) => {
      loadedManifest = loaded;
      return loaded;
    })
    // No sound is not worth a broken game: the bundle failing to load just leaves it silent.
    .catch(() => {
      manifestFailed = true;
      return null;
    });
  return manifest;
}

/** The file as `described` by a manifest, or null when the server holds another version of it. */
async function fetchDescribedFile(
  key: string,
  described: SoundManifest,
  init?: RequestInit,
): Promise<SoundFile | null> {
  // The hash makes a rebuilt file a new URL: its former bytes, still in the browser's cache, would
  // not match this manifest's ranges.
  // Low priority: a battle opens without its sounds, never without its sprites.
  const url = `${BUNDLE_PATH}/sounds-${key}.bin?v=${described.files[key]}`;
  const response = await fetchOk(url, { priority: "low", ...init });
  const bytes = await response.arrayBuffer();
  // The sounds fill the file: its last one ends where the bytes do.
  const ends = Object.values(described.sounds).map(([offset, length, , file]) =>
    file === key ? offset + length : 0,
  );
  return bytes.byteLength === Math.max(...ends) ? { bytes, sounds: described.sounds } : null;
}

/** The manifest that replaced `stale` on the server, read once past the browser's cache. */
async function refreshManifest(stale: SoundManifest): Promise<SoundManifest> {
  if (latestManifest !== null && latestManifest !== stale) {
    return latestManifest;
  }
  refreshing ??= fetchManifest({ cache: "no-cache" }).finally(() => {
    refreshing = null;
  });
  latestManifest = await refreshing;
  return latestManifest;
}

async function fetchFile(key: string): Promise<SoundFile | null> {
  const known = await loadManifest();
  try {
    if (known?.files[key] === undefined) {
      throw new Error(`no sound file ${key}`);
    }
    const current = latestManifest ?? known;
    let file = await fetchDescribedFile(key, current);
    if (file === null) {
      // A release went out while this tab was open: the server has the new file, this manifest the
      // former ranges.
      file = await fetchDescribedFile(key, await refreshManifest(current), { cache: "reload" });
    }
    if (file === null) {
      throw new Error(`sound file ${key} does not match its manifest`);
    }
    loadedFiles.set(key, file);
    return file;
  } catch {
    failedFiles.add(key);
    return null;
  }
}

function loadFile(key: string): Promise<SoundFile | null> {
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

/** A sound's file and its place in it, null when the bundle lacks it or its file failed to load. */
async function loadSound(
  soundId: string,
): Promise<{ bytes: ArrayBuffer; entry: SoundEntry } | null> {
  const key = (await loadManifest())?.sounds[soundId]?.[3];
  const file = key === undefined ? null : await loadFile(key);
  const entry = file?.sounds[soundId];
  return file && entry ? { bytes: file.bytes, entry } : null;
}

/**
 * How long a sound lasts at its recorded rate, in ms, once its file is in — 0 when the bundle has no
 * such sound, or its file failed to load.
 */
export async function soundDurationMs(soundId: string): Promise<number> {
  return (await loadSound(soundId))?.entry[2] ?? 0;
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
  const sound = await loadSound(soundId);
  if (sound === null) {
    // Not kept: once its file is in, the sound is there. Until then this costs no request.
    decoded.delete(soundId);
    return null;
  }
  const { bytes, entry } = sound;
  const [offset, length] = entry;
  try {
    // `decodeAudioData` detaches the buffer it is handed: decode a copy of the slice.
    return await context.decodeAudioData(bytes.slice(offset, offset + length));
  } catch {
    // An undecodable sound is a silent one, like a missing bundle.
    return null;
  }
}
