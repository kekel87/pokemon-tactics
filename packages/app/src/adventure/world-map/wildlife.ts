import { AdventureRegionId } from "@pokemon-tactic/data";

/** Une bande d'images tirée des sprites PMD (`scripts/pack-world-map.ts`) : les premières d'une animation, vers l'est. */
export interface WildlifeStrip {
  readonly animation: "FlapAround" | "Hover" | "Walk";
  readonly frames: number;
}

interface Flyer extends WildlifeStrip {
  /** Images par seconde, et amplitude du roulis en pixels de sprite. */
  readonly flapRate: number;
  readonly wobble: number;
}

const wings = (
  animation: Flyer["animation"],
  frames: number,
  { flapRate = 8, wobble = 2 }: Partial<Flyer> = {},
): Flyer => ({ animation, frames, flapRate, wobble });

const FLUTTER = { flapRate: 8, wobble: 5 };

/** Les Pokémon qui traversent le ciel, par espèce. */
export const FLYERS = {
  altaria: wings("Hover", 16),
  beautifly: wings("FlapAround", 3, FLUTTER),
  bombirdier: wings("Hover", 4),
  braviary: wings("Hover", 11),
  butterfree: wings("FlapAround", 3, FLUTTER),
  corviknight: wings("Hover", 11),
  corvisquire: wings("Hover", 11),
  cramorant: wings("Walk", 4),
  crobat: wings("Walk", 8, { flapRate: 12, wobble: 3 }),
  drifblim: wings("Walk", 8, { flapRate: 5, wobble: 5 }),
  fletchinder: wings("Hover", 16, { flapRate: 12 }),
  golbat: wings("Hover", 15, { flapRate: 12, wobble: 3 }),
  honchkrow: wings("Hover", 11),
  kilowattrel: wings("FlapAround", 2, { flapRate: 6 }),
  mothim: wings("Hover", 16, { flapRate: 12, wobble: 5 }),
  murkrow: wings("FlapAround", 3),
  noctowl: wings("Walk", 4),
  noivern: wings("Hover", 14, { flapRate: 10 }),
  oricorio: wings("Walk", 4, FLUTTER),
  pelipper: wings("Walk", 6),
  pidgeotto: wings("FlapAround", 2, { flapRate: 5 }),
  staraptor: wings("Hover", 11),
  swanna: wings("FlapAround", 2, { flapRate: 6 }),
  swellow: wings("FlapAround", 3),
  swoobat: wings("Hover", 15, { flapRate: 12, wobble: 4 }),
  talonflame: wings("Walk", 4),
  unfezant: wings("Hover", 11),
  vivillon: wings("FlapAround", 3, FLUTTER),
  wattrel: wings("FlapAround", 3),
  wingull: wings("Hover", 15, { flapRate: 10 }),
  zubat: wings("Hover", 15, { flapRate: 12, wobble: 3 }),
} as const satisfies Record<string, Flyer>;
export type FlyerSpecies = keyof typeof FLYERS;

interface Swimmer extends WildlifeStrip {
  /** Part du sprite sous l'eau : au plus large du corps, sinon le ventre arrondi se voit et l'animal flotte. */
  readonly draft: number;
}

const swim = (frames: number, draft: number): Swimmer => ({ animation: "Walk", frames, draft });

/** Les Pokémon qui nagent au large, par espèce. */
export const SWIMMERS = {
  alomomola: swim(12, 0.45),
  barraskewda: swim(6, 0.5),
  bruxish: swim(12, 0.45),
  clawitzer: swim(4, 0.4),
  dondozo: swim(12, 0.55),
  dragalge: swim(5, 0.45),
  finizen: swim(9, 0.5),
  gorebyss: swim(9, 0.42),
  gyarados: swim(4, 0.42),
  jellicent: swim(7, 0.45),
  lanturn: swim(4, 0.48),
  lapras: swim(4, 0.36),
  lumineon: swim(4, 0.5),
  mantine: swim(10, 0.55),
  milotic: swim(6, 0.4),
  tentacruel: swim(4, 0.42),
  veluza: swim(4, 0.5),
  wailmer: swim(7, 0.5),
  wailord: swim(12, 0.52),
} as const satisfies Record<string, Swimmer>;
export type SwimmerSpecies = keyof typeof SWIMMERS;

/** Qui vit au-dessus et au large d'une région : des espèces de ses jeux. */
export interface Wildlife {
  readonly day: readonly FlyerSpecies[];
  readonly night: readonly FlyerSpecies[];
  readonly sea: readonly SwimmerSpecies[];
}

export const WILDLIFE: Readonly<Record<AdventureRegionId, Wildlife>> = {
  [AdventureRegionId.Kanto]: {
    day: ["pidgeotto", "butterfree"],
    night: ["zubat", "golbat"],
    sea: ["lapras", "tentacruel", "gyarados"],
  },
  [AdventureRegionId.Johto]: {
    day: ["pidgeotto", "butterfree"],
    night: ["noctowl", "crobat", "murkrow"],
    sea: ["mantine", "lanturn", "lapras"],
  },
  [AdventureRegionId.Hoenn]: {
    day: ["swellow", "altaria", "pelipper", "wingull", "beautifly"],
    night: ["golbat", "crobat"],
    sea: ["wailmer", "wailord", "gorebyss", "milotic"],
  },
  [AdventureRegionId.Sinnoh]: {
    day: ["staraptor", "drifblim", "mothim"],
    night: ["honchkrow", "noctowl"],
    sea: ["mantine", "lumineon", "gyarados"],
  },
  [AdventureRegionId.Unova]: {
    day: ["unfezant", "swanna", "braviary"],
    night: ["swoobat"],
    sea: ["alomomola", "jellicent", "mantine"],
  },
  [AdventureRegionId.Kalos]: {
    day: ["talonflame", "fletchinder", "vivillon"],
    night: ["noivern"],
    sea: ["lapras", "clawitzer", "dragalge"],
  },
  [AdventureRegionId.Alola]: {
    day: ["oricorio", "wingull", "pelipper"],
    night: ["crobat", "noctowl"],
    sea: ["lapras", "bruxish", "wailmer", "mantine"],
  },
  [AdventureRegionId.Paldea]: {
    day: ["bombirdier", "kilowattrel", "wattrel"],
    night: ["murkrow"],
    sea: ["finizen", "dondozo", "veluza"],
  },
  [AdventureRegionId.Galar]: {
    day: ["corviknight", "corvisquire", "cramorant"],
    night: ["noctowl", "noivern"],
    sea: ["lapras", "barraskewda", "wailord"],
  },
};
