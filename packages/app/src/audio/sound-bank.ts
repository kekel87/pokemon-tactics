/**
 * The sound bundle (plan 238), built by `pnpm build-audio` and split like the sprites (plan 267):
 *   - `sounds-manifest.json` — file, byte range and duration of each sound, each move's timed sounds;
 *   - `sounds-base.bin`      — every sound any battle may play: moves, hits, effects;
 *   - `sounds-dex-<n>.bin`   — the cries of ten species, by Pokédex number;
 *   - `sounds-adventure.bin` — the Adventure's jingles and thrown ball.
 * Each `.bin` is small mp3 files end to end. As it mounts, a battle fetches its Pokémon's cries and,
 * out of the base file, the sounds of its own moves, which its loading veil waits for; the whole base
 * file follows behind the veil, for Metronome and the next battles. Any other cry brings its file in
 * when asked for. Then each sound is decoded on demand and kept.
 *
 * Sound ids: `move:<PokeRogue sound name>`, `hit:normal|strong|weak`, `cry:<species id>`,
 * `jingle:heal|item` (the Adventure's jingles).
 *
 * The interface sounds (`ui:move|open|error`, plan 240) are not in the bundle: a file each, a few
 * kB, so that a click in a menu never fetches what only a battle needs.
 */

import { fetchFilePart } from "@pokemon-tactic/view-core";
import { manifestUrl } from "../utils/manifest-url";

const BUNDLE_PATH = "assets/audio";
const INTERFACE_PREFIX = "ui:";
/** The file of the sounds any battle may play. */
const BASE_FILE = "base";
/** All the Adventure's jingles and thrown ball: a battle brings in the sounds it names, and no other. */
export const ADVENTURE_SOUND_IDS: readonly string[] = [
  "ball:bounce",
  "ball:catch",
  "ball:lock",
  "ball:release",
  "ball:shake",
  "ball:throw",
  "jingle:evolution",
  "jingle:evolution-fanfare",
  "jingle:heal",
  "jingle:item",
];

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
/** The sounds that came in ahead of their file, each with its own bytes. */
const loadedParts = new Map<string, ArrayBuffer>();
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

/** Resolves once those files are in, or have failed. */
export async function soundBundleReady(soundIds: Iterable<string> = []): Promise<void> {
  const sounds = (await loadManifest())?.sounds;
  if (sounds === undefined) {
    return;
  }
  const keys = [...soundIds].flatMap((soundId) =>
    isSoundLoaded(soundId) ? [] : (sounds[soundId]?.[3] ?? []),
  );
  // The named sounds first: next to the base file, thirty times their size, a cry pointed at in a
  // menu or the Adventure's jingles would come in with it, long after they were wanted.
  await Promise.all([...new Set(keys)].map(loadFile));
  await loadFile(BASE_FILE);
}

/**
 * Resolves once what a battle with these Pokémon and these moves plays is in, or has failed: what its
 * loading veil waits on. The rest of the base file is left to `preloadSoundBundle`.
 */
export async function battleSoundsReady(
  soundIds: readonly string[],
  moveIds: readonly string[],
): Promise<void> {
  const described = latestManifest ?? (await loadManifest());
  if (described === null) {
    return;
  }
  const { sounds, moves, effects } = described;
  const soundsOf = (events: readonly MoveSoundEvent[] = []): string[] => events.map(([, id]) => id);
  const ofMoves = new Set(Object.values(moves).flatMap(soundsOf));
  const needed = new Set([
    ...soundIds.flatMap((id) => familySounds(sounds, id)),
    ...moveIds.flatMap((id) => soundsOf(moves[id])),
    ...Object.values(effects).flatMap(soundsOf),
    // The hits, and the effects named in the code.
    ...Object.keys(sounds).filter((id) => sounds[id]?.[3] === BASE_FILE && !ofMoves.has(id)),
  ]);
  const byFile = new Map<string, SoundPart[]>();
  for (const id of needed) {
    const entry = sounds[id];
    if (entry && !isSoundLoaded(id)) {
      const [start, length, , key] = entry;
      byFile.set(key, [...(byFile.get(key) ?? []), { id, start, end: start + length }]);
    }
  }
  await Promise.all(
    [...byFile].map(async ([key, parts]) => {
      if (!(await loadParts(described, key, parts))) {
        await loadFile(key);
      }
    }),
  );
}

/** A sound and those of its forms: a Mega Evolution must not wait for its cry. */
function familySounds(sounds: SoundManifest["sounds"], soundId: string): string[] {
  return Object.keys(sounds).filter((id) => id === soundId || id.startsWith(`${soundId}-`));
}

/** One sound's place in its file. */
interface SoundPart {
  id: string;
  start: number;
  end: number;
}

/** Sounds this close in a file come in one request: the bytes between them cost less than another. */
const PART_GAP_BYTES = 16_384;

/** Brings in these sounds of one file, and nothing else of it. False when its host cannot serve parts. */
async function loadParts(
  described: SoundManifest,
  key: string,
  parts: readonly SoundPart[],
): Promise<boolean> {
  const requests: SoundPart[][] = [];
  for (const part of [...parts].sort((a, b) => a.start - b.start)) {
    const previous = requests.at(-1);
    if (previous && part.start - (previous.at(-1)?.end ?? 0) <= PART_GAP_BYTES) {
      previous.push(part);
    } else {
      requests.push([part]);
    }
  }
  const url = soundFileUrl(key, described);
  const size = soundFileSize(key, described);
  const served = await Promise.all(
    requests.map(async (request) => {
      const start = request[0]?.start ?? 0;
      const length = (request.at(-1)?.end ?? start) - start;
      const bytes = await fetchFilePart(url, [start, length], size).catch(() => null);
      if (bytes === null) {
        return false;
      }
      for (const part of request) {
        loadedParts.set(part.id, bytes.slice(part.start - start, part.end - start).buffer);
      }
      return true;
    }),
  );
  return served.every(Boolean);
}

/**
 * The sound can be played without waiting for the network. The combat skips one that cannot: played
 * when its file comes in, it would be late, and waiting for it would hold the battle.
 */
export function isSoundLoaded(soundId: string): boolean {
  if (loadedParts.has(soundId)) {
    return true;
  }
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

function soundFileUrl(key: string, described: SoundManifest): string {
  // The hash makes a rebuilt file a new URL: its former bytes, still in the browser's cache, would
  // not match this manifest's ranges.
  return `${BUNDLE_PATH}/sounds-${key}.bin?v=${described.files[key]}`;
}

/** The sounds fill the file: its last one ends where the bytes do. */
function soundFileSize(key: string, described: SoundManifest): number {
  const ends = Object.values(described.sounds).map(([offset, length, , file]) =>
    file === key ? offset + length : 0,
  );
  return Math.max(...ends);
}

/** The file as `described` by a manifest, or null when the server holds another version of it. */
async function fetchDescribedFile(
  key: string,
  described: SoundManifest,
  init?: RequestInit,
): Promise<SoundFile | null> {
  // Low priority: a battle opens without its sounds, never without its sprites.
  const response = await fetchOk(soundFileUrl(key, described), { priority: "low", ...init });
  const bytes = await response.arrayBuffer();
  return bytes.byteLength === soundFileSize(key, described)
    ? { bytes, sounds: described.sounds }
    : null;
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
  const described = (await loadManifest())?.sounds[soundId];
  const part = loadedParts.get(soundId);
  if (described && part) {
    return { bytes: part, entry: [0, part.byteLength, described[2], described[3]] };
  }
  const key = described?.[3];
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
