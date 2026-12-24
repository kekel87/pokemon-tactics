export interface LevelUpMove {
  level: number;
  moveId: string;
}

export const MAX_KNOWN_MOVES = 4;

/** Le niveau des capacités qu'une espèce apprend au moment où elle évolue. */
const ON_EVOLVING = 0;

/** Les 4 dernières capacités apprises par niveau jusqu'à `level`, parmi celles que le moteur joue. */
export function movesKnownAtLevel(
  learnset: readonly LevelUpMove[],
  level: number,
  isPlayable: (moveId: string) => boolean,
): string[] {
  const known: string[] = [];
  for (const entry of learnset) {
    if (entry.level > level || !isPlayable(entry.moveId)) {
      continue;
    }
    const existing = known.indexOf(entry.moveId);
    if (existing !== -1) {
      known.splice(existing, 1);
    }
    known.push(entry.moveId);
  }
  return known.slice(-MAX_KNOWN_MOVES);
}

/** Capacités apprises en passant du niveau `fromLevel` (exclu) à `toLevel` (inclus). */
export function movesLearnedBetween(
  learnset: readonly LevelUpMove[],
  fromLevel: number,
  toLevel: number,
  isPlayable: (moveId: string) => boolean,
): string[] {
  const learned: string[] = [];
  for (const entry of learnset) {
    if (
      entry.level > fromLevel &&
      entry.level <= toLevel &&
      isPlayable(entry.moveId) &&
      !learned.includes(entry.moveId)
    ) {
      learned.push(entry.moveId);
    }
  }
  return learned;
}

/** Capacités proposées à un Pokémon qui vient d'évoluer : celles de l'évolution, puis celles de son niveau. */
export function movesLearnedOnEvolving(
  learnset: readonly LevelUpMove[],
  level: number,
  isPlayable: (moveId: string) => boolean,
): string[] {
  const learned = learnset
    .filter((entry) => entry.level === ON_EVOLVING || entry.level === level)
    .map((entry) => entry.moveId)
    .filter(isPlayable);
  return [...new Set(learned)];
}
