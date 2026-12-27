import type { HpLoss } from "@pokemon-tactic/core";

/** Share of max HP this amount represents, rounded to the nearest whole percent. */
export function hpPercent(amount: number, maxHp: number): number {
  return maxHp <= 0 ? 0 : Math.round((amount / maxHp) * 100);
}

/**
 * What a hit takes from an HP bar whose exact figures are hidden, in percent: "7–8", or a single number
 * when both bounds meet. A hit can't take more than the whole bar: past 100, the figure would only tell
 * how weak the target is. Shared by the forecast card and the label over the target, so that the two
 * never disagree.
 */
export function hpShareRange({ min, max }: HpLoss, maxHp: number, separator: string): string {
  const low = Math.min(100, hpPercent(min, maxHp));
  const high = Math.min(100, hpPercent(max, maxHp));
  return figureRange(low, high, separator);
}

/** "12" when both bounds meet, else "8–12". */
export function figureRange(low: number, high: number, separator: string): string {
  return low === high ? `${low}` : `${low}${separator}${high}`;
}
