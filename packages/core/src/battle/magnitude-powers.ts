/** Ampleur (magnitude), official draw: 5, 10, 20, 30, 20, 10 and 5 % from Ampleur 4 to Ampleur 10. */
export const MAGNITUDE_POWERS = [
  { below: 5, power: 10, level: 4 },
  { below: 15, power: 30, level: 5 },
  { below: 35, power: 50, level: 6 },
  { below: 65, power: 70, level: 7 },
  { below: 85, power: 90, level: 8 },
  { below: 95, power: 110, level: 9 },
  { below: 100, power: 150, level: 10 },
] as const;

/** The power a talent-boosted Ampleur is worth is a share of this one, its most frequent. */
export const USUAL_MAGNITUDE_POWER = 70;

export function drawMagnitude(random: () => number): (typeof MAGNITUDE_POWERS)[number] {
  const roll = random() * 100;
  return MAGNITUDE_POWERS.find(({ below }) => roll < below) ?? MAGNITUDE_POWERS[6];
}
