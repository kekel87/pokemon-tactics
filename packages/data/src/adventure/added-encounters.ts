import type { WildEncounterSlot } from "./wild-encounter";

/** Des espèces ajoutées aux mêmes étapes, aux niveaux de l'étape. */
interface AddedWilds {
  readonly nodeIds: readonly string[];
  readonly species: readonly string[];
  /** Part du tirage, à côté des 100 % des jeux. */
  readonly weight: number;
}

const COMMON = 5;
const RARE = 2;

const steps = (prefix: string, first: number, last: number): string[] =>
  Array.from({ length: last - first + 1 }, (_, index) => `${prefix}-${first + index}`);

/**
 * Ce que les tables des jeux ne donnent pas (decision-1381) : les Pokémon qu'on y pêche, ceux de l'autre version, ceux
 * d'un œuf ou d'un arbre. Chacun vit où les jeux le montrent, ou au plus près. Les tables `*-encounters.ts` restent
 * celles des jeux : un script en écrit une partie.
 */
export const ADDED_WILDS = {
  kanto: [
    {
      nodeIds: [...steps("route-19", 1, 2), "route-20-1", "route-20-2", ...steps("route-21", 1, 2)],
      species: ["horsea", "shellder", "staryu"],
      weight: 12,
    },
    { nodeIds: steps("route-22", 1, 2), species: ["goldeen"], weight: COMMON },
    { nodeIds: steps("route-12", 1, 5), species: ["goldeen", "horsea"], weight: COMMON },
  ],
  johto: [
    { nodeIds: steps("route-40", 2, 3), species: ["corsola"], weight: 10 },
    { nodeIds: steps("route-41", 1, 3), species: ["chinchou"], weight: 10 },
    { nodeIds: steps("route-32", 4, 6), species: ["qwilfish"], weight: COMMON },
    { nodeIds: steps("route-42", 1, 4), species: ["aipom"], weight: COMMON },
    {
      nodeIds: ["ice-path-west", "ice-path-2", "ice-path-3", "ice-path-east"],
      species: ["smoochum"],
      weight: COMMON,
    },
  ],
  hoenn: [
    { nodeIds: steps("route-118", 1, 2), species: ["carvanha"], weight: COMMON },
    { nodeIds: steps("route-119", 1, 6), species: ["carvanha"], weight: COMMON },
    { nodeIds: steps("route-119", 3, 4), species: ["feebas"], weight: RARE },
    { nodeIds: ["route-124-1", "route-126-1"], species: ["clamperl", "relicanth"], weight: 8 },
    { nodeIds: steps("route-128", 1, 2), species: ["luvdisc"], weight: 10 },
  ],
  sinnoh: [
    {
      nodeIds: ["eterna-forest-south", "eterna-forest-2", "eterna-forest-north"],
      species: ["cherubi"],
      weight: COMMON,
    },
    { nodeIds: steps("route-222", 1, 3), species: ["glameow"], weight: COMMON },
    { nodeIds: steps("route-209", 1, 3), species: ["mime-jr", "happiny"], weight: RARE },
    // Ceux de Hisui, la Sinnoh d'autrefois.
    {
      nodeIds: ["mt-coronet-north-south", "mt-coronet-north-west"],
      species: ["sneasel-hisui"],
      weight: RARE,
    },
    { nodeIds: steps("route-230", 1, 3), species: ["qwilfish-hisui"], weight: RARE },
    { nodeIds: steps("route-226", 1, 3), species: ["basculin-white-striped"], weight: RARE },
    { nodeIds: steps("route-227", 1, 3), species: ["growlithe-hisui"], weight: RARE },
    { nodeIds: steps("route-222", 1, 3), species: ["voltorb-hisui"], weight: RARE },
    { nodeIds: steps("route-217", 1, 5), species: ["zorua-hisui"], weight: RARE },
  ],
  unova: [
    {
      nodeIds: [
        ...steps("unova-route-1", 1, 3),
        ...steps("unova-route-2", 1, 3),
        ...steps("unova-route-3", 1, 5),
      ],
      species: ["audino"],
      weight: COMMON,
    },
    {
      nodeIds: steps("unova-route-17", 1, 3),
      species: ["basculin", "basculin-blue-striped", "alomomola"],
      weight: 15,
    },
    { nodeIds: steps("unova-route-18", 1, 2), species: ["larvesta"], weight: RARE },
  ],
  kalos: [
    { nodeIds: steps("kalos-route-7", 1, 3), species: ["spritzee"], weight: COMMON },
    {
      nodeIds: [...steps("kalos-route-8", 1, 5), "azure-bay"],
      species: ["skrelp", "clauncher"],
      weight: COMMON,
    },
  ],
  alola: [
    { nodeIds: ["melemele-sea", "kalae-bay"], species: ["wishiwashi"], weight: 10 },
    { nodeIds: steps("alola-route-15", 1, 3), species: ["bruxish"], weight: 10 },
    {
      nodeIds: ["mount-lanakila-base", "mount-lanakila-2", "mount-lanakila-3"],
      species: ["drampa", "sandshrew-alola"],
      weight: COMMON,
    },
  ],
  galar: [
    { nodeIds: steps("galar-route-2", 1, 4), species: ["slowpoke-galar"], weight: RARE },
    {
      nodeIds: [
        "glimwood-tangle-south",
        "glimwood-tangle-2",
        "glimwood-tangle-3",
        "glimwood-tangle-north",
      ],
      species: ["ponyta-galar", "indeedee-f"],
      weight: COMMON,
    },
    {
      nodeIds: ["west-lake-axewell", "south-lake-miloch", ...steps("galar-route-9", 4, 7)],
      species: ["arrokuda"],
      weight: COMMON,
    },
    { nodeIds: steps("galar-route-3", 1, 3), species: ["sizzlipede"], weight: COMMON },
    { nodeIds: steps("galar-route-5", 1, 4), species: ["farfetch-d-galar"], weight: COMMON },
    { nodeIds: steps("galar-route-6", 1, 3), species: ["yamask-galar"], weight: COMMON },
    {
      nodeIds: steps("galar-route-9", 1, 7),
      species: ["corsola-galar", "eiscue"],
      weight: COMMON,
    },
    { nodeIds: steps("galar-route-10", 1, 6), species: ["duraludon"], weight: RARE },
    { nodeIds: ["lake-of-outrage"], species: ["dreepy"], weight: RARE },
  ],
  paldea: [
    {
      nodeIds: [...steps("west-two", 1, 2), ...steps("east-two", 1, 3), ...steps("east-one", 1, 3)],
      species: ["tauros-paldea-blaze", "tauros-paldea-aqua"],
      weight: RARE,
    },
    {
      nodeIds: ["casseroya-lake-4", "socarrat-trail-1"],
      species: ["finizen", "veluza", "dondozo"],
      weight: COMMON,
    },
    { nodeIds: steps("casseroya-lake", 5, 7), species: ["finizen"], weight: COMMON },
    {
      nodeIds: ["alfornada-cavern-east", "alfornada-cavern-2", "alfornada-cavern-west"],
      species: ["glimmet"],
      weight: COMMON,
    },
    { nodeIds: steps("glaseado-mountain", 1, 6), species: ["frigibax"], weight: RARE },
    { nodeIds: steps("asado-desert", 1, 4), species: ["gimmighoul-roaming"], weight: RARE },
    // De Septentria, une région que l'Aventure ne visite pas.
    {
      nodeIds: ["tagtree-thicket-south", "tagtree-thicket-2", "tagtree-thicket-north"],
      species: ["poltchageist"],
      weight: RARE,
    },
    {
      nodeIds: steps("area-zero", 1, 3),
      species: [
        "great-tusk",
        "flutter-mane",
        "roaring-moon",
        "iron-treads",
        "iron-bundle",
        "iron-hands",
        "iron-moth",
        "iron-thorns",
        "iron-valiant",
      ],
      weight: 1,
    },
  ],
} as const satisfies Readonly<Record<string, readonly AddedWilds[]>>;

/** Les tables d'une région, avec les espèces ajoutées. */
export function withAddedWilds(
  encounters: Readonly<Record<string, readonly WildEncounterSlot[]>>,
  added: readonly AddedWilds[],
): Readonly<Record<string, readonly WildEncounterSlot[]>> {
  const tables = { ...encounters };
  for (const { nodeIds, species, weight } of added) {
    for (const nodeId of nodeIds) {
      const table = tables[nodeId];
      const known = encounters[nodeId];
      if (table === undefined || known === undefined) {
        throw new Error(`No wild table to add to: ${nodeId}`);
      }
      const minLevel = Math.min(...known.map((slot) => slot.minLevel));
      const maxLevel = Math.max(...known.map((slot) => slot.maxLevel));
      tables[nodeId] = [
        ...table,
        ...species.map((id) => ({ species: id, minLevel, maxLevel, weight })),
      ];
    }
  }
  return tables;
}
