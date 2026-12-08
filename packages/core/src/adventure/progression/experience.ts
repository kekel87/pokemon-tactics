/** Diviseur de la formule des générations 1 à 4 (`baseExperience × niveau / 7`). */
const EXPERIENCE_DIVISOR = 7;
/** Bonus d'un adversaire de dresseur, comme dans le canon. */
const TRAINER_BONUS = 1.5;

/** Expérience donnée à chaque Pokémon de l'équipe par un adversaire mis hors de combat. */
export function experienceYield(
  baseExperience: number,
  foeLevel: number,
  fromTrainer: boolean,
): number {
  const raw = (baseExperience * foeLevel) / EXPERIENCE_DIVISOR;
  return Math.max(1, Math.floor(fromTrainer ? raw * TRAINER_BONUS : raw));
}
