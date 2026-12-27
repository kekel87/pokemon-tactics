import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { BABYLON_SPRITE_PIXELS_PER_UNIT } from "./babylon-constants.js";
import {
  approachAngle,
  crossedTiles,
  type DedicatedScene,
  jet,
  picture,
  planted,
  raised,
  ringFacing,
  splash,
  streak,
  swelling,
  UNTINTED,
} from "./babylon-effect-bricks.js";
import { type EffectLayout, pointAlong, tileDistance } from "./babylon-move-effect-layouts.js";
import { type Particle, particle } from "./babylon-move-effect-particle.js";
import { MOVE_EFFECT_STRIPS } from "./move-effect-atlas.js";

/* Dedicated effects of the familiar moves that strike by contact (plan 323, eleventh lot). */

const VENOM_TINT = new Color4(0.84, 0.5, 1, 1);
const FIST_TINT = new Color4(1, 0.72, 0.42, 1);
const STEEL_TINT = new Color4(0.8, 0.9, 1, 1);
const DUST_TINT = new Color4(0.93, 0.8, 0.62, 1);
const KNEE_TINT = new Color4(1, 0.62, 0.3, 0.9);

/** Croc de Mort: a rodent's four front teeth meet in the target, and chips fly. */
export function hyperFangStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const shutMs = 90;
  const jaw = (side: 1 | -1): Particle =>
    particle(
      "incisors",
      point.add(context.screenOffset(0, 0.75 * side)),
      point.add(context.screenOffset(0, 0.24 * side)),
      0,
      240,
      UNTINTED,
      { travelMs: shutMs, flipped: side < 0, scale: 0.46 * strength, inFront: true },
    );
  return [
    jaw(1),
    jaw(-1),
    ...splash("glint", point, {
      count: 6,
      reach: 0.7,
      start: 0.4,
      startMs: shutMs,
      lifeMs: 210,
      frameMs: 42,
      scale: 0.7 * strength,
      inFront: true,
    }),
  ];
}

/** Crochet Venin: two long fangs go in white, and turn purple with the venom they give. */
export function poisonFangStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const sinkMs = 90;
  return [
    particle("venom-fangs", raised(point, 0.7), raised(point, 0.12), 0, 340, UNTINTED, {
      travelMs: sinkMs,
      frameMs: 65,
      scale: 0.95 * strength,
      inFront: true,
    }),
    ...splash("poison-blob", raised(point, -0.1), {
      count: 4,
      reach: 0.65,
      start: 0.3,
      startMs: sinkMs + 40,
      lifeMs: 280,
      arc: 0.35,
      frameMs: 70,
      scale: 0.36 * strength,
      inFront: true,
    }),
    ...splash("status-poisoned", point, {
      count: 3,
      reach: 0.45,
      start: 0.25,
      rise: 0.5,
      startMs: sinkMs + 110,
      lifeMs: 280,
      frameMs: 45,
      scale: 0.6,
      tint: VENOM_TINT,
      inFront: true,
    }),
  ];
}

/** Combo-Griffe: one set of claws, then the other, before the first marks have gone. */
export function furySwipesStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [0, 1].map((paw) =>
    picture("fury-gash", point.add(context.screenOffset(paw === 0 ? 0.08 : -0.08, 0)), paw * 85, {
      scale: 0.66 * strength,
      frameMs: 26,
      mirrored: paw === 1,
      inFront: true,
    }),
  );
}

/** Coup Croix: both hands come down across each other, and the X they cut stays lit. */
export function crossChopStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const chopMs = 110;
  return [
    ...[1, -1].flatMap((side) => [
      particle(
        "palm",
        point.add(context.screenOffset(0.62 * side, 0.62)),
        point.add(context.screenOffset(-0.4 * side, -0.4)),
        0,
        chopMs + 30,
        UNTINTED,
        {
          travelMs: chopMs,
          angle: (side * -3 * Math.PI) / 4,
          mirrored: side < 0,
          scale: 0.5 * strength,
          inFront: true,
        },
      ),
      picture("chop-gash", point, chopMs - 40, {
        scale: 0.62 * strength,
        frameMs: 48,
        mirrored: side < 0,
        inFront: true,
      }),
    ]),
    picture("ring", point, chopMs + 20, {
      scale: 0.55 * strength,
      frameMs: 34,
      tint: FIST_TINT,
      inFront: true,
    }),
  ];
}

/** Bluff: two hands clap right in the target's face. */
export function fakeOutStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const face = raised(context.worldAt(origin), 0.12);
  const clapMs = 80;
  const beat = 12;
  return [
    ...[-1, 1].map((side) =>
      particle(
        "palm",
        face.add(context.screenOffset(0.85 * side, 0)),
        face.add(context.screenOffset(0.17 * side, 0)),
        0,
        250,
        UNTINTED,
        {
          travelMs: clapMs,
          // The fingers lean in over the clap.
          angle: side * 0.3,
          mirrored: side > 0,
          scale: 0.56 * strength,
          inFront: true,
        },
      ),
    ),
    ...Array.from({ length: beat }, (_, ray) => {
      const angle = (ray / beat) * Math.PI * 2;
      const at = (reach: number) =>
        face.add(context.screenOffset(Math.cos(angle) * reach, Math.sin(angle) * reach));
      return streak("beam-body", context, at(0.5), at(ray % 2 === 0 ? 1.05 : 0.85), {
        startMs: clapMs,
        lifeMs: 170,
        travelMs: 60,
        scale: 0.16 * strength,
        scaleTo: 0.02,
        tint: ray % 2 === 0 ? UNTINTED : new Color4(1, 0.9, 0.4, 1),
        inFront: true,
      });
    }),
  ];
}

/** Acrobatie: it swoops round the target from side to side, a touch at the end of every turn. */
export function acrobaticsStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const turnMs = 95;
  return [0, 1, 2].flatMap((turn) => {
    const side = turn % 2 === 0 ? 1 : -1;
    const startMs = turn * turnMs;
    return [
      picture("swoop", raised(point, 0.22 - turn * 0.18), startMs, {
        scale: 0.72 * strength,
        frameMs: 30,
        mirrored: side < 0,
        angle: side * (0.35 - turn * 0.3),
        inFront: true,
      }),
      picture(
        "glint",
        point.add(context.screenOffset(-0.35 * side, 0.1 - turn * 0.12)),
        startMs + turnMs,
        { scale: 0.95 * strength, frameMs: 34, inFront: true },
      ),
    ];
  });
}

/** Mach Punch: the fist breaks the sound barrier on its way, ring after ring. */
export function machPunchCast(scene: DedicatedScene): EffectLayout {
  const { context, origin } = scene;
  const end = crossedTiles(scene).at(-1) ?? origin;
  const from = context.worldAt(origin);
  const to = context.worldAt(end);
  const angle = context.screenAngle(from, to);
  const flight = 70 + 40 * tileDistance(origin, end);
  return {
    particles: [
      ...[-0.16, 0, 0.16].map((aside) => {
        const lane = context.screenOffset(-Math.sin(angle) * aside, Math.cos(angle) * aside);
        return streak("beam-body", context, from.add(lane), to.add(lane), {
          startMs: 0,
          lifeMs: 240,
          travelMs: flight,
          scale: aside === 0 ? 0.24 : 0.1,
          scaleTo: 0.02,
          tint: aside === 0 ? FIST_TINT : UNTINTED,
          inFront: true,
        });
      }),
      ...[0.35, 0.65].map((share, ring) => {
        const at = from.add(to.subtract(from).scaleInPlace(share));
        return swelling("wave", at, at, 20 + ring * 45, 230, [0.4, 1.05], {
          ...ringFacing(angle),
          loop: null,
          heldFrame: 8,
          tint: FIST_TINT,
          inFront: true,
        });
      }),
    ],
    impactMs: 0,
  };
}

export function machPunchStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    swelling("fist", point, point, 0, 190, [0.85 * strength, 0.62 * strength], {
      loop: null,
      heldFrame: 0,
      inFront: true,
    }),
    ...[0, 60].map((startMs, ring) =>
      picture("ring", point, startMs, {
        scale: (0.5 + ring * 0.12) * strength,
        frameMs: 28,
        tint: ring === 0 ? UNTINTED : FIST_TINT,
        inFront: true,
      }),
    ),
  ];
}

/** Double Volée: a pair of wings beats down over the target; each of its two blows is one beat. */
export function dualWingbeatStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const beatMs = 80;
  /** The wings held up, sweeping, then down: how far out, how high, and the lean of each. */
  const poses = [
    { out: 0.42, up: 0.55, lean: 0.85, startMs: 0, lifeMs: beatMs },
    { out: 0.55, up: 0.2, lean: 0.25, startMs: beatMs, lifeMs: 50 },
    { out: 0.42, up: -0.12, lean: -0.45, startMs: beatMs + 50, lifeMs: 120 },
  ];
  return [
    ...poses.flatMap(({ out, up, lean, startMs, lifeMs }) =>
      [-1, 1].map((side) =>
        picture("wing", point.add(context.screenOffset(out * side, up)), startMs, {
          lifeMs,
          angle: lean * side,
          mirrored: side < 0,
          scale: 0.5 * strength,
          inFront: true,
        }),
      ),
    ),
    ...splash("feather", point, {
      count: 5,
      reach: 0.75,
      start: 0.25,
      rise: -0.25,
      startMs: beatMs,
      lifeMs: 300,
      arc: 0.35,
      variants: true,
      scale: 0.5 * strength,
      inFront: true,
    }),
  ];
}

/** Éclats Glace: long splinters shot ahead of the caster, low and straight. */
export function iceShardCast(scene: DedicatedScene): EffectLayout {
  const { context, origin, target } = scene;
  const to = context.worldAt(crossedTiles(scene).at(-1) ?? target);
  // From just ahead of the caster, and faster than it: they stay in front of its run.
  const from = Vector3.Lerp(context.worldAt(origin), to, 0.35);
  return {
    particles: jet("frost-dart", from, to, {
      shots: 6,
      everyMs: 16,
      flightMs: 60 + 30 * tileDistance(origin, target),
      scales: [0.6, 0.85],
      spread: 0.32,
      angle: pointAlong(context.screenAngle(from, to)),
      inFront: true,
    }),
    impactMs: 0,
  };
}

export function iceShardStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const point = context.worldAt(origin);
  const spokes = 7;
  return [
    ...Array.from({ length: spokes }, (_, dart) => {
      const angle = (dart / spokes) * Math.PI * 2 + 0.3;
      const at = (reach: number) =>
        point.add(context.screenOffset(Math.cos(angle) * reach, Math.sin(angle) * reach));
      return particle("frost-dart", at(0.18), at(0.72), 0, 260, UNTINTED, {
        angle: pointAlong(angle),
        scale: 0.62 * strength,
        scaleTo: 0.3 * strength,
        inFront: true,
      });
    }),
    ...splash("ice-sparkle", point, {
      count: 5,
      reach: 0.6,
      start: 0.3,
      startMs: 90,
      lifeMs: 280,
      frameMs: 40,
      scale: 0.9 * strength,
      inFront: true,
    }),
  ];
}

/** Osmerang: a thick bone thrown past the target, that comes back through it. */
export function bonemerangCast({ context, origin, target }: DedicatedScene): EffectLayout {
  const from = context.worldAt(origin);
  const to = context.worldAt(target);
  const outMs = 170;
  const ahead = to.subtract(from);
  const angle = context.screenAngle(from, to);
  const across = context.screenOffset(-Math.sin(angle), Math.cos(angle));
  const lifeMs = outMs * 3.6;
  return {
    particles: [
      particle("spinning-bone", from, from, 0, lifeMs, UNTINTED, {
        // A loop: out through the target, round behind it, back to the hand.
        track: (progress) => {
          const turn = progress * Math.PI * 2;
          return ahead
            .scale(((1 - Math.cos(turn)) / 2) * 1.55)
            .addInPlace(across.scale(Math.sin(turn) * 0.34));
        },
        loop: [0, 7],
        frameMs: 24,
        scale: 0.72,
        inFront: true,
      }),
    ],
    impactMs: outMs,
  };
}

export function bonemerangStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("hit-strong", point, 0, { scale: 0.7 * strength, lifeMs: 170, inFront: true }),
    ...splash("dust-cloud", point, {
      count: 3,
      reach: 0.65,
      start: 0.35,
      lifeMs: 200,
      frameMs: 40,
      scale: 0.22 * strength,
      tint: DUST_TINT,
      inFront: true,
    }),
  ];
}

/** Gyroballe: bands of steel light whirl round the body as it bowls into its target. */
export function gyroBallCast({ context, origin, target }: DedicatedScene): EffectLayout {
  const from = context.worldAt(origin);
  const to = context.worldAt(target);
  const runMs = 330;
  return {
    particles: [
      particle("gyro-spin", from, to, 0, runMs, UNTINTED, {
        // It spins up on the spot, then goes.
        track: (progress) =>
          from.subtract(to).scaleInPlace(1 - Math.max(0, (progress - 0.35) / 0.65) ** 2),
        loop: [0, 7],
        frameMs: 22,
        scale: 0.62,
        scaleTo: 0.75,
        inFront: true,
      }),
    ],
    impactMs: 0,
  };
}

export function gyroBallStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    swelling("gyro-spin", point, point, 0, 320, [0.55 * strength, 0.8 * strength], {
      frameMs: 20,
      inFront: true,
    }),
    ...splash("glint", point, {
      count: 7,
      reach: 0.8,
      start: 0.35,
      startMs: 60,
      lifeMs: 260,
      frameMs: 50,
      scale: 0.75 * strength,
      tint: STEEL_TINT,
      inFront: true,
    }),
  ];
}

/** Pince-Masse: a huge pincer slams down on the target and snaps shut in a burst of water. */
export function crabhammerStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const ground = context.groundAt(origin);
  const slamMs = 100;
  const grip = raised(point, 0.42);
  const scale = 0.66 * strength;
  return [
    particle("crab-claw", raised(point, 1.25), grip, 0, slamMs, UNTINTED, {
      heldFrame: 0,
      scale,
      inFront: true,
    }),
    picture("crab-claw", grip, slamMs, { frameMs: 45, lifeMs: 220, scale, inFront: true }),
    planted("splash", ground, slamMs, { scale: 0.95 * strength, frameMs: 38, inFront: true }),
    picture("water-ripple", ground, slamMs, { scale: 1.6 * strength, frameMs: 42, laid: true }),
    ...splash("water-drop", point, {
      count: 8,
      reach: 0.8,
      start: 0.25,
      startMs: slamMs,
      lifeMs: 300,
      arc: 0.5,
      loop: [1, 4],
      frameMs: 60,
      scale: 0.7 * strength,
      inFront: true,
    }),
  ];
}

/** Pied Voltige: a leap high over the ground, then the foot comes down slantwise from it. */
export function highJumpKickStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const point = context.worldAt(origin);
  const side = Math.cos(approachAngle(scene)) >= 0 ? 1 : -1;
  const from = point.add(context.screenOffset(-0.85 * side, 1.15));
  const diveMs = 110;
  const heading = context.screenAngle(from, point);
  return [
    ...[-0.17, 0, 0.17].map((aside) => {
      const lane = context.screenOffset(-Math.sin(heading) * aside, Math.cos(heading) * aside);
      return streak("beam-body", context, from.add(lane), point.add(lane), {
        startMs: 0,
        lifeMs: 260,
        travelMs: diveMs,
        scale: aside === 0 ? 0.3 : 0.12,
        scaleTo: 0.02,
        tint: KNEE_TINT,
        inFront: true,
      });
    }),
    particle("dive-kick", from, raised(point, 0.25), 0, diveMs + 60, UNTINTED, {
      travelMs: diveMs,
      angle: pointAlong(heading),
      mirrored: side < 0,
      scale: 0.62 * strength,
      inFront: true,
    }),
    picture("hit-strong", point, diveMs + 60, {
      scale: 0.95 * strength,
      lifeMs: 180,
      inFront: true,
    }),
    picture("ring", context.groundAt(origin), diveMs, {
      scale: 0.8 * strength,
      frameMs: 36,
      tint: DUST_TINT,
      laid: true,
    }),
  ];
}

/** Poing Météore: a fist of steel falls from the sky like a meteor, and gold stars burst out. */
export function meteorMashStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const point = context.worldAt(origin);
  const side = Math.cos(approachAngle(scene)) >= 0 ? 1 : -1;
  const fallMs = 130;
  const scale = 0.6 * strength;
  const from = point.add(context.screenOffset(-1 * side, 1.35));
  const heading = context.screenAngle(from, point);
  // The strip's fist is at its foot: its middle stays behind, up the slope.
  const { frameHeight } = MOVE_EFFECT_STRIPS["meteor-fist"];
  const behind = ((frameHeight / 2 - 18) * scale) / BABYLON_SPRITE_PIXELS_PER_UNIT;
  const back = context.screenOffset(-Math.cos(heading) * behind, -Math.sin(heading) * behind);
  return [
    particle("meteor-fist", from.add(back), point.add(back), 0, fallMs + 90, UNTINTED, {
      travelMs: fallMs,
      loop: [0, 3],
      frameMs: 35,
      angle: pointAlong(heading),
      scale,
      inFront: true,
    }),
    picture("ring", point, fallMs, {
      scale: 0.65 * strength,
      frameMs: 34,
      tint: STEEL_TINT,
      inFront: true,
    }),
    ...splash("gold-star", point, {
      count: 8,
      reach: 0.95,
      start: 0.25,
      startMs: fallMs + 20,
      lifeMs: 330,
      arc: 0.35,
      scale: 0.8 * strength,
      scaleTo: 0.45 * strength,
      inFront: true,
    }),
  ];
}
