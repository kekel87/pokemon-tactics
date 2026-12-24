import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { PokemonType, type Position } from "@pokemon-tactic/core";
import { MoveEffectForm, type MoveEffectSpec } from "@pokemon-tactic/render-ports";
import { describe, expect, it } from "vitest";
import { BABYLON_MOVE_EFFECT_CAPACITY } from "./babylon-constants.js";
import {
  DEDICATED_MOVE_EFFECTS,
  layoutDedicatedMoveEffect,
} from "./babylon-dedicated-move-effects.js";
import type { LayoutContext } from "./babylon-move-effect-layouts.js";
import type { Particle } from "./babylon-move-effect-particle.js";

const CASTER: Position = { x: 5, y: 5 };
const MOUTH = new Vector3(5, 1.2, 5);
const context: LayoutContext = {
  worldAt: (tile) => new Vector3(tile.x, 0.55, tile.y),
  groundAt: (tile) => new Vector3(tile.x, 0.05, tile.y),
  screenAngle: () => 0,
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

describe("effets propres à une attaque (plan 319)", () => {
  it("couvre quatre attaques, pas une de plus", () => {
    expect(Object.keys(DEDICATED_MOVE_EFFECTS).sort()).toEqual([
      "earthquake",
      "flamethrower",
      "surf",
      "thunderbolt",
    ]);
  });

  it("laisse son effet de famille à toute autre attaque, et à un effet sans attaque", () => {
    expect(layout("ice-beam")).toBeNull();
    expect(layout("surf", { moveId: undefined })).toBeNull();
  });

  it("table vide : les quatre retrouvent leur effet de famille", () => {
    for (const [moveId, cast] of Object.entries(CASTS)) {
      const spec = {
        targetPosition: CASTER,
        effectiveness: 1,
        moveId,
        ...cast,
      } as MoveEffectSpec;
      expect(layoutDedicatedMoveEffect(context, CASTER, spec, MOUTH, {})).toBeNull();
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

  it("Surf monte case après case en s'éloignant, sans case du lanceur", () => {
    const particles = layout("surf")?.particles ?? [];

    expect(particles).toHaveLength(12);
    expect(particles.some((item) => item.from.x === CASTER.x && item.from.z === CASTER.y)).toBe(
      false,
    );
    expect(Math.min(...startsOf(particles, "water-column"))).toBe(0);
    expect(Math.max(...startsOf(particles, "water-column"))).toBe(100);
  });

  it("Séisme secoue le sol aux trois bruits", () => {
    const effect = layout("earthquake", { sinceAttackStartMs: 200 });

    expect(startsOf(effect?.particles ?? [], "quake-ring")).toEqual([250, 650, 1050]);
  });

  it("Séisme garde l'écart entre ses secousses après une pose lente", () => {
    const effect = layout("earthquake", { sinceAttackStartMs: 600 });

    expect(startsOf(effect?.particles ?? [], "quake-ring")).toEqual([0, 400, 800]);
  });

  it("marque plus grand un coup super efficace, et laisse son éclat au Séisme", () => {
    for (const moveId of ["flamethrower", "thunderbolt", "surf"]) {
      const scaleOf = (effectiveness: number): number =>
        layout(moveId, { form: MoveEffectForm.Impact, affectedTiles: [], effectiveness })
          ?.particles[0]?.scale ?? 0;
      expect(scaleOf(2) / scaleOf(1)).toBeCloseTo(1.3);
    }
    expect(layout("earthquake", { form: MoveEffectForm.Impact })).toBeNull();
  });

  it("tient sous le plafond de particules, même sur une zone de rayon 4", () => {
    for (const moveId of ["surf", "earthquake"]) {
      const particles = layout(moveId, { affectedTiles: zone(4) })?.particles ?? [];
      expect(mostAlive(particles)).toBeLessThan(BABYLON_MOVE_EFFECT_CAPACITY);
    }
  });

  it("ne casse pas sur une attaque sans aucune case touchée", () => {
    for (const moveId of Object.keys(CASTS)) {
      expect(layout(moveId, { affectedTiles: [] })?.impactMs).toBeGreaterThan(0);
    }
  });
});
