/** Courbe d'expérience d'une espèce, noms de PokeAPI (`packages/data/reference/pokemon.json`, `growthRate`). */
export const GrowthRate = {
  Fast: "fast",
  Medium: "medium",
  MediumSlow: "medium-slow",
  Slow: "slow",
  Erratic: "slow-then-very-fast",
  Fluctuating: "fast-then-very-slow",
} as const;

export type GrowthRate = (typeof GrowthRate)[keyof typeof GrowthRate];

export const MAX_LEVEL = 100;

/** Expérience totale pour atteindre `level` (formules officielles des six courbes). */
export function experienceForLevel(rate: GrowthRate, level: number): number {
  if (level <= 1) {
    return 0;
  }
  const n = Math.min(level, MAX_LEVEL);
  const cube = n * n * n;
  switch (rate) {
    case GrowthRate.Fast:
      return Math.floor((4 * cube) / 5);
    case GrowthRate.Medium:
      return cube;
    case GrowthRate.MediumSlow:
      return Math.max(0, Math.floor((6 * cube) / 5 - 15 * n * n + 100 * n - 140));
    case GrowthRate.Slow:
      return Math.floor((5 * cube) / 4);
    case GrowthRate.Erratic:
      if (n < 50) {
        return Math.floor((cube * (100 - n)) / 50);
      }
      if (n < 68) {
        return Math.floor((cube * (150 - n)) / 100);
      }
      if (n < 98) {
        return Math.floor((cube * Math.floor((1911 - 10 * n) / 3)) / 500);
      }
      return Math.floor((cube * (160 - n)) / 100);
    case GrowthRate.Fluctuating:
      if (n < 15) {
        return Math.floor((cube * (Math.floor((n + 1) / 3) + 24)) / 50);
      }
      if (n < 36) {
        return Math.floor((cube * (n + 14)) / 50);
      }
      return Math.floor((cube * (Math.floor(n / 2) + 32)) / 50);
  }
}

/** Niveau atteint avec `experience` points sur la courbe `rate`. */
export function levelForExperience(rate: GrowthRate, experience: number): number {
  let level = 1;
  while (level < MAX_LEVEL && experienceForLevel(rate, level + 1) <= experience) {
    level++;
  }
  return level;
}
