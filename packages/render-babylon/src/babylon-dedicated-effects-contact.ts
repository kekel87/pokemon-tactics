import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Position } from "@pokemon-tactic/core";
import {
  type DedicatedScene,
  fall,
  gather,
  jet,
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
  WATER_DROP_FRAMES,
} from "./babylon-effect-bricks.js";
import {
  directionRowForAngle,
  type EffectLayout,
  pointAlong,
  tileDistance,
} from "./babylon-move-effect-layouts.js";
import { type Particle, particle } from "./babylon-move-effect-particle.js";

/* Dedicated effects of blows struck in person: what each leaves on its target (plan 323). */

const DARK_TINT = new Color4(0.62, 0.45, 0.8, 1);
const JAWS_TINT = new Color4(0.42, 0.3, 0.6, 1);
const GLOOM_TINT = new Color4(0.08, 0.02, 0.14, 0.5);
const BEAK_TINT = new Color4(1, 0.95, 0.8, 1);
const THREAD_TINT = new Color4(0.62, 0.5, 0.38, 1);
const SHADOW_TINT = new Color4(0.04, 0, 0.07, 0.9);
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
const SPROUT_TINT = new Color4(0.9, 1, 0.65, 1);
const LEAF_TINT = new Color4(0.6, 1, 0.3, 1);
const KISS_TINT = new Color4(1, 0.6, 0.8, 1);
const SKY_TINT = new Color4(0.75, 0.93, 1, 1);
const BRAWN_TINT = new Color4(1, 0.72, 0.55, 1);
const MIND_TINT = new Color4(1, 0.55, 0.85, 1);

/** On-screen angle of a blow, from the caster to the Pokémon it strikes. */
function blowAngle({ context, launch, target }: DedicatedScene): number {
  return context.screenAngle(launch, context.worldAt(target));
}

/** The same, tile to tile: a lunging caster's mouth can already be past its target. */
function approachAngle({ context, caster, target }: DedicatedScene): number {
  return context.screenAngle(context.worldAt(caster), context.worldAt(target));
}

/** Where a dash stops: on the Pokémon it strikes, however far it was aimed. */
function runEnd({ target, tiles }: DedicatedScene): Position {
  return tiles.at(-1) ?? target;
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

/** Sabotage: a dark swat swung from the caster's side, whose splinters fly off past the target. */
export function knockOffStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const point = context.worldAt(origin);
  const angle = approachAngle(scene);
  const goesLeft = Math.cos(angle) < 0;
  // The strip swings around its right-hand side, bulging left: its pivot must be the caster.
  const swing = goesLeft ? angle - Math.PI : angle;
  const drawnBack = point.subtract(
    context.screenOffset(Math.cos(angle) * 0.35, Math.sin(angle) * 0.35),
  );
  return [
    ...[0, 60].map((startMs, echo) =>
      particle("slap", drawnBack, point, startMs, 5 * 55, echo === 0 ? UNTINTED : DARK_TINT, {
        travelMs: 2 * 55,
        scale: (echo === 0 ? 1.1 : 0.85) * strength,
        frameMs: 55,
        mirrored: !goesLeft,
        angle: swing,
        inFront: true,
      }),
    ),
    ...[0, 1, 2, 3, 4].map((bit) => {
      const heading = angle + stray(bit) * 0.5;
      const reach = 0.6 + bit * 0.1;
      return particle(
        "shadow-puff",
        point,
        point.add(context.screenOffset(Math.cos(heading) * reach, Math.sin(heading) * reach)),
        110,
        380,
        UNTINTED,
        { arc: 0.35, frameMs: 127, scale: 0.9, inFront: true },
      );
    }),
  ];
}

/** Mâchouille: a full set of dark jaws, opened towards the target, snaps shut on it twice. */
export function crunchStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const point = context.worldAt(origin);
  const frameMs = 48;
  const biteMs = frameMs * 4;
  return [
    // A pool of darkness behind the teeth: they read on grass, and the bite reads as dark.
    swelling("orb", point, point, 0, biteMs * 2, [0.36 * strength, 0.3 * strength], {
      loop: null,
      heldFrame: 10,
      tint: GLOOM_TINT,
      inFront: true,
    }),
    picture("jaws", point, 0, {
      row: directionRowForAngle(approachAngle(scene)),
      scale: 0.95 * strength,
      frameMs,
      lifeMs: biteMs * 2,
      tint: JAWS_TINT,
      inFront: true,
    }),
    ...[1, 2].flatMap((bite) =>
      splash("shadow-puff", point, {
        count: 5,
        reach: 0.8,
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
      picture("ring", ground, startMs, { scale: 0.75 * strength, laid: true, tint: DUST_TINT }),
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
    picture("fire-burst", point, 90, { scale: 0.45 * strength, frameMs: 55, inFront: true }),
    ...[-0.28, 0.05, 0.3, -0.1, 0.17].map((side, flame) => {
      const foot = point.add(context.screenOffset(side * strength, -0.2));
      return particle(
        "projectile-fire",
        foot,
        raised(foot, 0.6 * strength),
        120 + flame * 50,
        360,
        UNTINTED,
        {
          scale: 0.8 * strength,
          scaleTo: 0.3,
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
      loop: WATER_DROP_FRAMES,
      frameMs: 95,
      inFront: true,
    }),
  ];
}

/** Vitesse Extrême: the run breaks the sound barrier, up to the Pokémon it strikes and no further. */
export function extremeSpeedCast(scene: DedicatedScene): EffectLayout {
  const { context, origin } = scene;
  const from = context.worldAt(origin);
  const end = runEnd(scene);
  const to = context.worldAt(end);
  const facing = ringFacing(context.screenAngle(from, to));
  const crossed = tileDistance(origin, end);
  return {
    particles: [
      streak("beam-body", context, from, to, {
        startMs: 0,
        lifeMs: 420,
        travelMs: 120,
        scale: 0.45,
        scaleTo: 0.02,
        tint: new Color4(1, 1, 1, 0.75),
        // Over the runner's afterimages, that hold the whole of its path.
        inFront: true,
      }),
      ...Array.from({ length: crossed }, (_, index) => {
        const point = Vector3.Lerp(from, to, (index + 0.5) / crossed);
        return swelling("wave", point, point, 40 + index * 45, 300, [0.5, 1.2], {
          ...facing,
          loop: null,
          heldFrame: 8,
          tint: new Color4(1, 0.97, 0.8, 0.9),
        });
      }),
      ...groundDust(scene, 0.6, 0.35),
    ],
    impactMs: 0,
  };
}

export function extremeSpeedStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("hit-strong", point, 0, { scale: 1.1 * strength, lifeMs: 200, inFront: true }),
    picture("ring", point, 0, { scale: 0.53 * strength, frameMs: 35, inFront: true }),
    ...splash("glint", point, {
      count: 6,
      reach: 0.7,
      start: 0.3,
      lifeMs: 300,
      frameMs: 60,
      scale: 0.6 * strength,
      inFront: true,
    }),
  ];
}

/**
 * Bec Vrille: a spinning drill bit that bores through the target. Its dark thread climbs from the
 * shank to the tip, turn after turn: that is what makes it spin.
 */
export function drillPeckStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const point = context.worldAt(origin);
  const angle = approachAngle(scene);
  const along = (distance: number): Vector3 =>
    point.add(context.screenOffset(Math.cos(angle) * distance, Math.sin(angle) * distance));
  const rings = 9;
  // Short enough to end before the next tile's: the line strikes two Pokémon at once.
  const gap = 0.085;
  const turns = 9;
  const turnMs = 50;
  // The tip starts at the target's skin and comes out on its other side.
  const tipAt = (atMs: number): number => 0.05 + 0.45 * Math.min(1, atMs / 270);
  const thread = (ring: number, turn: number): Particle => {
    const startMs = turn * turnMs;
    return particle(
      "orb",
      along(tipAt(startMs) - ring * gap),
      along(tipAt(startMs + turnMs) - ring * gap),
      startMs,
      turnMs,
      (ring + turn) % 3 === 0 ? THREAD_TINT : BEAK_TINT,
      {
        heldFrame: 10,
        scale: (0.03 + ring * 0.02) * strength,
        // Blades side by side, thin enough not to cover one another: nothing would order them.
        squash: 0.12 + 0.6 / (ring + 2),
        angle: pointAlong(angle),
        inFront: true,
      },
    );
  };
  return [
    ...Array.from({ length: turns * rings }, (_, index) =>
      thread(index % rings, Math.floor(index / rings)),
    ),
    ...[0, 130, 260].flatMap((delay, bite) =>
      splash("glint", point, {
        count: 3,
        reach: 0.55 * strength,
        start: 0.2,
        lifeMs: 200,
        startMs: 100 + delay,
        frameMs: 40,
        scale: 0.45 * strength,
        seed: bite * 7,
        inFront: true,
      }),
    ),
    picture("hit", point, 100, { scale: 0.8 * strength, frameMs: 40, inFront: true }),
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

/** Big Splash: a wrestler's drop, whose weight cracks the ground open under the target. */
export function bodyPressStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const ground = context.groundAt(origin);
  const cracks = 7;
  return [
    ...Array.from({ length: cracks }, (_, index) => {
      const angle = (index / cracks) * Math.PI * 2 + 0.2 * stray(index);
      const out = new Vector3(Math.cos(angle), 0, Math.sin(angle)).scaleInPlace(0.5 * strength);
      return streak("crack", context, ground, ground.add(out), {
        startMs: 0,
        lifeMs: 480,
        travelMs: 90,
        heldFrame: 0,
        scale: 0.45,
        mirrored: index % 2 === 0,
        tint: CRACKED_TINT,
      });
    }),
    ...[0, 120].map((startMs) =>
      picture("ring", ground, startMs, { scale: 0.4 * strength, laid: true, tint: EMBER_TINT }),
    ),
    // Its stars only, not the crumbs they leave.
    picture("crush-hit", point, 0, {
      scale: 0.5 * strength,
      frameMs: 34,
      lifeMs: 340,
      inFront: true,
    }),
    ...splash("projectile-rock", ground, {
      count: 6,
      reach: 0.55,
      start: 0.35,
      lifeMs: 380,
      arc: 0.35,
      scale: 0.5,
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

/** Aqua-Brèche: the caster rams its target behind a full blast of water, shot in its back. */
export function liquidationCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, target } = scene;
  const from = context.worldAt(origin);
  const to = context.worldAt(target);
  const angle = pointAlong(context.screenAngle(from, to));
  return {
    particles: [
      ...jet("water-jet", from, to, {
        shots: 12,
        everyMs: 18,
        flightMs: 130,
        scales: [0.7, 1.05],
        frameMs: 40,
        angle,
        inFront: true,
      }),
      picture("ring", context.groundAt(origin), 0, { scale: 0.45, laid: true, tint: WATER_TINT }),
    ],
    impactMs: 0,
  };
}

/** The blast bursts on the target: a crown of water, and drops falling back all around. */
export function liquidationStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const ground = context.groundAt(origin);
  const hitMs = 90;
  return [
    planted("splash", ground, hitMs, { scale: 0.75 * strength, frameMs: 55, inFront: true }),
    ...[0, 110].map((delay) =>
      picture("ring", ground, hitMs + delay, {
        scale: 0.5 * strength,
        laid: true,
        tint: WATER_TINT,
      }),
    ),
    ...splash("water-drop", context.worldAt(origin), {
      count: 7,
      reach: 0.75,
      start: 0.25,
      lifeMs: 360,
      startMs: hitMs + 30,
      arc: 0.5,
      scale: 0.45 * strength,
      loop: WATER_DROP_FRAMES,
      frameMs: 90,
      inFront: true,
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

/** Rapace: wings tucked in, the runner dives inside a blue aura, up to the Pokémon it strikes. */
export function braveBirdCast(scene: DedicatedScene): EffectLayout {
  const { context, origin } = scene;
  const from = context.worldAt(origin);
  const end = runEnd(scene);
  const to = context.worldAt(end);
  const row = directionRowForAngle(context.screenAngle(from, to));
  const diveMs = 90 + 40 * tileDistance(origin, end);
  return {
    particles: [
      streak("beam-body", context, from, to, {
        startMs: 30,
        lifeMs: diveMs + 120,
        travelMs: diveMs,
        scale: 0.18,
        scaleTo: 0.02,
        tint: DIVE_TINT,
      }),
      swelling("bird-flare", from, to, 0, diveMs, [0.8, 1.05], {
        row,
        frameMs: 40,
        tint: DIVE_TINT,
        inFront: true,
      }),
    ],
    impactMs: 0,
  };
}

export function braveBirdStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("hit-strong", point, 0, { scale: 1.1 * strength, lifeMs: 200, inFront: true }),
    ...[0, 80].map((startMs) =>
      picture("ring", point, startMs, {
        scale: 0.53 * strength,
        frameMs: 40,
        tint: DIVE_TINT,
        inFront: true,
      }),
    ),
  ];
}

/** The orb at its widest, a plain disc, lying on the ground: a pool of shadow. */
const SHADOW_POOL = { heldFrame: 10, loop: null, laid: true } as const;

/** Ombre Portée: the caster's shadow slips away along the ground, ahead of it, to the target. */
export function shadowSneakCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, target } = scene;
  const from = context.groundAt(origin);
  const to = context.groundAt(target);
  const slideMs = 110 + 60 * tileDistance(origin, target);
  return {
    particles: [0, 1, 2, 3, 4].map((echo) =>
      particle("orb", from, to, echo * 30, slideMs + 200 - echo * 30, SHADOW_TINT, {
        ...SHADOW_POOL,
        travelMs: slideMs,
        scale: 0.33 - echo * 0.05,
      }),
    ),
    impactMs: 0,
  };
}

/** The shadow opens under the target, and claws tear up out of it. */
export function shadowSneakStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const ground = context.groundAt(origin);
  const claw = { flipped: true, frameMs: 32, inFront: true };
  return [
    swelling("shadow-pool", ground, ground, 0, 420, [0.49 * strength, 0.31], {
      ...SHADOW_POOL,
      tint: SHADOW_TINT,
    }),
    picture("shadow-claw", raised(point, 0.25), 20, { ...claw, scale: 1.3 * strength }),
    picture("shadow-claw", raised(point, 0.3), 130, {
      ...claw,
      scale: 1.45 * strength,
      mirrored: true,
    }),
    picture("shadow-stars", point, 40, { scale: 1.1 * strength, frameMs: 24, inFront: true }),
  ];
}

/** Aqua-Jet: the runner tears along inside a corkscrew of water. */
export function aquaJetCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, target } = scene;
  const to = context.worldAt(target);
  // Level with the runner, already off when the water shows.
  const from = Vector3.Lerp(context.worldAt(origin), to, 0.3);
  const runMs = 180 + 60 * tileDistance(origin, target);
  const heading = context.screenAngle(from, to);
  const across = context.screenOffset(-Math.sin(heading), Math.cos(heading));
  const back = from.subtract(to);
  const drops = 22;
  return {
    particles: [
      ...jet("water-jet", from, to, {
        shots: 9,
        everyMs: 14,
        flightMs: runMs,
        scales: [1.2, 1.5],
        frameMs: 40,
        angle: pointAlong(heading),
      }),
      // The bow wave it pushes ahead of it.
      ...[0, 1].map((crest) =>
        swelling("water-burst", from, to, crest * 40, runMs, [1.3, 1.7], {
          frameMs: 30,
          angle: pointAlong(heading) + Math.PI,
          inFront: crest === 0,
        }),
      ),
      ...Array.from({ length: drops }, (_, drop) => {
        const side = drop % 2 === 0 ? 1 : -1;
        return particle("water-drop", from, to, drop * 9, runMs, UNTINTED, {
          track: (progress) => {
            const turn = Math.sin(progress * Math.PI * 4 + drop * 0.5) * side;
            return back.scale(1 - progress).addInPlace(across.scale(turn * 0.5));
          },
          loop: WATER_DROP_FRAMES,
          frameMs: 70,
          scale: 0.6,
          inFront: side > 0,
        });
      }),
      ...[origin, ...crossedTiles(scene)].map((tile, index) =>
        picture("water-ripple", context.groundAt(tile), index * 60, {
          scale: 1.2,
          frameMs: 50,
          inFront: true,
        }),
      ),
    ],
    impactMs: 0,
  };
}

export function aquaJetStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const ground = context.groundAt(origin);
  return [
    planted("splash", ground, 0, { scale: 1.2 * strength, frameMs: 45, inFront: true }),
    ...[0, 100].map((startMs) =>
      picture("water-ripple", ground, startMs, {
        scale: 1.6 * strength,
        frameMs: 45,
        inFront: true,
      }),
    ),
    ...splash("water-drop", context.worldAt(origin), {
      count: 9,
      reach: 1.1,
      start: 0.3,
      lifeMs: 340,
      arc: 0.5,
      scale: 0.55 * strength,
      loop: WATER_DROP_FRAMES,
      frameMs: 85,
      inFront: true,
    }),
  ];
}

/** Tacle Lourd: a mass of iron comes down on the target, and the shock rings along the ground. */
export function heavySlamStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const point = context.worldAt(origin);
  const ground = context.groundAt(origin);
  const landsAtMs = 120;
  const size = 2.6 * strength;
  return [
    fall("projectile-steel", point, {
      landsAtMs,
      fallMs: landsAtMs,
      height: 2.2,
      scale: size,
      inFront: true,
    }),
    // It stays a beat, squashed by its own weight.
    picture("projectile-steel", raised(point, -0.1), landsAtMs, {
      scale: size * 1.08,
      squash: 0.85,
      lifeMs: 130,
      inFront: true,
    }),
    ...[0, 90].map((delay) =>
      picture("ring", ground, landsAtMs + delay, {
        scale: 0.8 * strength,
        laid: true,
        frameMs: 42,
        tint: STEEL_TINT,
      }),
    ),
    picture("iron-ripple", point, landsAtMs + 60, {
      scale: strength,
      frameMs: 26,
      inFront: true,
    }),
    ...splash("dust-cloud", raised(ground, 0.12), {
      count: 8,
      reach: 1.1,
      start: 0.4,
      lifeMs: 400,
      startMs: landsAtMs,
      frameMs: 80,
      scale: 0.5,
      tint: DUST_TINT,
    }),
  ];
}

/** Mégafouet: a vine lashes round twice, and cracks on the target in a burst of green. */
export function powerWhipStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const lash = (startMs: number, scale: number, mirrored: boolean, tint: Color4): Particle =>
    picture("whip-lash", point, startMs, {
      scale: scale * strength,
      frameMs: 26,
      mirrored,
      tint,
      inFront: true,
    });
  const crackMs = 180;
  return [
    lash(0, 2, false, LEAF_TINT),
    lash(20, 1.7, false, UNTINTED),
    lash(110, 2.3, true, LEAF_TINT),
    lash(130, 2, true, UNTINTED),
    picture("whip-flash", point, crackMs, {
      scale: 0.8 * strength,
      heldFrame: 5,
      lifeMs: 60,
      inFront: true,
    }),
    picture("whip-hit", point, crackMs, { scale: 1.3 * strength, frameMs: 40, inFront: true }),
  ];
}

/** Vampibaiser: a big kiss, and a flutter of hearts. */
export function drainingKissStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const lips = { loop: null, heldFrame: 1, inFront: true };
  return [
    swelling("lips", point, point, 0, 90, [0.8, 3 * strength], lips),
    swelling("lips", point, point, 90, 260, [3 * strength, 2.5 * strength], lips),
    picture("ring", point, 260, { scale: strength, tint: KISS_TINT, inFront: true }),
    ...splash("heart", point, {
      count: 5,
      reach: 1.1,
      start: 0.6,
      rise: 0.45,
      lifeMs: 380,
      startMs: 200,
      frameMs: 60,
      scale: 1.1 * strength,
      inFront: true,
    }),
  ];
}

/** Its hearts carry the stolen life back to the caster. */
export function drainingKissReturn({ context, origin, target }: DedicatedScene): Particle[] {
  const from = context.worldAt(target);
  const to = context.worldAt(origin);
  const hearts = 7;
  const lifeMs = 340;
  const leavesMs = 220;
  return [
    ...Array.from({ length: hearts }, (_, heart) =>
      particle("heart", from, to, leavesMs + heart * 35, lifeMs, UNTINTED, {
        heldFrame: 3,
        scale: 1.2,
        scaleTo: 0.6,
        arc: 0.2 + (heart % 3) * 0.35,
        inFront: true,
      }),
    ),
    picture("ring", to, leavesMs + lifeMs + 60, { scale: 0.8, tint: KISS_TINT, inFront: true }),
  ];
}

/** Nœud Herbe: loops of grass tighten around the target's feet and trip it over. */
export function grassKnotStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const ground = context.groundAt(origin);
  const knot = { scale: 1.5 * strength, frameMs: 24 };
  const tripMs = 230;
  return [
    planted("grass-knot-back", ground, 0, { ...knot, behind: true }),
    planted("grass-knot-front", ground, 0, { ...knot, inFront: true }),
    ...[0, 70].map((startMs, loop) =>
      picture("whip-lash", raised(ground, 0.2 + loop * 0.15), startMs, {
        scale: 2.4 * strength,
        scaleTo: 1.2 * strength,
        squash: 0.5,
        frameMs: 28,
        mirrored: loop === 1,
        tint: loop === 0 ? SPROUT_TINT : LEAF_TINT,
        inFront: true,
      }),
    ),
    picture("hit", raised(ground, 0.3), tripMs, {
      scale: strength,
      frameMs: 45,
      tint: LEAF_TINT,
      inFront: true,
    }),
    ...splash("leaf", raised(ground, 0.2), {
      count: 8,
      reach: 0.95,
      start: 0.25,
      lifeMs: 380,
      startMs: tripMs,
      arc: 0.55,
      loop: looped("leaf"),
      frameMs: 40,
      inFront: true,
    }),
  ];
}

/** Triple Axel: one spinning kick of ice; the three blows each play it. */
export function tripleAxelStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    ...[
      { startMs: 0, scale: 2.1, tint: FROST_TINT },
      { startMs: 25, scale: 1.7, tint: UNTINTED },
    ].map(({ startMs, scale, tint }) =>
      picture("whip-lash", point, startMs, {
        scale: scale * strength,
        frameMs: 28,
        tint,
        inFront: true,
      }),
    ),
    picture("ring", point, 60, {
      scale: 1.2 * strength,
      squash: 0.4,
      frameMs: 34,
      tint: FROST_TINT,
      inFront: true,
    }),
    ...splash("status-frozen", point, {
      count: 9,
      reach: 1,
      start: 0.3,
      lifeMs: 320,
      startMs: 70,
      arc: 0.35,
      variants: true,
      scale: strength,
      inFront: true,
    }),
  ];
}

/** Eau Revoir: a somersault inside a hoop of water, that breaks over the target. */
export function flipTurnStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const ground = context.groundAt(origin);
  const flipMs = 260;
  const right = context.screenOffset(1, 0);
  const up = context.screenOffset(0, 1);
  const drops = 18;
  return [
    ...Array.from({ length: drops }, (_, drop) =>
      particle("water-drop", point, point, drop * 7, flipMs, UNTINTED, {
        track: (progress) => {
          const angle = Math.PI * (1 - 2.2 * progress);
          return right
            .scale(Math.cos(angle) * 0.85 * strength)
            .addInPlace(up.scale((Math.sin(angle) * 0.85 + 0.15) * strength));
        },
        loop: WATER_DROP_FRAMES,
        frameMs: 65,
        scale: (0.95 - drop * 0.035) * strength,
        inFront: true,
      }),
    ),
    planted("splash", ground, flipMs - 60, {
      scale: 1.3 * strength,
      frameMs: 45,
      inFront: true,
    }),
    ...[0, 100].map((delay) =>
      picture("water-ripple", ground, flipMs - 60 + delay, {
        scale: 1.7 * strength,
        frameMs: 45,
        inFront: true,
      }),
    ),
  ];
}

/** Surpuissance: the shock lifts the ground's rubble, then one huge fist blasts it all away. */
export function superpowerStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const ground = context.groundAt(origin);
  // On the second of its sounds.
  const fistMs = 750;
  const growMs = 110;
  const holdMs = 90;
  const fist = { heldFrame: 10, tint: BRAWN_TINT, inFront: true };
  return [
    picture("hit", point, 0, { scale: strength, frameMs: 40, inFront: true }),
    ...splash("projectile-rock", ground, {
      count: 10,
      reach: 0.7,
      start: 0.65,
      rise: 1.1,
      lifeMs: fistMs - 260,
      startMs: 60,
      scale: 0.9,
      variants: true,
    }),
    ...[0, 200, 400].map((delay) =>
      swelling("ring", ground, ground, delay, 340, [1.1, 0.4], {
        loop: null,
        heldFrame: 5,
        squash: 0.5,
        tint: EMBER_TINT,
      }),
    ),
    // In the fist's place, not over it: sprites of one depth overlap in no set order.
    picture("fist-barrage", point, fistMs, {
      heldFrame: 12,
      lifeMs: 180,
      scale: 1.25 * strength,
      inFront: true,
    }),
    swelling("huge-fist", point, point, fistMs - growMs - holdMs, growMs, [0.4, strength], fist),
    picture("huge-fist", point, fistMs - holdMs, { ...fist, lifeMs: holdMs, scale: strength }),
    picture("ring", ground, fistMs, {
      scale: 1.6 * strength,
      squash: 0.5,
      frameMs: 42,
      tint: EMBER_TINT,
    }),
    ...splash("projectile-rock", point, {
      count: 10,
      reach: 1.4,
      start: 0.5,
      rise: -0.4,
      lifeMs: 380,
      startMs: fistMs,
      arc: 0.4,
      scale: 0.9,
      variants: true,
      seed: 30,
      inFront: true,
    }),
  ];
}

/** Façade: a first knock that gives nothing away, then the real one, with all the anger held back. */
export function facadeStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  // On the second of its sounds.
  const angerMs = 340;
  return [
    picture("hit", point.add(context.screenOffset(-0.3, 0.15)), 0, {
      scale: 0.7,
      frameMs: 40,
      inFront: true,
    }),
    picture("rage-star", point, angerMs, {
      scale: 0.95 * strength,
      frameMs: 40,
      inFront: true,
    }),
    picture("ring", point, angerMs + 80, {
      scale: 1.4 * strength,
      frameMs: 36,
      tint: EMBER_TINT,
      inFront: true,
    }),
    ...splash("puff", point, {
      count: 7,
      reach: 1.1,
      start: 0.35,
      lifeMs: 320,
      startMs: angerMs + 60,
      frameMs: 46,
      scale: 0.5 * strength,
      tint: DUST_TINT,
      inFront: true,
    }),
  ];
}

/** Psykoud'Boul: the mind gathers to a point on the target, and bursts there in stars. */
export function zenHeadbuttStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const burstMs = 130;
  return [
    ...[0, 50].map((startMs) =>
      swelling("wave", point, point, startMs, burstMs, [2 * strength, 0.3], {
        loop: null,
        heldFrame: 8,
        tint: MIND_TINT,
        inFront: true,
      }),
    ),
    picture("zen-hit", point, burstMs, { scale: 1.35 * strength, frameMs: 34, inFront: true }),
    swelling("ring", point, point, burstMs + 40, 300, [0.4, 1.5 * strength], {
      loop: null,
      heldFrame: 5,
      tint: MIND_TINT,
      inFront: true,
    }),
  ];
}

/** Queue de Fer: a tail of steel swung down, that rings and sparks as metal does. */
export function ironTailStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const slamMs = 240;
  const segments = 16;
  return [
    ...Array.from({ length: segments }, (_, segment) =>
      particle("projectile-steel", point, point, segment * 6, slamMs + 30, UNTINTED, {
        travelMs: slamMs,
        track: (progress) => {
          const angle = Math.PI * (0.95 - 0.95 * progress);
          return context.screenOffset(
            Math.cos(angle) * 1.1 * strength,
            (Math.sin(angle) * 1.1 - 0.05) * strength,
          );
        },
        scale: (0.95 - segment * 0.045) * strength,
        inFront: true,
      }),
    ),
    picture("steel-burst", point, slamMs, { scale: 1.1 * strength, frameMs: 26, inFront: true }),
    ...[0, 90].map((delay) =>
      picture("ring", point, slamMs + delay, {
        scale: 1.1 * strength,
        frameMs: 36,
        tint: STEEL_TINT,
        inFront: true,
      }),
    ),
  ];
}
