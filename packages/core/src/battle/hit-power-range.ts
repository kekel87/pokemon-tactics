import { EffectKind } from "../enums/effect-kind";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { beatUpPowers } from "./beat-up-powers";
import { MAGNITUDE_POWERS, USUAL_MAGNITUDE_POWER } from "./magnitude-powers";
import { loadedDiceDraw, type MultiHitLuck } from "./multi-hit-luck";
import { MULTI_HIT_PROBABILITIES } from "./multi-hit-probabilities";
import { PRESENT_POWERS } from "./present-powers";

/** Power of each hit, in the worst and in the best draw of a move that connects. */
export interface HitPowerRange {
  worst: readonly number[];
  best: readonly number[];
  /** Average draw as a share of the best one, for whoever weighs the move instead of showing it. */
  averageShare: number;
  /** Share of the damage every hit after the first one deals, when it isn't all of it. */
  laterHitShare?: number;
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function presentPowerRange(): HitPowerRange {
  const strongest = Math.max(...PRESENT_POWERS.map((entry) => entry.power));
  let previous = 0;
  let average = 0;
  for (const { below, power } of PRESENT_POWERS) {
    average += ((below - previous) / 100) * power;
    previous = below;
  }
  // One draw in five heals: no damage is certain.
  return { worst: [], best: [strongest], averageShare: average / strongest };
}

/** `factor` is what a talent makes of the power (Peau Gelée). */
function magnitudePowerRange(factor: number): HitPowerRange {
  const powers = MAGNITUDE_POWERS.map(({ power }) => power);
  const strongest = Math.max(...powers);
  let previous = 0;
  let average = 0;
  for (const { below, power } of MAGNITUDE_POWERS) {
    average += ((below - previous) / 100) * power;
    previous = below;
  }
  return {
    worst: [Math.min(...powers) * factor],
    best: [strongest * factor],
    averageShare: average / strongest,
  };
}

/**
 * What the forecast must add up: a single value for an ordinary move, one per hit for a multi-hit
 * move. `luck` is Multi-Coups / Dé Pipé, which land the maximum number of hits;
 * `isSureToTouch` spares a move its accuracy roll on each hit.
 */
export function hitPowerRange(
  move: MoveDefinition,
  attacker: PokemonInstance,
  state: BattleState,
  luck: MultiHitLuck,
  isSureToTouch: boolean,
): HitPowerRange {
  if (move.effects.some((effect) => effect.kind === EffectKind.Present)) {
    return presentPowerRange();
  }

  const damage = move.effects.find((effect) => effect.kind === EffectKind.Damage);
  if (damage?.teamBeatUp === true) {
    const powers = beatUpPowers(state, attacker);
    return { worst: powers, best: powers, averageShare: 1 };
  }

  if (damage?.doublePowerChance !== undefined) {
    return {
      worst: [move.power],
      best: [move.power * 2],
      averageShare: (1 + damage.doublePowerChance / 100) / 2,
    };
  }

  if (damage?.drawnPower === "magnitude") {
    return magnitudePowerRange(move.power / USUAL_MAGNITUDE_POWER);
  }

  const hits = damage?.hits ?? 1;
  const most = typeof hits === "number" ? hits : hits.max;
  const best = damage?.escalatingHitPower ?? Array<number>(most).fill(move.power);

  const draw = typeof hits === "number" ? loadedDiceDraw(hits, luck) : undefined;
  if (draw !== undefined) {
    return {
      worst: best.slice(0, draw.min),
      best,
      averageShare: (draw.min + draw.max) / 2 / draw.max,
    };
  }

  // Each further hit of such a move rolls its own accuracy: only the first one is certain.
  if (move.perHitAccuracy === true && !luck.landsEveryHit && !isSureToTouch) {
    let expected = 0;
    let reached = 1;
    for (const power of best) {
      expected += power * reached;
      reached *= move.accuracy / 100;
    }
    return {
      worst: best.slice(0, 1),
      best,
      averageShare: sum(best) === 0 ? 1 : expected / sum(best),
    };
  }
  if (typeof hits === "number" || luck.landsEveryHit) {
    return {
      worst: best,
      best,
      averageShare: 1,
      ...(damage?.laterHitShare === undefined ? {} : { laterHitShare: damage.laterHitShare }),
    };
  }
  const averageHits = sum(
    MULTI_HIT_PROBABILITIES.map((chance, index) => chance * (hits.min + index)),
  );
  return { worst: best.slice(0, hits.min), best, averageShare: averageHits / hits.max };
}
