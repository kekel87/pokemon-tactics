/**
 * Sound bundle build (plan 238, sound lot 3).
 *
 * Downloads into `assets-src/audio/` (gitignored source/cache, like the sprites and the effects):
 *   - PokeRogue's move animations (`battle-anims/<move>.json`) for every playable move, of which
 *     ONLY the timed sound events are kept (sound name, frame, volume, pitch) — the AGPL JSON
 *     itself is never shipped;
 *   - the move sounds they cite (`audio/battle_anims/`, mostly Pokémon Reborn's PRSFX rips);
 *   - the Mega Evolution sound, from a video (`MEGA_VIDEO_ID`);
 *   - the three hit sounds (`audio/se/hit*.wav`);
 *   - the three interface sounds (`audio/ui/`, plan 240), shipped apart as
 *     `public/assets/audio/ui/<key>.mp3`: the menus play them, and must not need the bundle;
 *   - the cries of the roster and of its Megas from PokeAPI/cries (`latest`: the current games'
 *     cries, by the number PokeAPI gives a species or a form).
 *
 * Each sound is peak-normalised and encoded as its own small mono mp3 (see `encodingOf`), then
 * concatenated into the shipped files of `packages/app/public/assets/audio/`, split like the sprites
 * (plan 267) so that a battle fetches only its generations:
 *   - `sounds-base.bin`    — everything but the cries (moves, hits, effects), for every battle;
 *   - `sounds-dex-<n>.bin` — the cries of ten species and their Megas, by Pokédex number from <n> on;
 *   - `sounds-adventure.bin` — what only the Adventure plays: its jingles, the thrown ball.
 * `sounds-manifest.json` indexes them all (file, byte range and duration of each sound, timed sounds
 * of each move) and carries each file's content hash: the runtime puts it in the URL, so a rebuilt
 * file is never read from the browser's cache of the former one. A handful of files whatever the
 * number of sounds (itch.io's 1000-file wall, decision-1138). No audio sprite: decoding 13 minutes of
 * audio in one block costs ~150 MB of RAM, and mp3 encoder padding shifts sprite offsets differently
 * in each browser — each sound is decoded on demand instead.
 *
 * Usage: pnpm build-audio (re-downloads and re-encodes only what is missing from the cache)
 */

import { execFileSync, spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, extname, join, resolve } from "node:path";
import { getSpeciesId } from "../packages/data/src/loaders/reference-index.js";
import { tacticalOverrides } from "../packages/data/src/overrides/tactical.js";
import { MEGA_DEFINITIONS } from "../packages/data/src/playable/mega-stones.js";
import { playablePokemon } from "../packages/data/src/playable/playable-pokemon.js";
import { contentHash } from "./content-hash.js";
import { pokedexFileKey } from "./pokedex-generations.js";

const ROOT_DIR = resolve(import.meta.dirname, "..");
const CACHE_DIR = join(ROOT_DIR, "assets-src/audio");
const ANIMS_DIR = join(CACHE_DIR, "pokerogue/battle-anims");
const RAW_DIR = join(CACHE_DIR, "raw");
const VIDEO_DIR = join(RAW_DIR, "video");
const ENCODED_DIR = join(CACHE_DIR, "encoded");
const BUNDLE_DIR = join(ROOT_DIR, "packages/app/public/assets/audio");
const INTERFACE_DIR = join(BUNDLE_DIR, "ui");
const POKEROGUE_URL = "https://raw.githubusercontent.com/pagefaultgames/pokerogue-assets/beta";
/** The cries of the current games (PokeAPI/cries `latest`), by national dex number. */
const POKEAPI_CRIES_URL =
  "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest";
/** Every Pokémon and form PokeAPI knows, with its number: a Mega's is no Pokédex number. */
const POKEAPI_INDEX_URL = "https://pokeapi.co/api/v2/pokemon?limit=2000";
/** The Megas PokeAPI spells otherwise. */
const POKEAPI_NAMES: Readonly<Record<string, string>> = {
  "meowstic-m-mega": "meowstic-male-mega",
  "meowstic-f-mega": "meowstic-female-mega",
};
const REFERENCE_POKEMON_PATH = join(ROOT_DIR, "packages/data/reference/pokemon.json");
/** PokeRogue plays its animations at one frame per 3 ticks of 60 Hz. */
const POKEROGUE_FRAME_MS = 50;
const DOWNLOAD_CONCURRENCY = 8;
const PEAK_TARGET_DB = -1;
/**
 * A cry whose mean level stays under `FAINT_CRY_DB` once peak-normalised (one loud transient, the
 * rest a murmur) is raised to `RAISED_CRY_DB`, a limiter holding its peaks — the others average -11
 * to -14 dB. Every other sound is left exactly as it is.
 */
const FAINT_CRY_DB = -22;
const RAISED_CRY_DB = -16;
/** The limiter's ceiling: mp3 decoding overshoots it a little, and must not clip. */
const LIMITER_CEILING_DB = -2;
/** The file of the sounds any battle may play: all but the cries and the Adventure's. */
const BASE_FILE = "base";
/** The file of the sounds the Stadium never plays. */
const ADVENTURE_FILE = "adventure";

/**
 * Interface sound key → PokeRogue `audio/ui/` file (plan 240): the cursor moving, a window opening,
 * an action refused. The only three the source has.
 */
const INTERFACE_SOURCES = {
  move: "select.wav",
  open: "menu_open.wav",
  error: "error.wav",
} as const;

/** Hit sound key → PokeRogue `audio/se/` file. */
const HIT_SOURCES = {
  normal: "hit.wav",
  strong: "hit_strong.wav",
  weak: "hit_weak.wav",
} as const;

/**
 * Adventure sounds: bundle id → PokeRogue file (`bgm/` or `se/`), each kept in its own cache folder
 * (`assets-src/audio/<folder>`). The jingles (`jingle:*`) play whole over the silenced music; the
 * ball's sounds (`ball:*`) follow its throw, bounce, shakes, lock and release.
 */
const ADVENTURE_SOUND_SOURCES: Readonly<Record<string, { folder: string; path: string }>> = {
  "jingle:heal": { folder: "jingles-heal", path: "bgm/heal.mp3" },
  "jingle:item": { folder: "jingles-item", path: "se/item_fanfare.wav" },
  "jingle:evolution": { folder: "jingles-evolution", path: "bgm/bw/evolution.mp3" },
  "jingle:evolution-fanfare": { folder: "jingles-evolution", path: "bgm/bw/evolution_fanfare.mp3" },
  "ball:throw": { folder: "ball-sounds", path: "se/pb_throw.wav" },
  "ball:bounce": { folder: "ball-sounds", path: "se/pb_bounce_1.wav" },
  "ball:shake": { folder: "ball-sounds", path: "se/pb_move.wav" },
  "ball:lock": { folder: "ball-sounds", path: "se/pb_lock.wav" },
  "ball:release": { folder: "ball-sounds", path: "se/pb_rel.wav" },
  "ball:catch": { folder: "ball-sounds", path: "se/pb_catch.wav" },
};

/**
 * Sounds of the effects our own animations play (a heal's bubbles, a status biting, Vampigraine's
 * drain): effect key → PokeRogue common animation. The runtime plays them on the effect's cue, so
 * they land with OUR visuals, not PokeRogue's.
 */
const EFFECT_ANIMS: Readonly<Record<string, string>> = {
  heal: "common-health-up",
  drain: "common-leech-seed",
  shield: "common-protect",
  "status:poisoned": "common-poison",
  "status:badly_poisoned": "common-toxic",
  "status:burned": "common-burn",
  "status:paralyzed": "common-paralysis",
  "status:asleep": "common-sleep",
  "status:frozen": "common-frozen",
  "status:confused": "common-confusion",
  "status:infatuated": "common-attract",
};

/** Effect key → PokeRogue `audio/se/` file, for the effects that are one plain sound. */
const EFFECT_SOUNDS: Readonly<Record<string, string>> = {
  "stat-up": "stat_up.wav",
  "stat-down": "stat_down.wav",
};

/**
 * The games' own Mega Evolution sound, which PokeRogue does not have (its two files are a fan
 * game's): the audio of a video the project's owner chose, Pokémon Let's Go, without music nor cry.
 */
const MEGA_VIDEO_ID = "DPfDUQQ0GXk";
/**
 * Effect key → its cut of that recording, as an ffmpeg graph from `[0:a]` to `[out]`. The two halves
 * are as long as our animation's (`BABYLON_MEGA_BURST_MS`, `BABYLON_MEGA_REVEAL_MS`), which is
 * shorter than the games': the rise keeps its attack and its last second, joined by a crossfade, and
 * the tail fades under the cry. The burst is pressed by a limiter, and the rise played lower
 * (`MEGA_GATHER_VOLUME`): the burst must land.
 */
const MEGA_SOUND_CUTS: Readonly<Record<string, string>> = {
  "mega-gather":
    "[0:a]asplit[a][b];" +
    "[a]atrim=0.70:1.35,asetpts=PTS-STARTPTS,afade=t=in:d=0.03[attack];" +
    "[b]atrim=3.10:4.29,asetpts=PTS-STARTPTS[rise];" +
    "[attack][rise]acrossfade=d=0.24:c1=tri:c2=tri,afade=t=out:st=1.57:d=0.03[out]",
  "mega-burst":
    "[0:a]atrim=4.29:5.64,asetpts=PTS-STARTPTS,afade=t=in:d=0.005,afade=t=out:st=0.85:d=0.5," +
    "volume=9dB,alimiter=limit=0.9:level=disabled[out]",
};
const MEGA_GATHER_VOLUME = 0.7;

/**
 * Moves PokeRogue animates without any sound (or does not animate at all), given the sounds of a
 * kindred move — our choice, not PokeRogue's. Repos is not here: the heal and the sleep it brings
 * have their own effect sounds. The vocal moves (Rugissement…) are not either: the runtime gives
 * them their user's cry.
 */
const MOVE_SOUND_BORROWS: Readonly<Record<string, string>> = {
  snowscape: "hail",
  "grassy-glide": "trailblaze",
  "nature-power": "growth",
  "dragon-cheer": "helping-hand",
  "mirror-move": "mimic",
  copycat: "role-play",
  "stuff-cheeks": "swallow",
  "court-change": "ally-switch",
};

interface PokeRogueSoundEvent {
  eventType: string;
  resourceName: string;
  volume: number;
  pitch: number;
}

interface PokeRogueAnim {
  frameTimedEvents?: Record<string, PokeRogueSoundEvent[]>;
}

/** The manifest's form of a move's timed sound: `[atMs, soundId, volume, rate]`. */
type MoveSoundEvent = [atMs: number, soundId: string, volume: number, rate: number];

async function download(url: string, file: string): Promise<boolean> {
  if (existsSync(file)) {
    return true;
  }
  const response = await fetch(url);
  if (response.status === 404) {
    return false;
  }
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status}`);
  }
  writeFileSync(file, Buffer.from(await response.arrayBuffer()));
  return true;
}

/** One half of the Mega Evolution sound, cut from its video (needs `yt-dlp` the first time). */
function cutMegaSound(effect: string, cut: string): string {
  const recording = join(VIDEO_DIR, `${MEGA_VIDEO_ID}.webm`);
  if (!existsSync(recording)) {
    execFileSync(
      "yt-dlp",
      ["-f", "bestaudio[ext=webm]", "-o", recording, `https://youtu.be/${MEGA_VIDEO_ID}`],
      { stdio: "inherit" },
    );
  }
  const file = join(VIDEO_DIR, `${effect}.wav`);
  execFileSync("ffmpeg", [
    ...["-hide_banner", "-loglevel", "error", "-y", "-i", recording],
    ...["-filter_complex", cut, "-map", "[out]", file],
  ]);
  return file;
}

async function inBatches<T>(items: readonly T[], task: (item: T) => Promise<void>): Promise<void> {
  for (let index = 0; index < items.length; index += DOWNLOAD_CONCURRENCY) {
    await Promise.all(items.slice(index, index + DOWNLOAD_CONCURRENCY).map(task));
  }
}

/** Raw cache file name of a PokeRogue sound (names carry spaces). */
function rawFileOf(resourceName: string): string {
  return join(RAW_DIR, "battle_anims", resourceName);
}

/** PokeRogue resolves an extension-less resource name to its `.m4a`, then its `.wav`. */
async function downloadMoveSound(resourceName: string): Promise<string | null> {
  const candidates =
    extname(resourceName) === "" ? [`${resourceName}.m4a`, `${resourceName}.wav`] : [resourceName];
  for (const candidate of candidates) {
    const url = `${POKEROGUE_URL}/audio/battle_anims/${encodeURIComponent(candidate)}`;
    if (await download(url, rawFileOf(candidate))) {
      return candidate;
    }
  }
  return null;
}

function soundEventsOf(anim: PokeRogueAnim | PokeRogueAnim[]): MoveSoundEvent[] {
  // Some moves ship one variant per side (player / opponent): the first one is the player's.
  const variant = Array.isArray(anim) ? anim[0] : anim;
  const events: MoveSoundEvent[] = [];
  for (const [frame, frameEvents] of Object.entries(variant?.frameTimedEvents ?? {})) {
    for (const event of frameEvents) {
      if (event.eventType === "AnimTimedSoundEvent" && event.resourceName !== "") {
        events.push([
          Number(frame) * POKEROGUE_FRAME_MS,
          `move:${event.resourceName}`,
          event.volume / 100,
          event.pitch / 100,
        ]);
      }
    }
  }
  return events.sort((a, b) => a[0] - b[0]);
}

/**
 * Encoding by sound family. Move sounds are 8-bit 12 kHz sources: more than 24 kHz / 48 kbps buys
 * nothing. Hits and cries are full-band recordings of the games: kept at 44.1 kHz, or they come out
 * muffled (the first playtest heard Dracaufeu's cry as not quite his own).
 */
function encodingOf(soundId: string): { sampleRate: string; bitrate: string } {
  return soundId.startsWith("move:")
    ? { sampleRate: "24000", bitrate: "48k" }
    : { sampleRate: "44100", bitrate: "96k" };
}

/** A sound's length in ms, rounded up — what the runtime waits on before moving on. */
function durationMs(file: string): number {
  const output = spawnSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file],
    { encoding: "utf8" },
  ).stdout;
  return Math.ceil(Number(output) * 1000);
}

interface Levels {
  mean: number;
  peak: number;
}

function levelsOf(file: string): Levels {
  // volumedetect reports on stderr.
  const detection = spawnSync(
    "ffmpeg",
    ["-hide_banner", "-i", file, "-af", "volumedetect", "-f", "null", "-"],
    { encoding: "utf8" },
  ).stderr;
  const read = (name: string): number =>
    Number(new RegExp(`${name}_volume: (-?[\\d.]+) dB`).exec(detection)?.[1] ?? 0);
  return { mean: read("mean"), peak: read("max") };
}

function encodedFileOf(soundId: string, variant = ""): string {
  const { sampleRate, bitrate } = encodingOf(soundId);
  const name = soundId.replace(/[^a-zA-Z0-9-]/g, "_");
  return join(ENCODED_DIR, `${name}-${sampleRate}-${bitrate}${variant}.mp3`);
}

function encodeWith(
  sourceFile: string,
  soundId: string,
  filter: string,
  encodedFile: string,
): void {
  const { sampleRate, bitrate } = encodingOf(soundId);
  execFileSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-i",
      sourceFile,
      "-af",
      filter,
      "-ac",
      "1",
      "-ar",
      sampleRate,
      "-b:a",
      bitrate,
      "-codec:a",
      "libmp3lame",
      // No ffmpeg version in the file: the hash of a bundle must not change with it.
      "-fflags",
      "+bitexact",
      encodedFile,
    ],
    { stdio: "inherit" },
  );
}

function encode(sourceFile: string, soundId: string): string {
  const encodedFile = encodedFileOf(soundId);
  if (!existsSync(encodedFile)) {
    const gain = PEAK_TARGET_DB - levelsOf(sourceFile).peak;
    encodeWith(sourceFile, soundId, `volume=${gain.toFixed(2)}dB`, encodedFile);
  }
  return encodedFile;
}

/** A cry, raised when it comes out faint (see `FAINT_CRY_DB`). */
function encodeCry(sourceFile: string, soundId: string): string {
  const raisedFile = encodedFileOf(soundId, "-raised");
  if (existsSync(raisedFile)) {
    return raisedFile;
  }
  const encodedFile = encode(sourceFile, soundId);
  const { mean } = levelsOf(encodedFile);
  if (mean >= FAINT_CRY_DB) {
    return encodedFile;
  }
  const gain = RAISED_CRY_DB - mean + PEAK_TARGET_DB - levelsOf(sourceFile).peak;
  // `level=disabled`: by default the limiter brings its output back up to 0 dB.
  const limiter = `alimiter=limit=${LIMITER_CEILING_DB}dB:level=disabled`;
  encodeWith(sourceFile, soundId, `volume=${gain.toFixed(2)}dB,${limiter}`, raisedFile);
  console.log(`${soundId}: ${mean} dB raised to ${levelsOf(raisedFile).mean} dB`);
  return raisedFile;
}

async function main(): Promise<void> {
  for (const directory of [
    ANIMS_DIR,
    join(RAW_DIR, "battle_anims"),
    join(RAW_DIR, "se"),
    join(RAW_DIR, "ui"),
    VIDEO_DIR,
    INTERFACE_DIR,
    join(RAW_DIR, "cries"),
    ENCODED_DIR,
    BUNDLE_DIR,
  ]) {
    mkdirSync(directory, { recursive: true });
  }

  const moveIds = Object.keys(tacticalOverrides).sort();
  const moveEvents: Record<string, MoveSoundEvent[]> = {};
  const missingAnims: string[] = [];
  await inBatches(moveIds, async (moveId) => {
    const file = join(ANIMS_DIR, `${moveId}.json`);
    if (!(await download(`${POKEROGUE_URL}/battle-anims/${moveId}.json`, file))) {
      missingAnims.push(moveId);
      return;
    }
    const events = soundEventsOf(JSON.parse(readFileSync(file, "utf8")));
    if (events.length > 0) {
      moveEvents[moveId] = events;
    }
  });

  for (const [moveId, donorId] of Object.entries(MOVE_SOUND_BORROWS)) {
    const donorEvents = moveEvents[donorId];
    if (moveEvents[moveId] !== undefined || donorEvents === undefined) {
      throw new Error(
        `Sound borrow ${moveId} ← ${donorId}: the move has sounds, or the donor none`,
      );
    }
    moveEvents[moveId] = donorEvents;
  }

  const effectEvents: Record<string, MoveSoundEvent[]> = {};
  await inBatches(Object.entries(EFFECT_ANIMS), async ([effect, anim]) => {
    const file = join(ANIMS_DIR, `${anim}.json`);
    if (!(await download(`${POKEROGUE_URL}/battle-anims/${anim}.json`, file))) {
      throw new Error(`Effect animation not found in PokeRogue: ${anim}`);
    }
    effectEvents[effect] = soundEventsOf(JSON.parse(readFileSync(file, "utf8")));
  });

  // Sound id → its source file; ids are what the manifest and the runtime speak.
  const sources = new Map<string, string>();
  await inBatches(Object.entries(EFFECT_SOUNDS), async ([effect, file]) => {
    const raw = join(RAW_DIR, "se", file);
    if (!(await download(`${POKEROGUE_URL}/audio/se/${file}`, raw))) {
      throw new Error(`Effect sound not found in PokeRogue: ${file}`);
    }
    sources.set(`effect:${effect}`, raw);
    effectEvents[effect] = [[0, `effect:${effect}`, 1, 1]];
  });
  for (const [effect, cut] of Object.entries(MEGA_SOUND_CUTS)) {
    sources.set(`effect:${effect}`, cutMegaSound(effect, cut));
    const volume = effect === "mega-gather" ? MEGA_GATHER_VOLUME : 1;
    effectEvents[effect] = [[0, `effect:${effect}`, volume, 1]];
  }
  const soundIds = [
    ...new Set(
      [...Object.values(moveEvents), ...Object.values(effectEvents)]
        .flat()
        .map((event) => event[1])
        .filter((soundId) => soundId.startsWith("move:")),
    ),
  ];
  await inBatches(soundIds, async (soundId) => {
    const resourceName = soundId.slice("move:".length);
    const resolved = await downloadMoveSound(resourceName);
    if (resolved === null) {
      throw new Error(`Move sound not found in PokeRogue: ${resourceName}`);
    }
    sources.set(soundId, rawFileOf(resolved));
  });
  // The interface sounds ship apart, a small file each: a click in a menu must not fetch the whole
  // bundle, which only a battle needs.
  await inBatches(Object.entries(INTERFACE_SOURCES), async ([key, file]) => {
    const raw = join(RAW_DIR, "ui", file);
    if (!(await download(`${POKEROGUE_URL}/audio/ui/${file}`, raw))) {
      throw new Error(`Interface sound not found in PokeRogue: ${file}`);
    }
    copyFileSync(encode(raw, `ui:${key}`), join(INTERFACE_DIR, `${key}.mp3`));
  });
  await inBatches(Object.entries(HIT_SOURCES), async ([key, file]) => {
    const raw = join(RAW_DIR, "se", file);
    if (!(await download(`${POKEROGUE_URL}/audio/se/${file}`, raw))) {
      throw new Error(`Hit sound not found in PokeRogue: ${file}`);
    }
    sources.set(`hit:${key}`, raw);
  });
  await inBatches(Object.entries(ADVENTURE_SOUND_SOURCES), async ([soundId, { folder, path }]) => {
    const directory = join(CACHE_DIR, folder);
    mkdirSync(directory, { recursive: true });
    const raw = join(directory, basename(path));
    if (!(await download(`${POKEROGUE_URL}/audio/${path}`, raw))) {
      throw new Error(`Adventure sound not found in PokeRogue: ${path}`);
    }
    sources.set(soundId, raw);
  });
  const dexNumbers = new Map(
    (
      JSON.parse(readFileSync(REFERENCE_POKEMON_PATH, "utf8")) as {
        id: string;
        dexNumber: number;
      }[]
    ).map((pokemon) => [pokemon.id, pokemon.dexNumber]),
  );
  const missingCries: string[] = [];
  /** Sound id → key of the shipped file it goes to; `base` when absent. */
  const cryFiles = new Map<string, string>();
  // A form plays its species' cry (`cry-id.ts`), whether or not the base form is itself playable.
  const speciesIds = [...new Set(playablePokemon.map(({ id }) => getSpeciesId(id)))];
  await inBatches(speciesIds, async (id) => {
    const dexNumber = dexNumbers.get(id);
    const raw = join(RAW_DIR, "cries", `${id}.ogg`);
    if (dexNumber !== undefined && (await download(`${POKEAPI_CRIES_URL}/${dexNumber}.ogg`, raw))) {
      sources.set(`cry:${id}`, raw);
      cryFiles.set(`cry:${id}`, pokedexFileKey(dexNumber));
    } else {
      missingCries.push(id);
    }
  });
  const pokeapiIndexFile = join(RAW_DIR, "pokeapi-pokemon.json");
  if (!(await download(POKEAPI_INDEX_URL, pokeapiIndexFile))) {
    throw new Error(`PokeAPI index not found: ${POKEAPI_INDEX_URL}`);
  }
  const pokeapiNumbers = new Map(
    (
      JSON.parse(readFileSync(pokeapiIndexFile, "utf8")) as {
        results: { name: string; url: string }[];
      }
    ).results.map(({ name, url }) => [name, /(\d+)\/$/.exec(url)?.[1]]),
  );
  // A Mega without a cry of its own keeps its species': the same recording under its id.
  await inBatches(MEGA_DEFINITIONS, async ({ baseId, formId }) => {
    const speciesId = getSpeciesId(baseId);
    const dexNumber = dexNumbers.get(speciesId);
    const speciesCry = sources.get(`cry:${speciesId}`);
    if (dexNumber === undefined || speciesCry === undefined) {
      return;
    }
    const number = pokeapiNumbers.get(POKEAPI_NAMES[formId] ?? formId);
    const raw = join(RAW_DIR, "cries", `${formId}.ogg`);
    const hasOwnCry =
      number !== undefined && (await download(`${POKEAPI_CRIES_URL}/${number}.ogg`, raw));
    if (!hasOwnCry) {
      missingCries.push(formId);
    }
    sources.set(`cry:${formId}`, hasOwnCry ? raw : speciesCry);
    cryFiles.set(`cry:${formId}`, pokedexFileKey(dexNumber));
  });

  const chunksByFile = new Map<string, Buffer[]>();
  const sizes = new Map<string, number>();
  const sounds: Record<string, [offset: number, length: number, durationMs: number, file: string]> =
    {};
  for (const [soundId, sourceFile] of [...sources].sort(([a], [b]) => a.localeCompare(b))) {
    const cryFile = cryFiles.get(soundId);
    const file = cryFile ?? (soundId in ADVENTURE_SOUND_SOURCES ? ADVENTURE_FILE : BASE_FILE);
    const encodedFile =
      cryFile === undefined ? encode(sourceFile, soundId) : encodeCry(sourceFile, soundId);
    const bytes = readFileSync(encodedFile);
    const offset = sizes.get(file) ?? 0;
    sounds[soundId] = [offset, bytes.length, durationMs(encodedFile), file];
    chunksByFile.set(file, [...(chunksByFile.get(file) ?? []), bytes]);
    sizes.set(file, offset + bytes.length);
  }

  const moves = Object.fromEntries(
    Object.entries(moveEvents).sort(([a], [b]) => a.localeCompare(b)),
  );

  for (const stale of readdirSync(BUNDLE_DIR).filter((entry) => /^sounds-.*\.bin$/.test(entry))) {
    rmSync(join(BUNDLE_DIR, stale));
  }
  /** File key → content hash, which the runtime puts in the file's URL. */
  const files: Record<string, string> = {};
  for (const [file, chunks] of [...chunksByFile].sort(([a], [b]) => a.localeCompare(b))) {
    const bytes = Buffer.concat(chunks);
    writeFileSync(join(BUNDLE_DIR, `sounds-${file}.bin`), bytes);
    files[file] = contentHash(bytes);
  }
  const effects = Object.fromEntries(
    Object.entries(effectEvents).sort(([a], [b]) => a.localeCompare(b)),
  );
  writeFileSync(
    join(BUNDLE_DIR, "sounds-manifest.json"),
    `${JSON.stringify({ files, sounds, moves, effects })}\n`,
  );

  console.log(
    `${Object.keys(sounds).length} sounds (${[...sizes]
      .map(([file, size]) => `${file} ${(size / 1024 / 1024).toFixed(2)} MB`)
      .join(", ")}) — ` +
      `${Object.keys(moves).length}/${moveIds.length} moves with sounds` +
      (missingAnims.length > 0 ? `, no PokeRogue anim: ${missingAnims.sort().join(", ")}` : "") +
      (missingCries.length > 0 ? `, no PokeAPI cry: ${missingCries.sort().join(", ")}` : ""),
  );
}

await main();
