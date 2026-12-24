import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import {
  type DedicatedScene,
  gather,
  picture,
  raised,
  splash,
  stray,
  UNTINTED,
} from "./babylon-effect-bricks.js";
import { directionRowForAngle, type EffectLayout } from "./babylon-move-effect-layouts.js";
import { type Particle, particle } from "./babylon-move-effect-particle.js";

/* Dedicated effects of blows struck in person: what each leaves on its target (plan 323). */

const DARK_TINT = new Color4(0.62, 0.45, 0.8, 1);
const GOLD_TINT = new Color4(1, 0.85, 0.4, 1);
const DUST_TINT = new Color4(0.93, 0.88, 0.8, 1);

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
  const from = context.worldAt(origin);
  const to = context.worldAt(target);
  const streaks = [-0.3, 0, 0.28].map((height, index) =>
    particle(
      "beam-body",
      raised(from, height),
      raised(to, height),
      index * 40,
      320,
      new Color4(1, 1, 1, 0.9),
      {
        travelMs: 130,
        stretched: true,
        angle: context.screenAngle(from, to) + Math.PI / 2,
        scale: 0.14,
        scaleTo: 0.03,
      },
    ),
  );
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

/** Tranche: one golden sweep, then the two cuts it leaves. */
export function slashStrike(scene: DedicatedScene): Particle[] {
  const point = scene.context.worldAt(scene.origin);
  return [
    picture("crescent", point, 0, {
      scale: 1.25 * scene.strength,
      angle: blowAngle(scene) + Math.PI / 2,
      frameMs: 45,
      inFront: true,
    }),
    ...[false, true].map((mirrored, cut) =>
      picture("air-cut", point, 90 + cut * 110, {
        scale: 1.25 * scene.strength,
        frameMs: 38,
        mirrored,
        tint: GOLD_TINT,
        inFront: true,
      }),
    ),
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
