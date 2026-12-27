import { Color4 } from "@babylonjs/core/Maths/math.color";
import {
  approachAngle,
  crossedTiles,
  type DedicatedScene,
  jet,
  looped,
  picture,
  planted,
  raised,
  splash,
  streak,
  swelling,
  UNTINTED,
} from "./babylon-effect-bricks.js";
import {
  directionRowForAngle,
  type EffectLayout,
  ORB_MIDDLE_FRAMES,
  pointAlong,
  tileDistance,
} from "./babylon-move-effect-layouts.js";
import { type Particle, particle } from "./babylon-move-effect-particle.js";

/* Dedicated effects of the regulars that strike by contact (plan 323, tenth lot). */

const BLOOD_TINT = new Color4(1, 0.2, 0.22, 1);
const HUSH_TINT = new Color4(0.74, 0.52, 1, 1);
const PSYCHE_TINT = new Color4(1, 0.56, 0.9, 1);
const SAP_TINT = new Color4(0.5, 1, 0.4, 1);
const HORN_TINT = new Color4(0.72, 1, 0.42, 1);
const EARTH_TINT = new Color4(0.93, 0.76, 0.5, 1);
const NIGHT_TINT = new Color4(0.12, 0.05, 0.22, 0.6);
const STEEL_TINT = new Color4(0.8, 0.9, 1, 1);

/** Lights a draining blow brings back, from the target to the caster, which drinks them in. */
function drainedLights({ context, origin, target }: DedicatedScene, tint: Color4): Particle[] {
  const from = context.worldAt(target);
  const to = context.worldAt(origin);
  return [
    ...Array.from({ length: 9 }, (_, mote) =>
      particle("orb", from, to, mote * 28, 360, tint, {
        scale: 0.1,
        scaleTo: 0.06,
        arc: 0.15 + (mote % 3) * 0.25,
        loop: ORB_MIDDLE_FRAMES,
        inFront: true,
      }),
    ),
    picture("ring-in", to, 380, { scale: 0.45, frameMs: 28, tint, inFront: true }),
  ];
}

/** Vampirisme: a pair of fangs sinks in, and blood beads where they bit. */
export function leechLifeStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const sinkMs = 90;
  return [
    particle("fangs", raised(point, 0.65), raised(point, 0.12), 0, 300, UNTINTED, {
      travelMs: sinkMs,
      frameMs: 60,
      scale: 0.85 * strength,
      inFront: true,
    }),
    ...splash("orb", raised(point, -0.1), {
      count: 6,
      reach: 0.5,
      start: 0.15,
      startMs: sinkMs,
      lifeMs: 260,
      arc: 0.25,
      heldFrame: 6,
      scale: 0.055 * strength,
      tint: BLOOD_TINT,
      inFront: true,
    }),
  ];
}

export function leechLifeReturn(scene: DedicatedScene): Particle[] {
  return drainedLights(scene, BLOOD_TINT);
}

/** Exécu-Son: the edge of a dark hand cuts across the throat, and the notes drop out of it, dead. */
export function throatChopStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const side = Math.cos(approachAngle(scene)) >= 0 ? 1 : -1;
  const throat = raised(context.worldAt(origin), 0.15);
  const chopMs = 90;
  return [
    particle(
      "mark-chop",
      throat.add(context.screenOffset(-0.6 * side, 0.12)),
      throat.add(context.screenOffset(0.5 * side, -0.08)),
      0,
      chopMs * 2,
      HUSH_TINT,
      { angle: (-side * Math.PI) / 2, scale: 0.7 * strength, inFront: true },
    ),
    picture("sucker-hit", throat, chopMs, {
      scale: 0.5 * strength,
      frameMs: 30,
      lifeMs: 210,
      tint: HUSH_TINT,
      inFront: true,
    }),
    ...[-0.3, 0, 0.3].map((right, note) =>
      particle(
        "notes",
        throat.add(context.screenOffset(right * 0.5, 0.15)),
        throat.add(context.screenOffset(right * 1.5, -0.6)),
        chopMs + note * 25,
        270,
        HUSH_TINT,
        {
          arc: 0.35,
          heldFrame: note * 3 + 2,
          angle: right * 3,
          scale: 0.7 * strength,
          inFront: true,
        },
      ),
    ),
  ];
}

/** Psycho-Croc: jaws of pure mind shut on the target, and whatever screened it flies to pieces. */
export function psychicFangsStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const frameMs = 55;
  const shutMs = frameMs * 2;
  return [
    picture("ring-in", point, 0, {
      scale: 0.5 * strength,
      frameMs: 22,
      tint: PSYCHE_TINT,
      inFront: true,
    }),
    picture("fang-set", point, 0, {
      scale: 0.72 * strength,
      frameMs,
      lifeMs: shutMs,
      tint: PSYCHE_TINT,
      inFront: true,
    }),
    picture("fang-set", point, shutMs, {
      scale: 0.72 * strength,
      lifeMs: 110,
      heldFrame: 2,
      tint: PSYCHE_TINT,
      inFront: true,
    }),
    ...splash("glass-shard", point, {
      count: 8,
      reach: 0.68,
      start: 0.25,
      startMs: shutMs,
      lifeMs: 270,
      arc: 0.2,
      variants: true,
      scale: 0.65 * strength,
      tint: PSYCHE_TINT,
      inFront: true,
    }),
  ];
}

/** Morsure: one plain, sharp bite. */
export function biteStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const frameMs = 50;
  return [
    picture("fang-set", point, 0, {
      scale: 0.78 * strength,
      frameMs,
      lifeMs: frameMs * 2,
      inFront: true,
    }),
    picture("fang-set", point, frameMs * 2, {
      scale: 0.78 * strength,
      lifeMs: 130,
      heldFrame: 2,
      inFront: true,
    }),
    ...splash("glint", point, {
      count: 4,
      reach: 0.55,
      start: 0.35,
      startMs: frameMs * 2,
      lifeMs: 180,
      frameMs: 36,
      scale: 0.6,
      inFront: true,
    }),
  ];
}

/** Direct Toxik: a flurry of venomous stabs, and poison left bubbling in the wound. */
export function poisonJabStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    picture("poison-stabs", point, 0, { scale: 0.62 * strength, frameMs: 13, inFront: true }),
    ...splash("status-poisoned", point, {
      count: 4,
      reach: 0.45,
      start: 0.15,
      rise: 0.4,
      startMs: 200,
      lifeMs: 260,
      frameMs: 52,
      scale: 0.5,
      inFront: true,
    }),
  ];
}

/** Balayage: a foot sweeps along the ground and takes the legs away; dust trails behind it. */
export function lowKickStrike(scene: DedicatedScene): Particle[] {
  const { context, origin, strength } = scene;
  const ground = raised(context.groundAt(origin), 0.18);
  const side = Math.cos(approachAngle(scene)) >= 0 ? 1 : -1;
  const sweepMs = 150;
  return [
    particle(
      "mark-kick",
      ground.add(context.screenOffset(-0.6 * side, 0)),
      ground.add(context.screenOffset(0.45 * side, 0)),
      0,
      sweepMs + 70,
      UNTINTED,
      {
        travelMs: sweepMs,
        angle: (-side * Math.PI) / 2,
        scale: 0.75 * strength,
        inFront: true,
      },
    ),
    ...[0, 1, 2].map((trail) =>
      picture(
        "dust-cloud",
        ground.add(context.screenOffset((trail * 0.38 - 0.4) * side, 0)),
        30 + trail * 45,
        { scale: 0.32 * strength, frameMs: 48, tint: EARTH_TINT, inFront: true },
      ),
    ),
  ];
}

/** Aquatacle: the whole body is a breaking wave, wider than Aqua-Jet's stream. */
export function waveCrashCast(scene: DedicatedScene): EffectLayout {
  const { context, origin } = scene;
  const run = [origin, ...crossedTiles(scene)];
  // Where the run really stops, a step can cut it short of its target.
  const end = run.at(-1) ?? origin;
  const from = context.worldAt(origin);
  const to = context.worldAt(end);
  const runMs = 230 + 70 * tileDistance(origin, end);
  const angle = pointAlong(context.screenAngle(from, to)) + Math.PI;
  return {
    particles: [
      ...[0, 35, 70].map((startMs, crest) =>
        swelling("water-burst", from, to, startMs, runMs, [1.1, 1.7 - crest * 0.25], {
          frameMs: 44,
          angle,
          inFront: true,
        }),
      ),
      ...run
        .slice(0, -1)
        .flatMap((tile, index) =>
          [-0.3, 0.3].map((right) =>
            planted(
              "splash",
              context.groundAt(tile).add(context.screenOffset(right, 0)),
              50 + index * 70,
              { scale: 0.75, frameMs: 38, inFront: true },
            ),
          ),
        ),
    ],
    impactMs: 0,
  };
}

export function waveCrashStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const ground = context.groundAt(origin);
  return [
    ...[0, 110].map((startMs) =>
      picture("water-ripple", ground, startMs, { scale: 1.7 * strength, frameMs: 42, laid: true }),
    ),
    planted("water-column", ground, 0, { scale: 0.6 * strength, frameMs: 24, inFront: true }),
    ...splash("water-drop", context.worldAt(origin), {
      count: 9,
      reach: 0.75,
      start: 0.2,
      lifeMs: 320,
      arc: 0.55,
      loop: [1, 4],
      frameMs: 60,
      scale: 0.75,
      inFront: true,
    }),
  ];
}

/** Encornebois: two horns of living wood drive into the target, side by side, from the caster. */
export function hornLeechCast({ context, origin, target }: DedicatedScene): EffectLayout {
  // Low, out of the head bent for the thrust rather than over it.
  const from = raised(context.worldAt(origin), -0.15);
  const to = raised(context.worldAt(target), -0.15);
  const angle = context.screenAngle(from, to);
  const across = angle + Math.PI / 2;
  const back = context.screenOffset(-Math.cos(angle) * 0.35, -Math.sin(angle) * 0.35);
  return {
    particles: [-1, 1].map((side) => {
      const lane = back.add(
        context.screenOffset(Math.cos(across) * 0.2 * side, Math.sin(across) * 0.2 * side),
      );
      return particle("horn", from.add(lane), to.add(lane), 0, 260, HORN_TINT, {
        travelMs: 90,
        angle: pointAlong(angle),
        scale: 0.46,
        inFront: true,
      });
    }),
    impactMs: 0,
  };
}

/** The horns bud where they struck. */
export function hornLeechStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return splash("leaf", context.worldAt(origin), {
    count: 6,
    reach: 0.65,
    start: 0.2,
    startMs: 80,
    lifeMs: 280,
    arc: 0.25,
    loop: looped("leaf"),
    frameMs: 45,
    scale: 0.6 * strength,
    inFront: true,
  });
}

export function hornLeechReturn(scene: DedicatedScene): Particle[] {
  return drainedLights(scene, SAP_TINT);
}

/** Cavalerie Lourde: two hooves stamp down one after the other, with the whole weight behind. */
export function highHorsepowerStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const ground = context.groundAt(origin);
  const stampMs = 80;
  return [-1, 1].flatMap((side, stamp) => {
    const at = point.add(context.screenOffset(0.2 * side, 0.12 * side));
    const startMs = stamp * 120;
    return [
      particle("hoof", raised(at, 0.6), at, startMs, 230 - stamp * 20, UNTINTED, {
        travelMs: stampMs,
        angle: side * -0.2,
        scale: 0.68 * strength,
        inFront: true,
      }),
      picture("ring", ground, startMs + stampMs, {
        scale: (0.45 + stamp * 0.1) * strength,
        frameMs: 34,
        tint: EARTH_TINT,
        laid: true,
      }),
      picture(
        "dust-cloud",
        raised(ground, 0.12).add(context.screenOffset(0.35 * side, 0)),
        startMs + stampMs,
        { scale: 0.4 * strength, frameMs: 45, tint: EARTH_TINT, inFront: true },
      ),
    ];
  });
}

/** Griffe Ombre: one huge claw of shadow rakes down across the target, and its night scatters. */
export function shadowClawStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  return [
    swelling("orb", point, point, 0, 260, [0.2 * strength, 0.36 * strength], {
      loop: null,
      heldFrame: 10,
      tint: NIGHT_TINT,
      inFront: true,
    }),
    picture("shadow-claw", point, 40, { scale: 0.6 * strength, frameMs: 30, onTop: true }),
    picture("shadow-drops", point, 160, { scale: 0.65 * strength, frameMs: 24, inFront: true }),
  ];
}

/** Cru-Ailes: two broad wings beat across the three tiles, one after the other. */
export function wingAttackCast({ context, origin, tiles }: DedicatedScene): EffectLayout {
  const start = context.worldAt(origin);
  const row = (tile: DedicatedScene["origin"]): number =>
    directionRowForAngle(context.screenAngle(start, context.worldAt(tile)));
  return {
    particles: tiles.flatMap((tile, index) => {
      const point = context.worldAt(tile);
      return [
        picture("wide-slash", point, index * 45, {
          row: row(tile),
          scale: 0.28,
          frameMs: 60,
          inFront: true,
        }),
        ...splash("feather", point, {
          count: 4,
          reach: 0.6,
          start: 0.2,
          rise: -0.25,
          startMs: 70 + index * 45,
          lifeMs: 330,
          arc: 0.35,
          variants: true,
          seed: index * 7,
          scale: 0.5,
          inFront: true,
        }),
      ];
    }),
    impactMs: 0,
  };
}

export function wingAttackStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return [
    picture("hit", context.worldAt(origin), 0, {
      scale: 0.5 * strength,
      lifeMs: 130,
      inFront: true,
    }),
  ];
}

/** Frappe Atlas: the globe itself comes down on the target. */
export function seismicTossStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  const point = context.worldAt(origin);
  const ground = context.groundAt(origin);
  const fallMs = 170;
  const from = raised(point, 1.5);
  return [
    ...[-0.3, 0.3].map((right) =>
      streak(
        "stat-line",
        context,
        from.add(context.screenOffset(right, 0)),
        point.add(context.screenOffset(right, 0.1)),
        { startMs: 30, lifeMs: fallMs - 30, travelMs: 90, scale: 0.5, inFront: true },
      ),
    ),
    particle("globe", from, point, 0, fallMs + 90, UNTINTED, {
      travelMs: fallMs,
      loop: looped("globe"),
      frameMs: 36,
      scale: 0.56 * strength,
      inFront: true,
    }),
    ...[0, 90].map((delay) =>
      picture("ring", ground, fallMs + delay, {
        scale: 0.55 * strength,
        frameMs: 36,
        tint: EARTH_TINT,
        laid: true,
      }),
    ),
    ...[-0.35, 0.35].map((right) =>
      picture("dust-cloud", raised(ground, 0.12).add(context.screenOffset(right, 0)), fallMs, {
        scale: 0.45 * strength,
        frameMs: 48,
        tint: EARTH_TINT,
        inFront: true,
      }),
    ),
  ];
}

/** Pisto-Poing: fists of steel shot out like bullets, a spark for each. */
export function bulletPunchCast({ context, origin, target }: DedicatedScene): EffectLayout {
  const from = context.worldAt(origin);
  const to = context.worldAt(target);
  return {
    particles: jet("gleam-line", from, to, {
      shots: 4,
      everyMs: 30,
      flightMs: 90 + 40 * tileDistance(origin, target),
      scales: [0.9, 0.9],
      spread: 0.3,
      loop: null,
      heldFrame: 0,
      angle: pointAlong(context.screenAngle(from, to)),
      tint: STEEL_TINT,
      inFront: true,
    }),
    impactMs: 0,
  };
}

export function bulletPunchStrike({ context, origin, strength }: DedicatedScene): Particle[] {
  return [
    picture("bullet-fists", context.worldAt(origin), 0, {
      scale: 0.72 * strength,
      frameMs: 38,
      inFront: true,
    }),
  ];
}
