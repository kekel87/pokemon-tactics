/**
 * La valeur de personnalité des jeux, réduite au chiffre qui choisit entre Armulys et Blindalys (0 à 9, moitié
 * basse ou haute) : tirée une fois par Pokémon, jamais montrée. Seules les espèces à deux branches en ont une.
 */
export const PERSONALITY_VALUES = 10;

export type PersonalityHalf = "low" | "high";

/** Cette évolution est-elle celle de ce Pokémon ? Sans `half`, elle va à tous. */
export function suitsPersonality(half: PersonalityHalf | undefined, personality: number): boolean {
  return half === undefined || (half === "low") === personality < PERSONALITY_VALUES / 2;
}
