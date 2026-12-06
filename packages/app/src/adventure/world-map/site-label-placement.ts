/**
 * Où se nomme un lieu traversé, s'il ne se nomme pas sous son entrée du haut : centré sous ses deux entrées,
 * centré entre elles, ou sous chacune, quand elles sont trop loin l'une de l'autre.
 */
export const SiteLabelPlacement = {
  Below: "below",
  Between: "between",
  Each: "each",
} as const;

export type SiteLabelPlacement = (typeof SiteLabelPlacement)[keyof typeof SiteLabelPlacement];
