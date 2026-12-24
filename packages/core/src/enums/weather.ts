export const Weather = {
  None: "none",
  Sun: "sun",
  Rain: "rain",
  Sandstorm: "sandstorm",
  Snow: "snow",
  /** Souffle Delta: it stands as long as a holder does, and no other weather replaces it. */
  StrongWinds: "strong-winds",
} as const;

export type Weather = (typeof Weather)[keyof typeof Weather];
