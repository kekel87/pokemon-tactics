export interface LevelUpMove {
  level: number;
  moveId: string;
}

export const MAX_KNOWN_MOVES = 4;

/** Le niveau des capacités qu'une espèce apprend au moment où elle évolue. */
const ON_EVOLVING = 0;

/** Tout ce qu'une espèce apprend jusqu'à `level`, dans l'ordre ; une capacité relue compte à sa dernière place. */
function movesLearnedUpTo(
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
  return known;
}

/** Les 4 dernières capacités apprises par niveau jusqu'à `level`, parmi celles que le moteur joue. */
export function movesKnownAtLevel(
  learnset: readonly LevelUpMove[],
  level: number,
  isPlayable: (moveId: string) => boolean,
): string[] {
  return movesLearnedUpTo(learnset, level, isPlayable).slice(-MAX_KNOWN_MOVES);
}

/**
 * Les capacités d'un Pokémon de dresseur : les 4 dernières, mais si aucune n'attaque, la plus ancienne
 * laisse sa place à la dernière attaque apprise, s'il y en a une.
 */
export function trainerMovesAtLevel(
  learnset: readonly LevelUpMove[],
  level: number,
  isPlayable: (moveId: string) => boolean,
  canAttack: (moveId: string) => boolean,
): string[] {
  const learned = movesLearnedUpTo(learnset, level, isPlayable);
  const known = learned.slice(-MAX_KNOWN_MOVES);
  const attack = learned.filter(canAttack).at(-1);
  return attack === undefined || known.includes(attack) ? known : [attack, ...known.slice(1)];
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
