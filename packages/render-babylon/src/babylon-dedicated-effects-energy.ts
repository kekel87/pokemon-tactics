import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { PokemonType } from "@pokemon-tactic/core";
import { BABYLON_MOVE_EFFECT_TILE_MS } from "./babylon-constants.js";
import {
  type DedicatedScene,
  farthestTile,
  gather,
  jet,
  looped,
  orbit,
  picture,
  raised,
  splash,
  stray,
  swelling,
  tileDelayMs,
  UNTINTED,
  untilSound,
} from "./babylon-effect-bricks.js";
import {
  directionRowForAngle,
  EFFECT_TINTS,
  type EffectLayout,
  flightMs,
  ORB_MIDDLE_FRAMES,
  pointAlong,
  tileDistance,
} from "./babylon-move-effect-layouts.js";
import { type Particle, particle, stripLifeMs } from "./babylon-move-effect-particle.js";
import { MOVE_EFFECT_STRIPS } from "./move-effect-atlas.js";

/* Dedicated effects of what a caster sends off: jets, rays, shots, waves, bolts (plans 319, 323). */

const ICE_TINT = new Color4(0.62, 0.92, 1, 1);
const ICE_CORE_TINT = new Color4(0.95, 1, 1, 1);
const SPARK_TINT = new Color4(1, 0.95, 0.35, 1);
const LEAF_TINT = new Color4(0.55, 1, 0.4, 1);

/** Lance-Flammes: a roaring cone of fire, then the whole line stays ablaze. */
export function flamethrowerCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, tiles } = scene;
  const end = farthestTile(scene);
  const reachMs = flightMs(tileDistance(origin, end));
  const tip = context.worldAt(end);
  const particles = [
    ...jet("flame-jet", launch, tip, {
      shots: 30,
      everyMs: 22,
      flightMs: reachMs,
      scales: [0.4, 1.5],
      spread: 0.28,
      frameMs: 35,
    }),
    // The white heart of the jet.
    ...jet("orb", launch, tip, {
      shots: 22,
      everyMs: 30,
      flightMs: reachMs * 0.7,
      scales: [0.1, 0.32],
      loop: ORB_MIDDLE_FRAMES,
      tint: new Color4(1, 0.93, 0.55, 1),
    }),
    ...tiles.flatMap((tile, index) =>
      [-1, 0, 1].map((side) =>
        picture(
          "flame-lick",
          context
            .groundAt(tile)
            .add(new Vector3(side * 0.28, 0.25, stray(index * 3 + side) * 0.25)),
          reachMs + tileDelayMs(scene, tile),
          { scale: 1.1, lifeMs: 620, loop: [1, 3], frameMs: 70 },
        ),
      ),
    ),
  ];
  return { particles, impactMs: reachMs };
}

export function flamethrowerStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return [
    picture("fire-column", raised(context.groundAt(origin), 0.75), 0, {
      scale: 0.5 * strength,
      frameMs: 70,
      inFront: true,
    }),
  ];
}

/** Laser Glace: a thin white ray, and ice growing out of the ground all along it. */
export function iceBeamCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, tiles } = scene;
  const end = farthestTile(scene);
  const tip = context.worldAt(end);
  const growMs = tileDistance(origin, end) * (BABYLON_MOVE_EFFECT_TILE_MS * 0.6);
  const lifeMs = growMs + 320;
  const ray = {
    travelMs: growMs,
    angle: pointAlong(context.screenAngle(launch, tip)),
    frameMs: 33,
  };
  const particles = [
    particle("beam-body", launch, tip, 0, lifeMs, ICE_TINT, {
      ...ray,
      scale: 0.24,
      loop: looped("beam-body"),
      stretched: true,
    }),
    particle("beam-body", launch, tip, 0, lifeMs, ICE_CORE_TINT, {
      ...ray,
      scale: 0.1,
      loop: looped("beam-body"),
      stretched: true,
      inFront: true,
    }),
    ...tiles.flatMap((tile, index) => {
      const startMs = growMs + tileDelayMs(scene, tile) / 2;
      return [-0.3, 0.05, 0.32].map((side, crystal) => {
        const foot = context
          .groundAt(tile)
          .add(new Vector3(side, 0, stray(index * 3 + crystal) * 0.3));
        const size = crystal === 1 ? 0.7 : 0.45;
        return particle("projectile-ice", foot, raised(foot, size * 0.45), startMs, 520, UNTINTED, {
          scale: 0.1,
          scaleTo: size,
          travelMs: 180,
        });
      });
    }),
    ...tiles.flatMap((tile, index) =>
      splash("ice-sparkle", context.worldAt(tile), {
        count: 4,
        reach: 0.55,
        rise: 0.3,
        lifeMs: 350,
        startMs: growMs + 120 + tileDelayMs(scene, tile) / 2,
        seed: index * 4,
        start: 0.3,
      }),
    ),
  ];
  return { particles, impactMs: growMs };
}

/** The struck Pokémon is caught in a block of ice, which shatters. */
export function iceBeamStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const frozenMs = 300;
  return [
    picture("projectile-ice", point, 0, {
      scale: 1.15 * strength,
      lifeMs: frozenMs,
      tint: new Color4(1, 1, 1, 0.8),
      inFront: true,
    }),
    ...splash("status-frozen", point, {
      count: 10,
      reach: 0.9,
      start: 0.25,
      lifeMs: 380,
      startMs: frozenMs,
      arc: 0.45,
      variants: true,
      scale: strength,
      inFront: true,
    }),
  ];
}

/** Hydrocanon: two surges of a solid column of water, one per sound. */
export function hydroPumpCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, tiles } = scene;
  const end = farthestTile(scene);
  const tip = context.worldAt(end);
  const reachMs = flightMs(tileDistance(origin, end)) * 0.8;
  const secondMs = untilSound(scene, 450, 260);
  const angle = pointAlong(context.screenAngle(launch, tip));
  const surge = (startMs: number, scale: number): Particle[] =>
    jet("water-jet", launch, tip, {
      shots: 16,
      everyMs: 18,
      flightMs: reachMs,
      startMs,
      scales: [scale * 0.7, scale],
      frameMs: 40,
      angle,
    });
  const particles = [
    ...surge(0, 0.8),
    ...surge(secondMs, 1.25),
    ...tiles.map((tile) =>
      picture("splash", raised(context.groundAt(tile), 0.45), secondMs + tileDelayMs(scene, tile), {
        scale: 0.65,
      }),
    ),
  ];
  return { particles, impactMs: secondMs + reachMs };
}

/** Surf, Hydrocanon: drops flung off the struck Pokémon. */
export function waterDropsStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return splash("water-drop", context.worldAt(origin), {
    count: 8,
    reach: 0.8,
    start: 0.3,
    lifeMs: 330,
    arc: 0.4,
    scale: 0.55 * strength,
    // Past the strip's first picture, a ball as big as the Pokémon.
    loop: [1, 4],
    frameMs: 82,
    inFront: true,
  });
}

/** Surf: columns of water rising tile after tile, away from the caster. */
export function surfCast(scene: DedicatedScene): EffectLayout {
  const { context, tiles } = scene;
  const particles = tiles.map((tile) =>
    picture("water-column", raised(context.groundAt(tile), 0.7), tileDelayMs(scene, tile), {
      scale: 0.55,
      frameMs: 40,
    }),
  );
  // The blow lands once the column stands up on the farthest tile.
  return { particles, impactMs: Math.max(0, ...tiles.map((t) => tileDelayMs(scene, t))) + 120 };
}

/** Tonnerre: a charge on the caster, then a bolt from the sky on each tile, with its sound. */
export function thunderboltCast(scene: DedicatedScene): EffectLayout {
  const { context, launch, tiles } = scene;
  const strikeMs = untilSound(scene, 700, 200);
  const bolts = tiles.flatMap((tile) => {
    const ground = context.groundAt(tile);
    // The bolt's rounded end is drawn in the lower half of its picture.
    const tip = raised(ground, 0.2);
    const startMs = strikeMs + tileDelayMs(scene, tile) / 5;
    const options = { scale: 0.8, inFront: true };
    return [
      particle(
        "lightning-body",
        raised(ground, 5),
        tip,
        startMs,
        stripLifeMs("lightning-body"),
        UNTINTED,
        { ...options, travelMs: 0, stretched: true },
      ),
      picture("lightning-head", tip, startMs, options),
    ];
  });
  const charge = swelling("shock-ball", launch, launch, 0, strikeMs, [0.2, 0.6], { inFront: true });
  return { particles: [charge, ...bolts], impactMs: strikeMs };
}

export function thunderboltStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return [
    picture("shock-hit", context.worldAt(origin), 0, {
      scale: 0.6 * strength,
      frameMs: 60,
      // Its sparks only: the picture then turns into a plain disc that would hide the Pokémon.
      lifeMs: 180,
      inFront: true,
    }),
  ];
}

/** Cage Éclair: thin rings of current sent one behind the other, that lock around the target. */
export function thunderWaveCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, target } = scene;
  const end = context.worldAt(target);
  const reachMs = Math.max(260, flightMs(tileDistance(origin, target)) * 1.4);
  const everyMs = 110;
  const facing = ringFacing(context.screenAngle(launch, end));
  const rings = Array.from({ length: 4 }, (_, ring) =>
    particle("wave", launch, end, ring * everyMs, reachMs, SPARK_TINT, {
      ...facing,
      scale: 0.5,
      scaleTo: 1.3,
      heldFrame: 8,
      inFront: true,
    }),
  );
  const lockedMs = reachMs + everyMs;
  const crackles = [0, 1, 2].map((round) =>
    picture("status-paralyzed", raised(end, stray(round) * 0.1), lockedMs + round * 170, {
      scale: 0.55,
      frameMs: 45,
      inFront: true,
    }),
  );
  return { particles: [...rings, ...crackles], impactMs: lockedMs };
}

/** The row of a Dir5 strip that faces a screen angle: its left half, turned over for the right. */
function ringFacing(angle: number): { row: number; mirrored: boolean } {
  const row = directionRowForAngle(angle);
  return row > 4 ? { row: 8 - row, mirrored: true } : { row, mirrored: false };
}

/** Ball'Ombre: darkness drawn into a ball, then a slow heavy shot trailing shreds of shadow. */
export function shadowBallCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, target } = scene;
  const flight = Math.max(280, flightMs(tileDistance(origin, target)) * 1.5);
  const hitMs = untilSound(scene, 1000, flight + 200);
  const leaveMs = hitMs - flight;
  const end = context.worldAt(target);
  const particles = [
    ...gather("shadow-puff", launch, {
      count: 12,
      radius: 0.9,
      everyMs: Math.max(1, (leaveMs - 200) / 12),
      lifeMs: 200,
      scale: 1,
    }),
    swelling("projectile-ghost", launch, launch, 0, leaveMs, [0.3, 1.35], { inFront: true }),
    ...jet("shadow-puff", launch, end, {
      shots: 14,
      everyMs: 20,
      startMs: leaveMs + 40,
      flightMs: flight * 1.3,
      scales: [1.5, 0.6],
      spread: 0.3,
    }),
    swelling("projectile-ghost", launch, end, leaveMs, flight, [1.35, 1.35], {
      frameMs: 35,
      inFront: true,
    }),
  ];
  return { particles, impactMs: hitMs };
}

export function shadowBallStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("projectile-ghost", point, 0, {
      scale: 1.35 * strength,
      scaleTo: 1.9 * strength,
      loop: looped("projectile-ghost"),
      frameMs: 35,
      lifeMs: 160,
      inFront: true,
    }),
    picture("shadow-burst", point, 120, { scale: strength, inFront: true }),
    ...splash("shadow-puff", point, {
      count: 10,
      reach: 1,
      lifeMs: 380,
      startMs: 100,
      frameMs: 127,
      scale: 1.5 * strength,
      inFront: true,
    }),
  ];
}

/** Psyko: nothing flies; the target is crushed inside rings of psychic force. */
export function psychicCast({ context, launch, target }: DedicatedScene): EffectLayout {
  const point = context.worldAt(target);
  const strip = MOVE_EFFECT_STRIPS["psychic-crush"];
  const frameMs = 40;
  const tint = EFFECT_TINTS[PokemonType.Psychic];
  const particles = [
    ...[0, 120].map((startMs) =>
      picture("ring", launch, startMs, { scale: 0.45, tint, inFront: true }),
    ),
    picture("psychic-crush", point, 160, { scale: 0.85, frameMs, inFront: true }),
    ...[0, 1, 2].map((ring) =>
      picture("ring-in", point, ring * 200, { scale: 0.95, frameMs, tint, inFront: true }),
    ),
  ];
  return { particles, impactMs: 160 + (strip.frames / 2) * frameMs };
}

/** Bombe Beurk: a fat bubble of poison lobbed high, that bursts over the whole blast. */
export function sludgeBombCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, target, tiles } = scene;
  const distance = tileDistance(origin, target);
  const landMs = untilSound(scene, 600, 320);
  const landing = context.worldAt(target);
  const particles = [
    particle("poison-ball", launch, landing, 0, landMs, UNTINTED, {
      scale: 0.5,
      scaleTo: 1.15,
      arc: 0.8 + distance / 3,
      loop: looped("poison-ball"),
      inFront: true,
    }),
    ...tiles.flatMap((tile, index) => {
      const ground = context.groundAt(tile);
      return [
        // Gobs thrown from the burst onto each tile it covers.
        ...[0, 1].map((gob) =>
          particle(
            "poison-blob",
            landing,
            ground.add(
              new Vector3(stray(index * 4 + gob) * 0.3, 0.1, stray(index * 4 + gob + 2) * 0.3),
            ),
            landMs,
            260 + gob * 60,
            UNTINTED,
            { arc: 0.7, loop: looped("poison-blob"), scale: 0.65 },
          ),
        ),
        ...splash("status-poisoned", ground, {
          count: 3,
          reach: 0.35,
          start: 0.25,
          rise: 0.55,
          scale: 0.75,
          lifeMs: 480,
          frameMs: 60,
          startMs: landMs + 260 + (index % 3) * 70,
          seed: index * 7,
        }),
      ];
    }),
  ];
  return { particles, impactMs: landMs };
}

export function sludgeBombStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return splash("poison-blob", context.worldAt(origin), {
    count: 5,
    reach: 0.85,
    start: 0.3,
    lifeMs: 340,
    arc: 0.5,
    loop: looped("poison-blob"),
    scale: 0.5 * strength,
    inFront: true,
  });
}

/** The five strokes of 大, in screen steps from its middle: the series' own fire glyph. */
const FIRE_GLYPH_ARMS: readonly (readonly [number, number])[] = [
  [0, 1.25],
  [-1.2, 0.35],
  [1.2, 0.35],
  [-0.95, -1],
  [0.95, -1],
];

/** Déflagration: a fireball that opens into the 大 of flames, standing over the blast. */
export function fireBlastCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, launch, target, tiles } = scene;
  const hitMs = flightMs(tileDistance(origin, target)) * 1.3;
  const center = raised(context.worldAt(target), 0.5);
  const armMs = 220;
  const holdMs = 420;
  const beads = 6;
  const particles = [
    swelling("projectile-fire", launch, center, 0, hitMs, [0.9, 2.1], {
      frameMs: 35,
      inFront: true,
    }),
    ...FIRE_GLYPH_ARMS.flatMap(([right, up]) =>
      Array.from({ length: beads }, (_, bead) => {
        const share = (bead + 1) / beads;
        return particle(
          "flame-jet",
          center,
          center.add(context.screenOffset(right * share, up * share)),
          hitMs,
          armMs + holdMs + bead * 20,
          UNTINTED,
          {
            travelMs: armMs * share,
            loop: looped("flame-jet"),
            frameMs: 45,
            scale: 0.95,
            scaleTo: 0.7,
            inFront: true,
          },
        );
      }),
    ),
    swelling("flame-jet", center, center, hitMs, armMs + holdMs, [1.5, 1], { inFront: true }),
    ...tiles.map((tile) =>
      picture("flame-lick", raised(context.groundAt(tile), 0.25), hitMs + 120, {
        scale: 1.4,
        lifeMs: 560,
        loop: [1, 3],
        frameMs: 70,
      }),
    ),
  ];
  return { particles, impactMs: hitMs };
}

export function fireBlastStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return [0, 1, 2].map((flame) =>
    picture(
      "blast-flame",
      context.worldAt(origin).add(new Vector3((flame - 1) * 0.3, 0.1, 0)),
      flame * 60,
      { scale: 0.9 * strength, frameMs: 40, inFront: true },
    ),
  );
}

/** Giga-Sangsue: green light wrings the target; its life then flows back (`gigaDrainReturn`). */
export function gigaDrainCast({ context, target }: DedicatedScene): EffectLayout {
  const point = context.worldAt(target);
  const wringMs = 540;
  const particles = [
    ...[0, 180, 360].map((startMs) =>
      picture("ring-in", point, startMs, {
        scale: 1.1,
        frameMs: 35,
        tint: LEAF_TINT,
        inFront: true,
      }),
    ),
    ...orbit("orb", point, {
      count: 6,
      radius: [0.75, 0.2],
      height: [-0.3, 0.35],
      turns: 1,
      lifeMs: wringMs,
      scale: 0.09,
      loop: ORB_MIDDLE_FRAMES,
      tint: LEAF_TINT,
    }),
  ];
  return { particles, impactMs: wringMs };
}

/** What a draining move takes, in three thick streams from its target to the caster. */
export function gigaDrainReturn({ context, origin, target }: DedicatedScene): Particle[] {
  const from = context.worldAt(target);
  const to = context.worldAt(origin);
  const count = 18;
  const everyMs = 28;
  const lifeMs = 420;
  const streams = Array.from({ length: count }, (_, mote) =>
    particle("orb", from, to, mote * everyMs, lifeMs, LEAF_TINT, {
      scale: 0.17,
      scaleTo: 0.08,
      arc: 0.15 + (mote % 3) * 0.45,
      loop: ORB_MIDDLE_FRAMES,
      inFront: true,
    }),
  );
  return [
    ...streams,
    ...[0, 200, 400].map((delay) =>
      picture("absorb-mote", to, lifeMs + delay, { scale: 1.3, frameMs: 30, inFront: true }),
    ),
  ];
}

/** Lame d'Air: a blade of wind leaves the caster and cuts across the three tiles before it. */
export function airSlashCast({ context, origin, launch, tiles }: DedicatedScene): EffectLayout {
  const start = context.worldAt(origin);
  const middle = tiles
    .reduce<Vector3>((sum, tile) => sum.addInPlace(context.worldAt(tile)), Vector3.Zero())
    .scaleInPlace(1 / Math.max(1, tiles.length));
  const end = tiles.length > 0 ? Vector3.Lerp(start, middle, 1.6) : start;
  const travelMs = 260;
  const strip = MOVE_EFFECT_STRIPS["wide-slash"];
  const row = directionRowForAngle(context.screenAngle(launch, end));
  const particles = [
    ...[0, 110].map((startMs) =>
      particle("wide-slash", start, end, startMs, travelMs, ICE_CORE_TINT, {
        row,
        scale: 0.6,
        scaleTo: 1.15,
        frameMs: travelMs / strip.frames,
        inFront: true,
      }),
    ),
    ...tiles.flatMap((tile, index) =>
      [false, true].map((mirrored, cut) =>
        picture("air-cut", context.worldAt(tile), 90 + index * 50 + cut * 130, {
          scale: 1.05,
          frameMs: 35,
          mirrored,
          inFront: true,
        }),
      ),
    ),
  ];
  return { particles, impactMs: 130 };
}
