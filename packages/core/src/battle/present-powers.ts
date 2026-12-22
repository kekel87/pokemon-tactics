/** Cadeau (present), official draw: 40 % at 40, 30 % at 80, 10 % at 120, and the last 20 % heals. */
export const PRESENT_POWERS = [
  { below: 40, power: 40 },
  { below: 70, power: 80 },
  { below: 80, power: 120 },
] as const;
