import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Position } from "@pokemon-tactic/core";
import {
  type DedicatedScene,
  gather,
  looped,
  picture,
  planted,
  raised,
  ringFacing,
  splash,
  stray,
  streak,
  swelling,
  UNTINTED,
} from "./babylon-effect-bricks.js";
import {
  directionRowForAngle,
  type EffectLayout,
  tileDistance,
} from "./babylon-move-effect-layouts.js";
import { type Particle, particle } from "./babylon-move-effect-particle.js";

/* Dedicated effects of blows struck in person: what each leaves on its target (plan 323). */

const DARK_TINT = new Color4(0.62, 0.45, 0.8, 1);
const GOLD_TINT = new Color4(1, 0.85, 0.4, 1);
const DUST_TINT = new Color4(0.93, 0.88, 0.8, 1);
const FROST_TINT = new Color4(0.6, 0.9, 1, 1);
const EMBER_TINT = new Color4(1, 0.55, 0.25, 1);
const VOLT_TINT = new Color4(1, 0.92, 0.3, 1);
const INSECT_TINT = new Color4(0.75, 1, 0.3, 1);
const CRACKED_TINT = new Color4(0.35, 0.2, 0.12, 1);
const CUDDLE_TINT = new Color4(1, 0.85, 0.93, 1);
const WATER_TINT = new Color4(0.3, 0.65, 1, 1);
const STEEL_TINT = new Color4(0.8, 0.86, 0.95, 1);
const DIVE_TINT = new Color4(0.35, 0.65, 1, 1);
const SKY_TINT = new Color4(0.75, 0.93, 1, 1);

/** On-screen angle of a blow, from the caster to the Pokémon it strikes. */
function blowAngle({ context, launch, target }: DedicatedScene): number {
  return context.screenAngle(launch, context.worldAt(target));
}

/** Whether a blow goes to the left on screen. */
function goesLeft(scene: DedicatedScene): boolean {
  return Math.cos(blowAngle(scene)) < 0;
}

/** Dust kicked along the ground all around a body's fall. */
function groundDust(scene: DedicatedScene, reach: number, scale: number): Particle[] {
  return splash("dust-cloud", raised(scene.context.groundAt(scene.origin), 0.12), {
    count: 9,
    reach,
    start: 0.35,
    lifeMs: 400,
    frameMs: 80,
    scale,
    tint: DUST_TINT,
  });
}

/** Sabotage: a dark swat from above, whose splinters fly off to one side. */
export function knockOffStrike(scene: DedicatedScene): Particle[] {
  const point = scene.context.worldAt(scene.origin);
  const mirrored = !goesLeft(scene);
  const side = mirrored ? 1 : -1;
  return [
    ...[0, 60].map((startMs, echo) =>
      picture("slap", raised(point, 0.15), startMs, {
        scale: (echo === 0 ? 1.15 : 0.9) * scene.strength,
        frameMs: 55,
        mirrored,
        tint: echo === 0 ? UNTINTED : DARK_TINT,
        inFront: true,
      }),
    ),
    ...[0, 1, 2, 3, 4].map((bit) =>
      particle(
        "shadow-puff",
        point,
        point.add(scene.context.screenOffset(side * (0.7 + bit * 0.16), stray(bit) * 0.35)),
        110,
        380,
        UNTINTED,
        { arc: 0.4, frameMs: 127, scale: 0.9, inFront: true },
      ),
    ),
  ];
}

/** Mâchouille: a full set of jaws, twice around the target, bigger than Morsure's. */
export function crunchStrike(scene: DedicatedScene): Particle[] {
  const point = scene.context.worldAt(scene.origin);
  const frameMs = 48;
  const biteMs = frameMs * 4;
  return [
    picture("jaws", point, 0, {
      row: directionRowForAngle(blowAngle(scene)),
      scale: 1.05 * scene.strength,
      frameMs,
      lifeMs: biteMs * 2,
      inFront: true,
    }),
    ...[1, 2].flatMap((bite) =>
      splash("shadow-puff", point, {
        count: 5,
        reach: 0.95,
        start: 0.45,
        lifeMs: 260,
        frameMs: 87,
        startMs: bite * biteMs - frameMs,
        scale: 0.7,
        seed: bite * 11,
        inFront: true,
      }),
    ),
  ];
}

/** Plaquage: the whole body comes down; the ground shakes and dust rolls out. */
export function bodySlamStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const ground = context.groundAt(origin);
  return [
    picture("hit-strong", context.worldAt(origin), 0, {
      scale: 0.95 * strength,
      // Its star only: the picture then turns into a plain disc that would hide the Pokémon.
      lifeMs: 200,
      inFront: true,
    }),
    ...[0, 110].map((startMs) =>
      picture("ring", ground, startMs, { scale: 1.1 * strength, squash: 0.5, tint: DUST_TINT }),
    ),
    ...groundDust(scene, 1.05 * strength, 0.75),
  ];
}

/** Close Combat: a hail of fists from every side, faster than the eye. */
export function closeCombatStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    [0, 0, 0],
    [-0.38, 0.22, 90],
    [0.36, -0.12, 180],
  ].map(([right = 0, up = 0, startMs = 0], flurry) =>
    picture("fist-barrage", point.add(context.screenOffset(right, up)), startMs, {
      scale: 0.85 * strength,
      frameMs: 36,
      mirrored: flurry === 1,
      inFront: true,
    }),
  );
}

/** Coup Bas: shadows rush in from behind, and the blow comes out of them. */
export function suckerPunchStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    ...gather("shadow-puff", point, {
      count: 10,
      radius: 1,
      everyMs: 8,
      lifeMs: 170,
      heldFrame: 0,
      scale: 1.1,
      inFront: true,
    }),
    picture("mark-punch", point, 110, {
      scale: 0.7 * strength,
      scaleTo: 2 * strength,
      lifeMs: 170,
      tint: DARK_TINT,
      inFront: true,
    }),
    picture("sucker-hit", point, 230, { scale: 1.15 * strength, frameMs: 60, inFront: true }),
  ];
}

/** Vive-Attaque: white streaks drawn along the run, and dust where it leaves. */
export function quickAttackCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, target } = scene;
  const start = context.worldAt(origin);
  const to = context.worldAt(target);
  // They start behind the runner and frame it: seen even when it only covers one tile.
  const from = Vector3.Lerp(start, to, -0.6 / Math.max(1, tileDistance(origin, target)));
  const across = context.screenAngle(start, to) + Math.PI / 2;
  const streaks = [-0.42, -0.14, 0.14, 0.42].map((aside, index) => {
    const lane = context.screenOffset(Math.cos(across) * aside, Math.sin(across) * aside + 0.1);
    return streak("beam-body", context, from.add(lane), to.add(lane), {
      startMs: index * 30,
      lifeMs: 340,
      travelMs: 130,
      scale: 0.16,
      scaleTo: 0.03,
      tint: new Color4(1, 1, 1, 0.9),
      // The outer ones pass in front of the runner, the inner ones behind it.
      inFront: Math.abs(aside) > 0.3,
    });
  });
  return { particles: [...streaks, ...groundDust(scene, 0.55, 0.3)], impactMs: 0 };
}

export function quickAttackStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("hit", point, 0, { scale: strength, frameMs: 40, inFront: true }),
    ...splash("ice-sparkle", point, {
      count: 6,
      reach: 0.8,
      start: 0.25,
      lifeMs: 280,
      frameMs: 40,
      scale: 1.1,
      inFront: true,
    }),
  ];
}

/** Tranche: a golden sweep, then two long bright cuts that cross the target from edge to edge. */
export function slashStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const point = context.worldAt(origin);
  const cuts = [1, -1].flatMap((slant, cut) => {
    const reach = 0.95 * strength;
    const from = point.add(context.screenOffset(-slant * reach, 0.7 * reach));
    const to = point.add(context.screenOffset(slant * reach, -0.7 * reach));
    const startMs = 80 + cut * 130;
    // A golden edge around a white heart, closing as it fades.
    return [
      { width: 0.6, tint: GOLD_TINT },
      { width: 0.28, tint: UNTINTED },
    ].map(({ width, tint }) =>
      streak("beam-body", context, from, to, {
        startMs,
        lifeMs: 300,
        travelMs: 70,
        scale: width,
        scaleTo: 0.01,
        tint,
        inFront: true,
      }),
    );
  });
  return [
    picture("crescent", point, 0, {
      scale: 1.7 * strength,
      angle: blowAngle(scene) + Math.PI / 2,
      frameMs: 45,
      inFront: true,
    }),
    ...cuts,
    ...splash("glint", point, {
      count: 4,
      reach: 0.9,
      start: 0.4,
      lifeMs: 280,
      startMs: 220,
      frameMs: 56,
      scale: 0.8,
      inFront: true,
    }),
  ];
}

/** Damoclès: a reckless crash, all light then all smoke. */
export function doubleEdgeStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const point = context.worldAt(origin);
  return [
    picture("shock-star", point, 0, { scale: 0.95 * strength, frameMs: 55, inFront: true }),
    ...[0, 90].map((startMs) =>
      picture("ring", point, startMs, { scale: 0.9 * strength, frameMs: 40, inFront: true }),
    ),
    ...splash("projectile-rock", point.add(new Vector3(0, 0.1, 0)), {
      count: 6,
      reach: 1.1,
      start: 0.3,
      lifeMs: 380,
      startMs: 100,
      arc: 0.55,
      variants: true,
      scale: 0.8,
      inFront: true,
    }),
  ];
}

/** A fist planted on the target, in the punch's element (Poing Glace, Poing Feu, Poing Éclair). */
function elementalFist({ context, origin, strength }: DedicatedScene, tint: Color4): Particle {
  return picture("mark-punch", context.worldAt(origin), 0, {
    scale: 0.8 * strength,
    scaleTo: 1.7 * strength,
    lifeMs: 170,
    tint,
    inFront: true,
  });
}

/** Poing Glace: the blow sprouts a star of ice, which holds a moment, then shatters. */
export function icePunchStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const point = context.worldAt(origin);
  const sproutMs = 90;
  const shatterMs = 380;
  const spikes = 7;
  return [
    elementalFist(scene, FROST_TINT),
    ...Array.from({ length: spikes }, (_, spike) => {
      const angle = (spike / spikes) * Math.PI * 2 + 0.3;
      const reach = (spike % 2 === 0 ? 0.62 : 0.42) * strength;
      const tip = point.add(context.screenOffset(Math.cos(angle) * reach, Math.sin(angle) * reach));
      return particle("projectile-ice", point, tip, sproutMs, shatterMs - sproutMs, UNTINTED, {
        travelMs: 80,
        scale: 0.65 * strength,
        inFront: true,
      });
    }),
    ...splash("status-frozen", point, {
      count: 10,
      reach: 1 * strength,
      start: 0.4,
      lifeMs: 320,
      startMs: shatterMs,
      arc: 0.35,
      variants: true,
      inFront: true,
    }),
  ];
}

/** Poing Feu: the blow bursts into flames that climb off the target. */
export function firePunchStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const point = context.worldAt(origin);
  return [
    elementalFist(scene, EMBER_TINT),
    picture("fire-burst", point, 90, { scale: 1.25 * strength, frameMs: 55, inFront: true }),
    ...[-0.35, 0.05, 0.38, -0.12, 0.22].map((side, flame) => {
      const foot = point.add(context.screenOffset(side * strength, -0.2));
      return particle(
        "projectile-fire",
        foot,
        raised(foot, 0.9 * strength),
        120 + flame * 50,
        360,
        UNTINTED,
        {
          scale: 1.2 * strength,
          scaleTo: 0.4,
          loop: looped("projectile-fire"),
          frameMs: 45,
          inFront: true,
        },
      );
    }),
  ];
}

/** Poing Éclair: the blow lets jagged arcs loose all around it, in three flickers. */
export function thunderPunchStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const point = context.worldAt(origin);
  return [
    elementalFist(scene, VOLT_TINT),
    ...[0, 1, 2].flatMap((flicker) =>
      [0, 1, 2, 3].map((arc) => {
        const angle = (arc / 4) * Math.PI * 2 + flicker * 0.55 + 0.4;
        const reach = (0.95 + 0.25 * stray(flicker * 4 + arc)) * strength;
        return streak(
          "crack",
          context,
          point,
          point.add(context.screenOffset(Math.cos(angle) * reach, Math.sin(angle) * reach)),
          {
            startMs: 90 + flicker * 90,
            lifeMs: 90,
            travelMs: 0,
            heldFrame: flicker === 1 ? 0 : 2,
            scale: 0.9 * strength,
            mirrored: arc % 2 === 0,
            inFront: true,
          },
        );
      }),
    ),
    picture("status-paralyzed", point, 330, {
      scale: 0.8 * strength,
      frameMs: 45,
      inFront: true,
    }),
  ];
}

/** Aéropique: too fast to see; only the pale strokes left in the air, crossing on the target. */
export function aerialAceStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const strokes = [
    [1.3, 0.8],
    [-1.3, 0.75],
    [1.45, -0.15],
  ] as const;
  return [
    ...strokes.map(([right, up], stroke) =>
      streak(
        "beam-body",
        context,
        point.add(context.screenOffset(right * strength, up * strength)),
        point.add(context.screenOffset(-right * strength, -up * strength)),
        {
          startMs: stroke * 90,
          lifeMs: 260,
          travelMs: 70,
          scale: 0.16,
          scaleTo: 0.02,
          tint: SKY_TINT,
          inFront: true,
        },
      ),
    ),
    picture("wind-cut", point, 200, { scale: 1.9 * strength, frameMs: 55, inFront: true }),
  ];
}

/** The tiles a dash crosses, its target's included. */
function crossedTiles({ origin, target, tiles }: DedicatedScene): readonly Position[] {
  const reach = tileDistance(origin, target);
  return tiles.filter((tile) => tileDistance(origin, tile) <= reach);
}

/** Cascade: a wave carries the caster, bursting on every tile it runs over. */
export function waterfallCast(scene: DedicatedScene): EffectLayout {
  const { context, origin } = scene;
  const crests = [origin, ...crossedTiles(scene)];
  return {
    particles: crests.flatMap((tile, index) =>
      [-0.25, 0.25].map((side, half) =>
        planted(
          "water-burst",
          context.groundAt(tile).add(context.screenOffset(side, 0)),
          index * 60 + half * 30,
          { scale: 1.2, frameMs: 45 },
        ),
      ),
    ),
    impactMs: 0,
  };
}

/** The wave stands up into a waterfall under the target. */
export function waterfallStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const ground = context.groundAt(origin);
  return [
    picture("water-column", raised(ground, 0.7), 0, {
      scale: 0.65 * strength,
      frameMs: 35,
      inFront: true,
    }),
    ...splash("water-drop", context.worldAt(origin), {
      count: 8,
      reach: 1,
      start: 0.3,
      lifeMs: 380,
      startMs: 120,
      arc: 0.6,
      scale: 0.5 * strength,
      // Past the strip's first picture, a ball as big as the Pokémon.
      loop: [1, 4],
      frameMs: 95,
      inFront: true,
    }),
  ];
}

/** Vitesse Extrême: the run breaks the sound barrier, ring after ring across its path. */
export function extremeSpeedCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, target } = scene;
  const from = context.worldAt(origin);
  const to = context.worldAt(target);
  const facing = ringFacing(context.screenAngle(from, to));
  const crossed = crossedTiles(scene);
  return {
    particles: [
      streak("beam-body", context, from, to, {
        startMs: 0,
        lifeMs: 420,
        travelMs: 120,
        scale: 0.4,
        scaleTo: 0.02,
        tint: new Color4(1, 1, 1, 0.75),
      }),
      ...crossed.map((tile, index) => {
        const point = context.worldAt(tile);
        return swelling("wave", point, point, 40 + index * 45, 300, [0.7, 2.6], {
          ...facing,
          loop: null,
          heldFrame: 8,
          tint: new Color4(1, 0.97, 0.8, 0.9),
        });
      }),
      ...groundDust(scene, 0.9, 0.55),
    ],
    impactMs: 0,
  };
}

export function extremeSpeedStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("hit-strong", point, 0, { scale: 1.1 * strength, lifeMs: 200, inFront: true }),
    ...splash("glint", point, {
      count: 6,
      reach: 1.1,
      start: 0.3,
      lifeMs: 300,
      frameMs: 60,
      scale: 0.8 * strength,
      inFront: true,
    }),
  ];
}

/** Bec Vrille: a drill of wind, its rings narrowing to the point that bites the target. */
export function drillPeckStrike(scene: DedicatedScene): Particle[] {
  const { context, launch, origin, strength } = scene;
  const point = context.worldAt(origin);
  const base = Vector3.Lerp(launch, point, 0.1);
  const angle = context.screenAngle(launch, point);
  const facing = ringFacing(angle);
  const turns = 9;
  return [
    ...Array.from({ length: turns }, (_, turn) =>
      swelling("wave", base, point, turn * 45, 190, [1.7 * strength, 0.25], {
        ...facing,
        loop: null,
        heldFrame: 8,
        tint: turn % 2 === 0 ? UNTINTED : SKY_TINT,
        inFront: true,
      }),
    ),
    ...[0, 1, 2].map((stab) =>
      picture("mark-jab", point, 110 + stab * 130, {
        row: directionRowForAngle(angle),
        scale: 1.1 * strength,
        frameMs: 35,
        inFront: true,
      }),
    ),
    ...splash("feather", point, {
      count: 5,
      reach: 0.8,
      start: 0.2,
      lifeMs: 420,
      startMs: 200,
      arc: 0.3,
      frameMs: 70,
      scale: 0.8,
      inFront: true,
    }),
  ];
}

/** Demi-Tour: in and straight back out, a green stroke each way through a burst of stars. */
export function uTurnStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const point = context.worldAt(origin);
  const angle = blowAngle(scene);
  const along = context.screenOffset(Math.cos(angle) * 1.1, Math.sin(angle) * 1.1);
  const across = context.screenOffset(-Math.sin(angle) * 0.22, Math.cos(angle) * 0.22);
  const behind = point.subtract(along);
  const beyond = point.add(along);
  const stroke = (from: Vector3, to: Vector3, startMs: number): Particle =>
    streak("beam-body", context, from, to, {
      startMs,
      lifeMs: 320,
      travelMs: 110,
      scale: 0.28,
      scaleTo: 0.02,
      tint: INSECT_TINT,
      inFront: true,
    });
  return [
    stroke(behind.add(across), beyond.add(across), 0),
    picture("turn-hit", point, 40, {
      scale: 1.2 * strength,
      frameMs: 36,
      inFront: true,
    }),
    stroke(beyond.subtract(across), behind.subtract(across), 210),
    picture("ring", point, 210, { scale: 1.1 * strength, tint: INSECT_TINT, inFront: true }),
  ];
}

/** Big Splash: a wrestler's drop, whose weight cracks the ground open all around the target. */
export function bodyPressStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const ground = context.groundAt(origin);
  const cracks = 7;
  return [
    ...Array.from({ length: cracks }, (_, index) => {
      const angle = (index / cracks) * Math.PI * 2 + 0.2 * stray(index);
      const out = new Vector3(Math.cos(angle), 0, Math.sin(angle)).scaleInPlace(1.1 * strength);
      return streak("crack", context, ground, ground.add(out), {
        startMs: 0,
        lifeMs: 620,
        travelMs: 90,
        heldFrame: 0,
        scale: 0.8,
        mirrored: index % 2 === 0,
        tint: CRACKED_TINT,
      });
    }),
    ...[0, 120, 240].map((startMs) =>
      picture("ring", ground, startMs, { scale: 1.5 * strength, squash: 0.5, tint: EMBER_TINT }),
    ),
    // Its stars only, not the crumbs they leave.
    picture("crush-hit", point, 0, {
      scale: 1.05 * strength,
      frameMs: 34,
      lifeMs: 340,
      inFront: true,
    }),
    ...splash("projectile-rock", ground, {
      count: 7,
      reach: 1.2,
      start: 0.55,
      lifeMs: 420,
      arc: 0.5,
      scale: 0.75,
      variants: true,
      tint: CRACKED_TINT,
      inFront: true,
    }),
  ];
}

/** Câlinerie: a cartoon brawl, all dust and knocks, with hearts flying out of it. */
export function playRoughStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    ...[0, 140, 280].flatMap((startMs, bout) => [
      ...splash("puff", point, {
        count: 5,
        reach: 0.6,
        start: 0.25,
        lifeMs: 300,
        startMs,
        frameMs: 43,
        scale: 0.6 * strength,
        tint: CUDDLE_TINT,
        seed: bout * 9,
        inFront: true,
      }),
      picture(
        "hit",
        point.add(context.screenOffset(stray(bout) * 0.45, stray(bout + 5) * 0.3)),
        startMs + 40,
        { scale: 0.8 * strength, frameMs: 34, inFront: true },
      ),
    ]),
    picture("hearts", raised(point, 0.35), 60, {
      scale: 1.3 * strength,
      frameMs: 45,
      inFront: true,
    }),
  ];
}

/** Aqua-Brèche: a blade of water swung through the target, that breaks into spray behind it. */
export function liquidationStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const point = context.worldAt(origin);
  const angle = blowAngle(scene);
  return [
    ...[0, 70].map((startMs, echo) =>
      picture("wide-slash", point, startMs, {
        scale: (echo === 0 ? 1.3 : 0.9) * strength,
        row: directionRowForAngle(angle),
        frameMs: 50,
        tint: echo === 0 ? WATER_TINT : FROST_TINT,
        inFront: true,
      }),
    ),
    ...[0, 100].map((startMs) =>
      picture("ring", context.groundAt(origin), startMs, {
        scale: 1.2 * strength,
        squash: 0.5,
        tint: WATER_TINT,
      }),
    ),
    // The spray only flies onwards, past the target.
    ...Array.from({ length: 9 }, (_, drop) => {
      const heading = angle + stray(drop) * 0.7;
      const reach = (0.8 + 0.25 * stray(drop + 9)) * 1.3;
      const end = point.add(
        context.screenOffset(Math.cos(heading) * reach, Math.sin(heading) * reach),
      );
      return particle("water-drop", point, end, 90 + (drop % 3) * 35, 380, UNTINTED, {
        arc: 0.35,
        scale: 0.55 * strength,
        // Past the strip's first picture, a ball as big as the Pokémon.
        loop: [1, 4],
        frameMs: 95,
        inFront: true,
      });
    }),
  ];
}

/** Tête de Fer: a hard white flash of steel, and the ringing it leaves. */
export function ironHeadStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("iron-hit", point, 0, { scale: 1.15 * strength, frameMs: 42, inFront: true }),
    ...[0, 110, 220].map((startMs, echo) =>
      picture("ring", point, startMs, {
        scale: (1.3 - echo * 0.25) * strength,
        frameMs: 38,
        tint: STEEL_TINT,
        inFront: true,
      }),
    ),
    ...splash("glint", point, {
      count: 5,
      reach: 1,
      start: 0.3,
      lifeMs: 300,
      frameMs: 60,
      scale: 0.9,
      inFront: true,
    }),
  ];
}

/** Boutefeu: the runner sets every tile it crosses ablaze. */
export function flareBlitzCast(scene: DedicatedScene): EffectLayout {
  const { context, origin } = scene;
  const crests = [origin, ...crossedTiles(scene)];
  return {
    particles: crests.flatMap((tile, index) =>
      [-0.28, 0, 0.28].map((side, tongue) =>
        planted(
          "eruption-flame",
          context.groundAt(tile).add(context.screenOffset(side, 0)),
          index * 60 + tongue * 25,
          {
            scale: 1.15 - Math.abs(side),
            frameMs: 45,
            lifeMs: 460,
            loop: looped("eruption-flame"),
          },
        ),
      ),
    ),
    impactMs: 0,
  };
}

export function flareBlitzStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    // Its blaze only: the embers it ends on are lost at this size.
    picture("flare-hit", point, 0, {
      scale: 1.15 * strength,
      frameMs: 50,
      lifeMs: 350,
      inFront: true,
    }),
    ...splash("projectile-fire", point, {
      count: 9,
      reach: 1.25,
      start: 0.3,
      lifeMs: 420,
      startMs: 90,
      arc: 0.4,
      loop: looped("projectile-fire"),
      scale: strength,
      scaleTo: 0.4,
      inFront: true,
    }),
  ];
}

/** Rapace: a blue blaze shaped like a diving bird goes ahead of the runner. */
export function braveBirdCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, target } = scene;
  const from = context.worldAt(origin);
  const to = context.worldAt(target);
  const row = directionRowForAngle(context.screenAngle(from, to));
  const diveMs = 130 + 60 * tileDistance(origin, target);
  return {
    particles: [
      ...[0, 45, 90].map((startMs, echo) =>
        swelling("bird-flare", from, to, startMs, diveMs, [1.1, 1.9 - echo * 0.35], {
          row,
          frameMs: 40,
          tint: echo === 0 ? SKY_TINT : DIVE_TINT,
          inFront: echo === 0,
        }),
      ),
      ...groundDust(scene, 0.7, 0.4),
    ],
    impactMs: 0,
  };
}

export function braveBirdStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("star-burst", point, 0, { scale: 1.3 * strength, frameMs: 60, inFront: true }),
    picture("ring", point, 0, { scale: 1.3 * strength, tint: DIVE_TINT, inFront: true }),
    ...splash("feather", point, {
      count: 7,
      reach: 1.1,
      start: 0.3,
      lifeMs: 480,
      arc: 0.45,
      scale: 0.9,
      inFront: true,
    }),
  ];
}
