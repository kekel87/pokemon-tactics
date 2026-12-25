/**
 * Cadre de la carte dans la zone Japon du prototype P10 (pixels de zone) : Kanto, la mer et la terre qui
 * l'entourent, assez large pour que la caméra n'en montre jamais le bord jusqu'à 2560 × 1440 (plan 253).
 */
export const KANTO_FRAME = { x: 1150, y: 1400, width: 1300, height: 960 } as const;

/** Le cadre de Johto (plan 322), avec les mêmes marges que Kanto autour des villes et de la Ligue. */
export const JOHTO_FRAME = { x: 550, y: 1450, width: 1320, height: 1000 } as const;

/** Le cadre de Hoenn (plan 326) : il touche les bords gauche et bas de la zone, où il n'y a que la mer. */
export const HOENN_FRAME = { x: 0, y: 2075, width: 1300, height: 1120 } as const;

/** Le cadre de Sinnoh (plan 328) : il touche les bords haut et droit de la zone, où il n'y a que la mer. */
export const SINNOH_FRAME = { x: 1550, y: 0, width: 1300, height: 1000 } as const;

/** Pixels de carte par pixel de zone P10 : la carte est deux fois plus grande que Red et les icônes. */
export const WORLD_MAP_SCALE = 2;

/** Dossier hors git du prototype P10 (calques, sprites, `japon.json`). */
export const P10_DIR = "assets-src/references/aventure/poc-carte/iterations/p10-kanto";

/** Dossier hors git des sprites refaits pour le jeu (arbres, nuages, villes, lieux). */
export const P11_SPRITES_DIR =
  "assets-src/references/aventure/poc-carte/iterations/p11-kanto/sprites";
