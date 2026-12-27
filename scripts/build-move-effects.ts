/**
 * Move-effect sheet build (plan 234, VFX lot 2a).
 *
 * Downloads the PMD Origins particles the generic move effects use (PMDCollab/RawAsset, no licence
 * of its own: rips of the Mystery Dungeon games) into `assets-src/effects/pmdo/` — gitignored
 * source/cache, like the per-Pokémon sprite folders — then packs them into ONE shipped sheet,
 * `packages/app/public/assets/effects/move-effects.png`, and writes its index as a generated module,
 * `packages/render-babylon/src/move-effect-atlas.ts`. One file added to the build, whatever the
 * number of effects (itch.io's 1000-file wall, decision-1138).
 *
 * The Mega Evolution's own strips are drawn by `mega-evolution-art.ts` and packed with the others; the
 * Mega sign it draws also goes to the icons shown beside the HP bars (`assets/ui/statuses/`).
 * The strips of `move-effect-art.ts`, `move-effect-art-familiars.ts` and `move-effect-art-standbys.ts`,
 * drawn by us, are packed with the others.
 *
 * A RawAsset particle strip is `<Name>.<Mode>.png`: square frames side by side, one row per
 * direction (`None` / `Dir1` = one row, `DirN` = N rows) — the frame size is the row height.
 *
 * Usage: pnpm build-move-effects (re-downloads only what is missing from the cache)
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";
import { contentHash } from "./content-hash.js";
import { drawMegaSignIcon, MEGA_EVOLUTION_STRIPS } from "./mega-evolution-art.js";
import { DRAWN_MOVE_STRIPS, type DrawnStrip } from "./move-effect-art.js";
import { DRAWN_FAMILIAR_STRIPS } from "./move-effect-art-familiars.js";
import { DRAWN_STANDBY_STRIPS } from "./move-effect-art-standbys.js";

const ROOT_DIR = resolve(import.meta.dirname, "..");
const CACHE_DIR = join(ROOT_DIR, "assets-src/effects/pmdo");
const SHEET_PATH = join(ROOT_DIR, "packages/app/public/assets/effects/move-effects.png");
/** As tall as the status icons it stands beside. */
/** Close to its size on screen: shrunk further, unfiltered, its rungs would break. */
const MEGA_ICON_SIZE = 18;
const MEGA_ICON_PATH = join(ROOT_DIR, "packages/app/public/assets/ui/statuses/icon-mega.png");
const ATLAS_MODULE_PATH = join(ROOT_DIR, "packages/render-babylon/src/move-effect-atlas.ts");
const RAW_ASSET_URL = "https://raw.githubusercontent.com/PMDCollab/RawAsset/master";
const SHEET_WIDTH = 2048;
const PADDING = 1;

/**
 * Beam parts (`Beam/<Name>/{Head,Body,Tail}.png`) are not square: their frame count comes from the
 * beam's BeamData.xml (`TotalFrames`), given here.
 */
const BEAM_FRAMES: Readonly<Record<string, number>> = {
  "beam-body": 14,
  "beam-head": 14,
  crack: 5,
  "lightning-body": 6,
  "lightning-head": 6,
};

/** Sheet entry key → RawAsset path. */
const SOURCES: Readonly<Record<string, string>> = {
  "beam-body": "Beam/Column_White/Body.png",
  "beam-head": "Beam/Column_White/Head.png",
  "mark-bite": "Particle/Bite.Dir8.png",
  "mark-slash": "Particle/Slash_RSE.None.png",
  "mark-claw": "Particle/Scratch.Dir1.png",
  "mark-jab": "Particle/Fury_Attack.Dir8.png",
  "wide-slash": "Particle/Wide_Slash.Dir8.png",
  "mark-punch": "Particle/Print_Fist.None.png",
  "mark-kick": "Particle/Print_Foot.None.png",
  "mark-chop": "Particle/Print_Hand.None.png",
  gust: "Particle/Gust_Wind.None.png",
  notes: "Particle/Music_Notes.None.png",
  cry: "Particle/Growl.Dir8.png",
  gaze: "Particle/Leer.None.png",
  screen: "Particle/Screen_RSE_Gray.None.png",
  hit: "Particle/Hit_Neutral.None.png",
  "hit-strong": "Particle/Hit_Super_Effective.None.png",
  orb: "Particle/Light_Ball_White.None.png",
  puff: "Particle/Puff_White.None.png",
  smoke: "Particle/Smoke_White.None.png",
  ring: "Particle/Circle_White_Out.None.png",
  wave: "Particle/Wave_Circle_White.Dir5.png",
  "stat-line": "Particle/Stat_White_Line.Dir1.png",
  "stat-ring": "Particle/Stat_White_Ring.None.png",
  sparkle: "Particle/Sparkle_RSE.None.png",
  "status-burned": "Particle/Burned.None.png",
  "status-poisoned": "Particle/Bubbles_Purple.None.png",
  "status-asleep": "Particle/Sleep_Z.None.png",
  "status-paralyzed": "Particle/Spark.None.png",
  "status-frozen": "Particle/Ice_Pieces.None.png",
  "status-confused": "Particle/Emote_Question.None.png",
  "status-infatuated": "Particle/Charm_Heart.None.png",
  shield: "Particle/Protect.None.png",
  "blocked-ring": "Particle/Circle_Small_Blue_In.None.png",
  "heal-sparkle": "Particle/Event_Gather_Sparkle.None.png",
  "projectile-fire": "Particle/Ember.None.png",
  "projectile-grass": "Particle/Razor_Leaf.None.png",
  "projectile-ice": "Particle/Ice_Ball.None.png",
  "projectile-ghost": "Particle/Shadow_Ball.None.png",
  "projectile-ground": "Particle/Mud_Shot_Ball.None.png",
  "projectile-steel": "Particle/Metal_Ball_Ranger.None.png",
  "projectile-dragon": "Particle/Dragon_Pulse_Ball.None.png",
  "projectile-rock": "Particle/Rock_Pieces.None.png",
  // The dedicated effects' own pictures (plan 319): Lance-Flammes, Tonnerre, Surf.
  "flame-jet": "Particle/Flamethrower_2.None.png",
  "lightning-body": "Beam/Lightning/Body.png",
  "lightning-head": "Beam/Lightning/Head.png",
  "shock-ball": "Particle/Shock_Wave.None.png",
  "shock-hit": "Particle/Charge_Beam_Hit.None.png",
  "water-column": "Particle/Water_Column_Ranger.None.png",
  "water-drop": "Particle/Hydro_Cannon.None.png",
  // Plan 323, first lot, with Lance-Flammes and Séisme done again.
  "fire-column": "Particle/Fire_Column_Ranger.None.png",
  "flame-lick": "Particle/Blast_Burn.None.png",
  crack: "Beam/Lightning_RSE/Body.png",
  boulder: "Particle/Rock_Wrecker_Boulder.None.png",
  "dust-cloud": "Particle/Wood_Hammer_Smoke.None.png",
  "ice-sparkle": "Particle/Ice_Shard_Hit_Sparkle.None.png",
  sword: "Particle/Swords_Dance.None.png",
  "psychic-crush": "Particle/Psycho_Shift_Hit.None.png",
  slap: "Particle/Knock_Off.Flip.png",
  "poison-ball": "Particle/Poison_Ball_Ranger.None.png",
  "poison-blob": "Particle/Acid_Purple.None.png",
  "shadow-puff": "Particle/Dark_Pulse_Particle.None.png",
  "shadow-burst": "Particle/Shadow_Force_Hit_Dark.None.png",
  "ring-in": "Particle/Circle_Thick_Red_In.None.png",
  plot: "Particle/Nasty_Plot.None.png",
  jaws: "Particle/Crunch.Dir8.png",
  "stone-shard": "Particle/Stone_Edge_Rock.None.png",
  "stealth-rock-back": "Particle/Stealth_Rock_Back.None.png",
  "stealth-rock-front": "Particle/Stealth_Rock_Front.None.png",
  "fist-barrage": "Particle/Close_Combat.None.png",
  // Second lot.
  "sucker-hit": "Particle/Sucker_Punch_Hit.None.png",
  "heal-mote": "Particle/Circle_Tiny_Yellow.None.png",
  "absorb-mote": "Particle/Absorb.None.png",
  "water-jet": "Particle/Hydro_Pump_RSE.Dir1.png",
  splash: "Particle/Dive.None.png",
  "air-cut": "Particle/Air_Slash_Slash.None.png",
  crescent: "Particle/Slash_Ranger.Dir1.png",
  "shock-star": "Particle/Rock_Climb_Hit.None.png",
  // Third lot, with Fatal-Foudre.
  eruption: "Particle/Earth_Power_Front.None.png",
  "eruption-flame": "Particle/Earth_Power_Eruption.None.png",
  "dragon-rings": "Particle/Dragon_Dance.None.png",
  "water-burst": "Particle/Aqua_Tail_Splash.None.png",
  "wind-cut": "Particle/Slash_Blue_RSE.None.png",
  "steel-burst": "Particle/Metal_Burst.None.png",
  shell: "Particle/Withdraw.Flip.png",
  "fire-burst": "Particle/Fire_Fang_Hit.None.png",
  "bolt-hit": "Particle/Discharge_Hit.None.png",
  "roost-back": "Particle/Roost_Back.None.png",
  "roost-front": "Particle/Roost_Front.None.png",
  feather: "Particle/Feather.Flip.png",
  "focus-ball": "Particle/Focus_Blast_Ball.Dir8.png",
  "focus-hit": "Particle/Focus_Blast_Hit.None.png",
  rage: "Particle/Rage.None.png",
  // Fourth lot.
  buzz: "Particle/Bug_Buzz.None.png",
  "shell-bits": "Particle/Rock_Smash_Front.None.png",
  spores: "Particle/Spores_RSE_Green.None.png",
  caltrop: "Particle/Spikes_RSE.Flip.png",
  glint: "Particle/Thief_Hit_Light.None.png",
  "weather-ball": "Particle/Weather_Ball.None.png",
  // Fifth lot.
  "bird-flare": "Particle/Brave_Bird.Dir8.png",
  hearts: "Particle/Captivate_Hearts.None.png",
  "crush-hit": "Particle/Crush_Grip_Hit.None.png",
  "dark-ring": "Particle/Dark_Pulse_Ranger.None.png",
  "dark-drops": "Particle/Dark_Pulse_Front.None.png",
  "energy-ball": "Particle/Energy_Ball.None.png",
  "energy-hit": "Particle/Energy_Ball_Hit.None.png",
  "flare-hit": "Particle/Flare_Blitz_Hit_Front.None.png",
  "iron-hit": "Particle/Iron_Head.None.png",
  "meteor-blast": "Particle/Draco_Meteor_Explosion.None.png",
  moon: "Particle/Moonlight_Moon.None.png",
  "turn-hit": "Particle/U_Turn_Hit.None.png",
  // Sixth lot.
  "ghost-face": "Particle/Curse.None.png",
  "ghost-wisp": "Particle/Grudge_Lights.None.png",
  spoon: "Particle/Kinesis_Spoon.None.png",
  apple: "Particle/Apple.None.png",
  bell: "Particle/Heal_Bell_Bell.None.png",
  "shadow-claw": "Particle/Shadow_Claw.None.png",
  "shadow-stars": "Particle/Shadow_Sneak_Hit.None.png",
  "iron-ripple": "Particle/Gyro_Ball_Hit.None.png",
  "whip-lash": "Particle/Power_Whip_Whip.None.png",
  "whip-hit": "Particle/Power_Whip_Hit_Front.None.png",
  "whip-flash": "Particle/Power_Whip_Hit_Back.None.png",
  lips: "Particle/Lovely_Kiss_Hit.None.png",
  heart: "Particle/Captivate_Heart.None.png",
  "grass-knot-back": "Particle/Grass_Knot_Back.None.png",
  "grass-knot-front": "Particle/Grass_Knot_Front.None.png",
  sun: "Particle/Drought_Orb.None.png",
  "sun-sparkle": "Particle/Moonlight_Sparkles.None.png",
  discharge: "Particle/Discharge.None.png",
  "leaf-swirl": "Particle/Leaf_Storm_Shoot.None.png",
  leaf: "Particle/Leaf_Storm_Leaf_Rotating.None.png",
  "leaf-hit": "Particle/Leaf_Storm_Hit.None.png",
  gem: "Particle/Ice_Ball.None.png",
  "water-ripple": "Particle/Aqua_Tail_Wave.None.png",
  // Seventh lot.
  "huge-fist": "Particle/Hammer_Arm_Fist.None.png",
  "rage-star": "Particle/Force_Palm_Hit.None.png",
  "zen-hit": "Particle/Zen_Headbutt_Hit.None.png",
  thread: "Particle/String_Shot_Ball.None.png",
  web: "Particle/String_Shot_Web.None.png",
  icicle: "Particle/Icicle_Spear.Dir8.png",
  aura: "Particle/Aura_Sphere.None.png",
  "aura-burst": "Particle/Aura_Sphere_Shoot.Dir8.png",
  // Ninth lot.
  "assurance-hit": "Particle/Assurance_Hit.None.png",
  "horn-star": "Particle/Megahorn_Front.None.png",
  "flame-wheel": "Particle/Flame_Wheel.None.png",
  "uproar-red": "Particle/Circle_Uproar_Red_Out.None.png",
  "uproar-yellow": "Particle/Circle_Uproar_Yellow_Out.None.png",
  "uproar-note": "Particle/Music_Notes_Uproar.None.png",
  "wrap-back": "Particle/Wrap_White_Back.None.png",
  "wrap-front": "Particle/Wrap_White_Front.None.png",
  "curl-shell": "Particle/Defense_Curl.None.png",
  think: "Particle/Nasty_Plot_Think.None.png",
  "wall-break": "Particle/Wall_Break.None.png",
  "head-smash": "Particle/Head_Smash_Front.None.png",
  clap: "Particle/Encore_Clap.None.png",
  "wisp-burst": "Particle/Will_O_Wisp.None.png",
  "confuse-ray": "Particle/Confuse_Ray.None.png",
  "tri-ball": "Particle/Tri_Attack.None.png",
  "tri-hit": "Particle/Tri_Attack_Hit.None.png",
  taunt: "Particle/Taunt.Flip.png",
  veins: "Particle/Taunt_Veins.None.png",
  seed: "Particle/Seed_RSE.None.png",
  "seed-blast": "Particle/Seed_Bomb_Blast.None.png",
  "seed-shot": "Particle/Bullet_Seed_Seed.None.png",
  "vine-star": "Particle/Vine_Whip_2.None.png",
  "wood-sticks": "Particle/Wood_Hammer_Sticks.None.png",
  "x-scissor": "Particle/X_Scissor.None.png",
  "pollen-ball": "Particle/Spore.None.png",
  // Tenth lot.
  "fang-set": "Particle/Fire_Fang_Fang.None.png",
  "poison-stabs": "Particle/Poison_Jab.None.png",
  "shadow-drops": "Particle/Shadow_Claw_Hit.None.png",
  "gleam-line": "Particle/Dragon_Pulse_Particle_Purple.Dir2.png",
  "bullet-fists": "Particle/Bullet_Punch.None.png",
  "ice-shard": "Particle/Ice_Shard_Pieces.None.png",
  "ice-crackle": "Particle/Ice_Fang_Hit.None.png",
  "dragon-star": "Particle/Dragon_Pulse_Charge.None.png",
  "jagged-ring": "Particle/Metal_Sound_Wave.Dir5.png",
  "aurora-ring": "Particle/Aurora_Beam_Custom.Dir8.png",
  volcano: "Particle/Eruption.None.png",
  "lava-rock": "Particle/Eruption_Rocks.None.png",
  "lava-burst": "Particle/Lava_Plume_Fire.None.png",
  "moon-dust": "Particle/Moonlight_Sparkles_2.None.png",
};

/**
 * Strips drawn in colour that the move's type should tint instead: turned to light greys here, so
 * the tint (a multiply) gives the type's colour rather than a muddy mix.
 */
const GREYED = new Set([
  "mark-slash",
  "mark-claw",
  "mark-jab",
  "mark-punch",
  "mark-kick",
  "mark-chop",
  "wide-slash",
  "ring-in",
  "boulder",
  "shell",
  "caltrop",
  "bird-flare",
  "moon",
  "whip-lash",
  "gem",
  "huge-fist",
  "wall-break",
  "wrap-back",
  "wrap-front",
  "jagged-ring",
  "gleam-line",
]);

/**
 * Greyed strips pale enough as drawn: brightened like the others, the moon would lose its craters
 * and the gem its facets.
 */
const KEPT_DARK = new Set(["moon", "gem"]);

/** Direction rows of a strip, from its RawAsset name: `.None` / `.Dir1` = 1, `.DirN` = N. */
function rowsOf(path: string): number {
  return Number(/\.Dir(\d+)\./.exec(path)?.[1] ?? 1);
}

interface Entry {
  key: string;
  /** The strip's PNG: its file in the cache, or its bytes when it is drawn here. */
  image: string | Buffer;
  width: number;
  height: number;
  rows: number;
  frames: number;
}

async function ensureCached(key: string, path: string): Promise<string> {
  const file = join(CACHE_DIR, `${key}.png`);
  if (existsSync(file)) {
    return file;
  }
  const url = `${RAW_ASSET_URL}/${path}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status}`);
  }
  writeFileSync(file, Buffer.from(await response.arrayBuffer()));
  return file;
}

function toPng({ pixels, width, height }: DrawnStrip): Promise<Buffer> {
  return sharp(pixels, { raw: { width, height, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

async function main(): Promise<void> {
  mkdirSync(CACHE_DIR, { recursive: true });
  const entries: Entry[] = [];
  for (const [key, path] of Object.entries(SOURCES)) {
    const file = await ensureCached(key, path);
    const metadata = await sharp(readFileSync(file)).metadata();
    if (metadata.width === undefined || metadata.height === undefined) {
      throw new Error(`Unreadable image: ${file}`);
    }
    const rows = rowsOf(path);
    // Square frames side by side, one row per direction — unless the strip says otherwise (beams).
    const frames = BEAM_FRAMES[key] ?? metadata.width / (metadata.height / rows);
    entries.push({
      key,
      image: file,
      width: metadata.width,
      height: metadata.height,
      rows,
      frames,
    });
  }
  for (const [key, draw] of Object.entries({
    ...DRAWN_MOVE_STRIPS,
    ...DRAWN_FAMILIAR_STRIPS,
    ...DRAWN_STANDBY_STRIPS,
    ...MEGA_EVOLUTION_STRIPS,
  })) {
    const strip = draw();
    const { width, height, frames } = strip;
    entries.push({ key, image: await toPng(strip), width, height, rows: 1, frames });
  }
  writeFileSync(MEGA_ICON_PATH, await toPng(drawMegaSignIcon(MEGA_ICON_SIZE)));

  // Shelf packing, tallest first: the sheet is small (a few hundred kB), no need for better.
  const placed: { entry: Entry; x: number; y: number }[] = [];
  let cursorX = 0;
  let cursorY = 0;
  let shelfHeight = 0;
  for (const entry of [...entries].sort((a, b) => b.height - a.height)) {
    if (entry.width > SHEET_WIDTH) {
      throw new Error(`${entry.key} is wider than the sheet (${entry.width}px)`);
    }
    if (cursorX + entry.width > SHEET_WIDTH) {
      cursorX = 0;
      cursorY += shelfHeight + PADDING;
      shelfHeight = 0;
    }
    placed.push({ entry, x: cursorX, y: cursorY });
    cursorX += entry.width + PADDING;
    shelfHeight = Math.max(shelfHeight, entry.height);
  }
  const sheetHeight = cursorY + shelfHeight;

  mkdirSync(join(SHEET_PATH, ".."), { recursive: true });
  const sheet = await sharp({
    create: {
      width: SHEET_WIDTH,
      height: sheetHeight,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(
      await Promise.all(
        placed.map(async ({ entry, x, y }) => ({
          input: GREYED.has(entry.key)
            ? await sharp(entry.image)
                .modulate({ saturation: 0, brightness: KEPT_DARK.has(entry.key) ? 1 : 1.6 })
                .png()
                .toBuffer()
            : entry.image,
          left: x,
          top: y,
        })),
      ),
    )
    .png({ compressionLevel: 9 })
    .toBuffer();
  writeFileSync(SHEET_PATH, sheet);

  const lines = placed
    .sort((a, b) => a.entry.key.localeCompare(b.entry.key))
    .map(({ entry, x, y }) => {
      const frameWidth = entry.width / entry.frames;
      const frameHeight = entry.height / entry.rows;
      return `  "${entry.key}": { x: ${x}, y: ${y}, frameWidth: ${frameWidth}, frameHeight: ${frameHeight}, frames: ${entry.frames}, rows: ${entry.rows} },`;
    });
  const module = `// Generated by scripts/build-move-effects.ts — do not edit (plan 234).

/** Where each effect strip sits in \`assets/effects/move-effects.png\`, in sheet pixels. */
export interface MoveEffectStrip {
  x: number;
  y: number;
  frameWidth: number;
  frameHeight: number;
  frames: number;
  /** One row per direction (PMD Dir8 order: Down, DownLeft, Left, UpLeft, Up, UpRight, Right, DownRight). */
  rows: number;
}

export const MOVE_EFFECT_SHEET_URL = "assets/effects/move-effects.png?v=${contentHash(sheet)}";
export const MOVE_EFFECT_SHEET_WIDTH = ${SHEET_WIDTH};
export const MOVE_EFFECT_SHEET_HEIGHT = ${sheetHeight};

export const MOVE_EFFECT_STRIPS = {
${lines.join("\n")}
} as const satisfies Record<string, MoveEffectStrip>;

export type MoveEffectStripKey = keyof typeof MOVE_EFFECT_STRIPS;
`;
  writeFileSync(ATLAS_MODULE_PATH, module);
  // Through the project formatter, so a rebuild never leaves a lint diff behind.
  execFileSync("pnpm", ["exec", "biome", "format", "--write", ATLAS_MODULE_PATH], {
    cwd: ROOT_DIR,
  });
  console.log(`move-effects.png ${SHEET_WIDTH}×${sheetHeight}, ${entries.length} strips`);
}

await main();
