import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { PokemonType, type Position } from "@pokemon-tactic/core";
import { loadData } from "@pokemon-tactic/data";
import { MoveEffectForm, type MoveEffectSpec } from "@pokemon-tactic/render-ports";
import { describe, expect, it } from "vitest";
import { BABYLON_MOVE_EFFECT_CAPACITY } from "./babylon-constants.js";
import {
  DEDICATED_MOVE_EFFECTS,
  layoutDedicatedMoveEffect,
} from "./babylon-dedicated-move-effects.js";
import { flightMs, type LayoutContext } from "./babylon-move-effect-layouts.js";
import type { Particle } from "./babylon-move-effect-particle.js";

const CASTER: Position = { x: 5, y: 5 };
const MOUTH = new Vector3(5, 1.2, 5);
const context: LayoutContext = {
  worldAt: (tile) => new Vector3(tile.x, 0.55, tile.y),
  groundAt: (tile) => new Vector3(tile.x, 0.05, tile.y),
  screenAngle: () => 0,
  screenOffset: (right, up) => new Vector3(right, up, 0),
};

const line = (length: number, step: Position): Position[] =>
  Array.from({ length }, (_, index) => ({
    x: CASTER.x + step.x * (index + 1),
    y: CASTER.y + step.y * (index + 1),
  }));

function zone(radius: number): Position[] {
  const tiles: Position[] = [];
  for (let x = -radius; x <= radius; x++) {
    for (let y = -radius; y <= radius; y++) {
      if (Math.abs(x) + Math.abs(y) <= radius) {
        tiles.push({ x: CASTER.x + x, y: CASTER.y + y });
      }
    }
  }
  return tiles;
}

const CASTS: Record<string, Partial<MoveEffectSpec>> = {
  flamethrower: {
    form: MoveEffectForm.Stream,
    type: PokemonType.Fire,
    affectedTiles: line(3, { x: 1, y: 0 }),
  },
  thunderbolt: {
    form: MoveEffectForm.Beam,
    type: PokemonType.Electric,
    affectedTiles: line(4, { x: 1, y: 0 }),
  },
  surf: { form: MoveEffectForm.Burst, type: PokemonType.Water, affectedTiles: zone(2) },
  earthquake: { form: MoveEffectForm.Burst, type: PokemonType.Ground, affectedTiles: zone(2) },
};

function layout(moveId: string, overrides: Partial<MoveEffectSpec> = {}) {
  const spec: MoveEffectSpec = {
    form: MoveEffectForm.Beam,
    type: PokemonType.Normal,
    targetPosition: { x: 6, y: 5 },
    affectedTiles: [],
    effectiveness: 1,
    moveId,
    sinceAttackStartMs: 0,
    ...CASTS[moveId],
    ...overrides,
  };
  return layoutDedicatedMoveEffect(context, CASTER, spec, MOUTH);
}

const startsOf = (particles: readonly Particle[], strip: string): number[] => [
  ...new Set(particles.filter((item) => item.strip === strip).map((item) => item.startMs)),
];

function mostAlive(particles: readonly Particle[]): number {
  return Math.max(
    ...particles.map(
      ({ startMs }) =>
        particles.filter((item) => item.startMs <= startMs && startMs < item.startMs + item.lifeMs)
          .length,
    ),
  );
}

/** A cast on a line in front of the caster, for every move the table gives one. */
const lineCast = (moveId: string): Partial<MoveEffectSpec> => ({
  type: DEDICATED_MOVE_EFFECTS[moveId]?.type ?? PokemonType.Normal,
  affectedTiles: line(3, { x: 1, y: 0 }),
  targetPosition: { x: 8, y: 5 },
});
const ALL_MOVES = Object.keys(DEDICATED_MOVE_EFFECTS);
const ALL_CASTS = ALL_MOVES.filter((moveId) => DEDICATED_MOVE_EFFECTS[moveId]?.cast);
const ALL_STRIKES = ALL_MOVES.filter((moveId) => DEDICATED_MOVE_EFFECTS[moveId]?.strike);

describe("effets propres à une attaque (plans 319 et 323)", () => {
  it("ne nomme que des attaques du jeu, sous leur vrai type", () => {
    const types = new Map(loadData().moves.map((move) => [move.id, move.type]));
    for (const [moveId, effect] of Object.entries(DEDICATED_MOVE_EFFECTS)) {
      expect([moveId, effect.type]).toEqual([moveId, types.get(moveId)]);
    }
  });

  it("laisse son effet de famille à toute autre attaque, et à un effet sans attaque", () => {
    expect(layout("tackle")).toBeNull();
    expect(layout("surf", { moveId: undefined })).toBeNull();
  });

  it("table vide : toutes retrouvent leur effet de famille", () => {
    for (const moveId of ALL_MOVES) {
      for (const form of [MoveEffectForm.Beam, MoveEffectForm.Impact, MoveEffectForm.Bite]) {
        const spec: MoveEffectSpec = {
          form,
          type: PokemonType.Normal,
          targetPosition: CASTER,
          affectedTiles: [],
          effectiveness: 1,
          moveId,
          ...lineCast(moveId),
        };
        expect(layoutDedicatedMoveEffect(context, CASTER, spec, MOUTH, {})).toBeNull();
      }
    }
  });

  it("rend son effet de famille à une attaque qui a changé de type", () => {
    expect(layout("flamethrower", { type: PokemonType.Electric })).toBeNull();
  });

  it("Lance-Flammes part de la gueule et porte le coup au bout de la ligne", () => {
    const effect = layout("flamethrower");

    expect(effect?.impactMs).toBe(300);
    expect(effect?.particles[0]?.from).toEqual(MOUTH);
  });

  it.each([0, 83, 400])("Tonnerre frappe avec son bruit, pose de %i ms déduite", (sinceMs) => {
    const effect = layout("thunderbolt", { sinceAttackStartMs: sinceMs });

    expect(sinceMs + (effect?.impactMs ?? 0)).toBe(700);
    expect(Math.min(...startsOf(effect?.particles ?? [], "lightning-body"))).toBe(effect?.impactMs);
    expect(effect?.particles[0]?.from).toEqual(MOUTH);
  });

  it("Tonnerre charge toujours un peu, même après une pose plus lente que le bruit", () => {
    expect(layout("thunderbolt", { sinceAttackStartMs: 900 })?.impactMs).toBe(200);
  });

  it("Surf roule depuis le lanceur, case après case", () => {
    const crests = (layout("surf")?.particles ?? []).filter((item) => item.strip === "water-burst");
    const outwards = ({ from, to }: Particle): number =>
      Vector3.Distance(to, new Vector3(CASTER.x, to.y, CASTER.y)) -
      Vector3.Distance(from, new Vector3(CASTER.x, from.y, CASTER.y));

    expect(startsOf(crests, "water-burst")).toEqual(expect.arrayContaining([0, 100]));
    expect(Math.min(...crests.map(outwards))).toBeGreaterThan(0);
  });

  it("Séisme lance ses mottes aux trois bruits", () => {
    const starts = startsOf(
      layout("earthquake", { sinceAttackStartMs: 200, affectedTiles: line(1, { x: 1, y: 0 }) })
        ?.particles ?? [],
      "projectile-rock",
    );

    expect(starts).toEqual([250, 650, 1050]);
  });

  it("Séisme garde l'écart entre ses secousses après une pose lente", () => {
    const starts = startsOf(
      layout("earthquake", { sinceAttackStartMs: 600, affectedTiles: line(1, { x: 1, y: 0 }) })
        ?.particles ?? [],
      "projectile-rock",
    );

    expect(starts).toEqual([0, 400, 800]);
  });

  it("Séisme fend le sol de case en case, en suivant le relief", () => {
    const stepped: LayoutContext = {
      ...context,
      groundAt: (tile) => new Vector3(tile.x, tile.x >= 7 ? 1 : 0, tile.y),
    };
    const spec: MoveEffectSpec = {
      form: MoveEffectForm.Burst,
      type: PokemonType.Ground,
      targetPosition: CASTER,
      affectedTiles: line(2, { x: 1, y: 0 }),
      effectiveness: 1,
      moveId: "earthquake",
    };
    const cracks =
      layoutDedicatedMoveEffect(stepped, CASTER, spec, MOUTH)?.particles.filter(
        (item) => item.strip === "crack",
      ) ?? [];

    expect(cracks.some((item) => item.from.y === 0 && item.to.y === 1)).toBe(true);
  });

  it("ne pose rien sur les Pokémon pris dans le 大 de Déflagration", () => {
    const strike = layout("fire-blast", {
      ...lineCast("fire-blast"),
      form: MoveEffectForm.Impact,
      affectedTiles: [],
    });

    expect(strike?.particles).toEqual([]);
  });

  it("marque plus grand un coup super efficace", () => {
    for (const moveId of ALL_STRIKES.filter((id) => id !== "fire-blast")) {
      const largest = (effectiveness: number): number =>
        Math.max(
          ...(layout(moveId, {
            ...lineCast(moveId),
            form: MoveEffectForm.Impact,
            affectedTiles: [],
            effectiveness,
          })?.particles.map((item) => Math.max(item.scale, item.scaleTo ?? 0)) ?? []),
        );
      expect(largest(2), moveId).toBeGreaterThan(largest(1));
    }
  });

  it("Ball'Météo prend la couleur de la météo, mais pas d'un type sans météo", () => {
    const strips = (type: PokemonType) =>
      layout("weather-ball", { ...lineCast("weather-ball"), type })?.particles.map(
        (item) => item.strip,
      );

    expect(strips(PokemonType.Fire)).toContain("sun");
    expect(strips(PokemonType.Water)).toContain("water-drop");
    expect(strips(PokemonType.Ice)).toContain("projectile-ice");
    expect(strips(PokemonType.Dragon)).toBeUndefined();
  });

  it("Lame de Roc sort du sol, Éboulement tombe du ciel", () => {
    const risingFirst = (moveId: string, strip: string): boolean | undefined => {
      const first = (layout(moveId, lineCast(moveId))?.particles ?? []).find(
        (item) => item.strip === strip && item.from !== item.to,
      );
      return first && first.to.y > first.from.y;
    };

    expect(risingFirst("stone-edge", "stone-shard")).toBe(true);
    expect(risingFirst("rock-slide", "boulder")).toBe(false);
  });

  it("pose la marque d'une attaque de contact sur la cible, pas sur le lanceur", () => {
    const particles =
      layout("knock-off", {
        type: PokemonType.Dark,
        form: MoveEffectForm.Chop,
        targetPosition: { x: 6, y: 5 },
      })?.particles ?? [];

    expect(particles[0]?.to.x).toBe(6);
  });

  it("oriente Mâchouille et Sabotage du lanceur vers la cible, bouche déjà au-delà ou non", () => {
    const facing: LayoutContext = {
      ...context,
      screenAngle: (from, to) => Math.atan2(to.z - from.z, to.x - from.x),
    };
    const look = (moveId: string, form: MoveEffectForm, mouthX: number) => {
      const spec: MoveEffectSpec = {
        form,
        type: PokemonType.Dark,
        targetPosition: { x: 6, y: 5 },
        affectedTiles: [],
        effectiveness: 1,
        moveId,
      };
      const mouth = new Vector3(mouthX, 1.2, 5);
      return layoutDedicatedMoveEffect(facing, CASTER, spec, mouth)?.particles.map(
        ({ row, angle, mirrored }) => ({ row, angle, mirrored }),
      );
    };

    expect(look("crunch", MoveEffectForm.Bite, 7)).toEqual(look("crunch", MoveEffectForm.Bite, 5));
    expect(look("knock-off", MoveEffectForm.Chop, 7)).toEqual(
      look("knock-off", MoveEffectForm.Chop, 5),
    );
  });

  it.each(["extreme-speed", "brave-bird", "headlong-rush", "volt-tackle"])(
    "%s s'arrête sur la case atteinte",
    (moveId) => {
      const particles =
        layout(moveId, {
          ...lineCast(moveId),
          affectedTiles: [{ x: 6, y: 5 }],
          targetPosition: { x: 9, y: 5 },
        })?.particles ?? [];

      expect(Math.max(...particles.map((item) => item.to.x))).toBeLessThanOrEqual(6);
    },
  );

  it.each([1, 2])("Bec Vrille : une seule perceuse pour une ligne de %i case(s)", (length) => {
    const drills = layout("drill-peck", {
      form: MoveEffectForm.Beam,
      type: PokemonType.Flying,
      affectedTiles: line(length, { x: 1, y: 0 }),
    })?.particles.filter((item) => item.strip === "drill");
    expect(drills).toHaveLength(1);
    // Its point goes forward, up to the last tile whatever the length.
    expect(drills?.[0]?.to.x).toBeGreaterThan(drills?.[0]?.from.x ?? Number.POSITIVE_INFINITY);
    expect(drills?.[0]?.to.x).toBeGreaterThan(CASTER.x + length - 0.6);
  });

  it("Vent Violent : un tourbillon par colonne du cône, qui s'éloigne du lanceur", () => {
    const cone = [1, 2, 3].flatMap((away) =>
      Array.from({ length: 2 * away - 1 }, (_, index) => ({
        x: CASTER.x + away,
        y: CASTER.y + index - away + 1,
      })),
    );
    const twisters = layout("hurricane", {
      form: MoveEffectForm.Wind,
      type: PokemonType.Flying,
      affectedTiles: cone,
    })?.particles.filter((item) => item.strip === "twister");
    expect(twisters?.map((item) => [item.from.x, item.to.x, item.to.z])).toEqual([
      [6, 8, 5],
      [7, 8, 4],
      [7, 8, 6],
    ]);
  });

  it("Giga-Sangsue ramène ses bulles de la cible au lanceur", () => {
    const orbs =
      layout("giga-drain", {
        type: PokemonType.Grass,
        form: MoveEffectForm.Drain,
        targetPosition: { x: 8, y: 5 },
      })?.particles.filter((item) => item.strip === "orb") ?? [];

    expect(orbs.length).toBeGreaterThan(0);
    expect(orbs.every((item) => item.from.x === 8 && item.to.x === CASTER.x)).toBe(true);
  });

  it("Vampibaiser ramène ses cœurs de la cible au lanceur", () => {
    const hearts =
      layout("draining-kiss", {
        type: PokemonType.Fairy,
        form: MoveEffectForm.Drain,
        targetPosition: { x: 6, y: 5 },
      })?.particles.filter((item) => item.strip === "heart") ?? [];

    expect(hearts.length).toBeGreaterThan(0);
    expect(hearts.every((item) => item.from.x === 6 && item.to.x === CASTER.x)).toBe(true);
  });

  it.each(["leech-life", "horn-leech"])(
    "%s ramène ses lumières de la cible au lanceur",
    (moveId) => {
      const orbs =
        layout(moveId, {
          type: DEDICATED_MOVE_EFFECTS[moveId]?.type ?? PokemonType.Normal,
          form: MoveEffectForm.Drain,
          targetPosition: { x: 6, y: 5 },
        })?.particles.filter((item) => item.strip === "orb") ?? [];

      expect(orbs.length).toBeGreaterThan(0);
      expect(orbs.every((item) => item.from.x === 6 && item.to.x === CASTER.x)).toBe(true);
    },
  );

  it("Éruption fait jaillir une flamme de chaque case de sa zone", () => {
    const tiles = zone(2).filter((tile) => tile.x !== CASTER.x || tile.y !== CASTER.y);
    const flames =
      layout("eruption", {
        type: PokemonType.Fire,
        form: MoveEffectForm.Burst,
        affectedTiles: tiles,
      })?.particles.filter((item) => item.strip === "flame-lick") ?? [];

    expect(new Set(flames.map((item) => `${item.from.x},${item.from.z}`)).size).toBe(tiles.length);
  });

  it.each([
    "poltergeist",
    "sticky-web",
    "icicle-crash",
    "aura-sphere",
    "ivy-cudgel",
    "sacred-fire",
    "bonemerang",
    "stored-power",
    "psycho-boost",
    "swift",
  ])("%s ne retarde pas le coup de plus de 400 ms, de près comme de loin", (moveId) => {
    for (const reach of [1, 2, 3, 4]) {
      const targetPosition = { x: CASTER.x + reach, y: CASTER.y };
      const effect = layout(moveId, { ...lineCast(moveId), targetPosition });

      expect(effect?.impactMs).toBeLessThanOrEqual(flightMs(reach) + 400);
    }
  });

  it("Chute Glace tombe du ciel, le premier glaçon avec le coup", () => {
    const effect = layout("icicle-crash", lineCast("icicle-crash"));
    const falling =
      effect?.particles.filter((item) => item.strip === "icicle" && item.track !== null) ?? [];

    expect(falling.every((item) => item.from.y > item.to.y + 1)).toBe(true);
    expect(Math.min(...falling.map((item) => item.startMs + item.lifeMs))).toBe(effect?.impactMs);
  });

  it("Osmerang passe à travers la cible et revient dans la main", () => {
    const bone = layout("bonemerang", {
      ...lineCast("bonemerang"),
      targetPosition: { x: 6, y: 5 },
    })?.particles.find((item) => item.strip === "spinning-bone");
    const reachAt = (progress: number): number => bone?.track?.(progress).x ?? Number.NaN;

    expect(reachAt(0)).toBeCloseTo(0);
    expect(reachAt(0.5)).toBeGreaterThan(1);
    expect(reachAt(1)).toBeCloseTo(0);
  });

  it("Tomberoche mure la cible : ses quatre blocs restent posés jusqu'au même instant", () => {
    const blocks =
      layout("rock-tomb", lineCast("rock-tomb"))?.particles.filter(
        (item) => item.strip === "tomb-rock" && item.track === null,
      ) ?? [];

    expect(new Set(blocks.map((item) => `${item.to.x},${item.to.z}`)).size).toBe(4);
    expect(new Set(blocks.map((item) => item.startMs + item.lifeMs)).size).toBe(1);
  });

  it("Météores : chaque étoile finit sur la cible, quelle que soit sa courbe", () => {
    const stars =
      layout("swift", lineCast("swift"))?.particles.filter((item) => item.strip === "gold-star") ??
      [];

    expect(stars.length).toBeGreaterThan(0);
    for (const star of stars) {
      expect(star.to.x).toBe(8);
      expect(star.track?.(1).length()).toBeCloseTo(0);
    }
  });

  it("Danse Éveil garde ses rubans quel que soit le type du danseur, dans sa couleur", () => {
    const ribbonTint = (type: PokemonType) =>
      layout("revelation-dance", { ...lineCast("revelation-dance"), type })?.particles.find(
        (item) => item.strip === "ribbon",
      )?.tint;

    expect(ribbonTint(PokemonType.Fire)).toBeDefined();
    expect(ribbonTint(PokemonType.Fire)).not.toEqual(ribbonTint(PokemonType.Electric));
  });

  it("Massue Liane garde sa massue sous chaque masque, et change ce qu'elle soulève", () => {
    const bits = (type: PokemonType) =>
      layout("ivy-cudgel", {
        ...lineCast("ivy-cudgel"),
        form: MoveEffectForm.Impact,
        type,
      })?.particles.at(-1)?.strip;

    expect(
      [PokemonType.Grass, PokemonType.Water, PokemonType.Fire, PokemonType.Rock].map(bits),
    ).toEqual(["leaf", "water-drop", "flame-lick", "projectile-rock"]);
    expect(bits(PokemonType.Ghost)).toBeUndefined();
  });

  it("Tour Rapide chasse la poussière du lanceur vers les cases autour, pas l'inverse", () => {
    const dust =
      layout("rapid-spin", { type: PokemonType.Normal, affectedTiles: zone(1) })?.particles.filter(
        (item) => item.strip === "dust-cloud",
      ) ?? [];
    const away = (point: Vector3): number => Math.hypot(point.x - CASTER.x, point.z - CASTER.y);

    expect(dust.length).toBeGreaterThan(0);
    expect(dust.every((item) => away(item.to) > away(item.from))).toBe(true);
  });

  it("garde des durées justes, quelle que soit la pose", () => {
    for (const moveId of ALL_CASTS) {
      for (const sinceAttackStartMs of [0, 300, 900]) {
        const effect = layout(moveId, { ...lineCast(moveId), sinceAttackStartMs });
        for (const item of effect?.particles ?? []) {
          expect(item.startMs, moveId).toBeGreaterThanOrEqual(0);
          expect(item.lifeMs, moveId).toBeGreaterThan(0);
        }
        const lastMs = Math.max(
          ...(effect?.particles.map((item) => item.startMs + item.lifeMs) ?? []),
        );
        expect(effect?.impactMs, moveId).toBeLessThanOrEqual(lastMs);
      }
    }
  });

  it("tient sous le plafond de particules, même sur une zone de rayon 2 (4 pour Surf et Séisme)", () => {
    for (const moveId of ALL_CASTS) {
      const radius = moveId === "surf" || moveId === "earthquake" ? 4 : 2;
      const particles =
        layout(moveId, { ...lineCast(moveId), affectedTiles: zone(radius) })?.particles ?? [];
      expect(mostAlive(particles), moveId).toBeLessThan(BABYLON_MOVE_EFFECT_CAPACITY);
    }
  });

  it("ne casse pas sur une attaque sans aucune case touchée", () => {
    for (const moveId of ALL_CASTS) {
      expect(layout(moveId, { ...lineCast(moveId), affectedTiles: [] }), moveId).not.toBeNull();
    }
  });
});
