import { type LocalizedText, TerrainType } from "@pokemon-tactic/core";
import type { VisualTerrainGroup } from "./terrain-texture";

/** Which way a ramp goes down, as Tiled maps spell it. */
export const RAMP_DIRECTIONS = ["north", "south", "east", "west"] as const;
export type RampDirection = (typeof RAMP_DIRECTIONS)[number];

export const HALF_BLOCK_HEIGHT = 0.5;

/** One kind of block. A new look is a new block: there is no variant field on purpose. */
export interface BlockDefinition {
  readonly id: string;
  readonly name: LocalizedText;
  readonly terrain: TerrainType;
  readonly texture: VisualTerrainGroup;
  /** In cubes of 24 px. */
  readonly height: 1 | typeof HALF_BLOCK_HEIGHT;
  readonly slope: RampDirection | null;
  readonly isLiquid: boolean;
  /** Offered in the editor. Ramps are not: they only survive from an opened map. */
  readonly isPlaceable: boolean;
}

interface Material {
  readonly id: string;
  readonly texture: VisualTerrainGroup;
  readonly terrain: TerrainType;
  readonly full: LocalizedText;
  readonly half: LocalizedText;
}

const SOLID_MATERIALS: readonly Material[] = [
  {
    id: "grass",
    texture: "herbe",
    terrain: TerrainType.Normal,
    full: { fr: "Herbe", en: "Grass", es: "Hierba" },
    half: { fr: "Demi-herbe", en: "Half grass", es: "Media hierba" },
  },
  {
    id: "tall-grass",
    texture: "tall_grass",
    terrain: TerrainType.TallGrass,
    full: { fr: "Herbe haute", en: "Tall grass", es: "Hierba alta" },
    half: { fr: "Demi-herbe haute", en: "Half tall grass", es: "Media hierba alta" },
  },
  {
    id: "path",
    texture: "path",
    terrain: TerrainType.Normal,
    full: { fr: "Terre", en: "Dirt", es: "Tierra" },
    half: { fr: "Demi-terre", en: "Half dirt", es: "Media tierra" },
  },
  {
    id: "rock",
    texture: "roche",
    terrain: TerrainType.Normal,
    full: { fr: "Roche", en: "Rock", es: "Roca" },
    half: { fr: "Demi-roche", en: "Half rock", es: "Media roca" },
  },
  {
    id: "brick",
    texture: "brique",
    terrain: TerrainType.Normal,
    full: { fr: "Brique", en: "Brick", es: "Ladrillo" },
    half: { fr: "Demi-brique", en: "Half brick", es: "Medio ladrillo" },
  },
  {
    id: "paving",
    texture: "pave",
    terrain: TerrainType.Normal,
    full: { fr: "Pavé", en: "Paving", es: "Adoquín" },
    half: { fr: "Demi-pavé", en: "Half paving", es: "Medio adoquín" },
  },
  {
    id: "wood",
    texture: "wood",
    terrain: TerrainType.Normal,
    full: { fr: "Bois", en: "Wood", es: "Madera" },
    half: { fr: "Demi-bois", en: "Half wood", es: "Media madera" },
  },
  {
    id: "sand",
    texture: "sable",
    terrain: TerrainType.Sand,
    full: { fr: "Sable", en: "Sand", es: "Arena" },
    half: { fr: "Demi-sable", en: "Half sand", es: "Media arena" },
  },
  {
    id: "snow",
    texture: "snow",
    terrain: TerrainType.Snow,
    full: { fr: "Neige", en: "Snow", es: "Nieve" },
    half: { fr: "Demi-neige", en: "Half snow", es: "Media nieve" },
  },
  {
    id: "ice",
    texture: "ice",
    terrain: TerrainType.Ice,
    full: { fr: "Glace", en: "Ice", es: "Hielo" },
    half: { fr: "Demi-glace", en: "Half ice", es: "Medio hielo" },
  },
  {
    id: "magma",
    texture: "magma",
    terrain: TerrainType.Magma,
    full: { fr: "Magma", en: "Magma", es: "Magma" },
    half: { fr: "Demi-magma", en: "Half magma", es: "Medio magma" },
  },
  // Other looks of the grounds above, for the same rules of play.
  {
    id: "weathered-wood",
    texture: "weathered_wood",
    terrain: TerrainType.Normal,
    full: { fr: "Vieux bois", en: "Old wood", es: "Madera vieja" },
    half: { fr: "Demi-vieux bois", en: "Half old wood", es: "Media madera vieja" },
  },
  {
    id: "dark-wood",
    texture: "dark_wood",
    terrain: TerrainType.Normal,
    full: { fr: "Bois sombre", en: "Dark wood", es: "Madera oscura" },
    half: { fr: "Demi-bois sombre", en: "Half dark wood", es: "Media madera oscura" },
  },
  {
    id: "slab",
    texture: "slab",
    terrain: TerrainType.Normal,
    full: { fr: "Dalle", en: "Slab", es: "Losa" },
    half: { fr: "Demi-dalle", en: "Half slab", es: "Media losa" },
  },
  {
    id: "concrete",
    texture: "concrete",
    terrain: TerrainType.Normal,
    full: { fr: "Béton", en: "Concrete", es: "Hormigón" },
    half: { fr: "Demi-béton", en: "Half concrete", es: "Medio hormigón" },
  },
  {
    id: "tiling",
    texture: "tiling",
    terrain: TerrainType.Normal,
    full: { fr: "Carrelage", en: "Tiles", es: "Baldosas" },
    half: { fr: "Demi-carrelage", en: "Half tiles", es: "Medias baldosas" },
  },
  {
    id: "dry-grass",
    texture: "dry_grass",
    terrain: TerrainType.Normal,
    full: { fr: "Herbe sèche", en: "Dry grass", es: "Hierba seca" },
    half: { fr: "Demi-herbe sèche", en: "Half dry grass", es: "Media hierba seca" },
  },
  {
    id: "packed-dirt",
    texture: "packed_dirt",
    terrain: TerrainType.Normal,
    full: { fr: "Terre battue", en: "Packed dirt", es: "Tierra batida" },
    half: { fr: "Demi-terre battue", en: "Half packed dirt", es: "Media tierra batida" },
  },
  {
    id: "wet-sand",
    texture: "wet_sand",
    terrain: TerrainType.Sand,
    full: { fr: "Sable mouillé", en: "Wet sand", es: "Arena mojada" },
    half: { fr: "Demi-sable mouillé", en: "Half wet sand", es: "Media arena mojada" },
  },
  {
    id: "cave-rock",
    texture: "cave_rock",
    terrain: TerrainType.Normal,
    full: { fr: "Pierre de grotte", en: "Cave stone", es: "Piedra de cueva" },
    half: { fr: "Demi-pierre de grotte", en: "Half cave stone", es: "Media piedra de cueva" },
  },
  {
    id: "brown-rock",
    texture: "brown_rock",
    terrain: TerrainType.Normal,
    full: { fr: "Roche brune", en: "Brown rock", es: "Roca marrón" },
    half: { fr: "Demi-roche brune", en: "Half brown rock", es: "Media roca marrón" },
  },
  {
    id: "volcanic-rock",
    texture: "volcanic_rock",
    terrain: TerrainType.Normal,
    full: { fr: "Roche volcanique", en: "Volcanic rock", es: "Roca volcánica" },
    half: { fr: "Demi-roche volcanique", en: "Half volcanic rock", es: "Media roca volcánica" },
  },
  {
    id: "packed-snow",
    texture: "packed_snow",
    terrain: TerrainType.Snow,
    full: { fr: "Neige tassée", en: "Packed snow", es: "Nieve compacta" },
    half: { fr: "Demi-neige tassée", en: "Half packed snow", es: "Media nieve compacta" },
  },
];

/** Full cubes only: half blocks of liquid were removed from the game for good (decision #711). */
const LIQUID_MATERIALS: readonly Omit<Material, "half">[] = [
  {
    id: "water",
    texture: "water",
    terrain: TerrainType.Water,
    full: { fr: "Eau", en: "Water", es: "Agua" },
  },
  {
    id: "deep-water",
    texture: "deep_water",
    terrain: TerrainType.DeepWater,
    full: { fr: "Eau profonde", en: "Deep water", es: "Agua profunda" },
  },
  {
    id: "swamp",
    texture: "swamp",
    terrain: TerrainType.Swamp,
    full: { fr: "Marécage", en: "Swamp", es: "Ciénaga" },
  },
  {
    id: "lava",
    texture: "lava",
    terrain: TerrainType.Lava,
    full: { fr: "Lave", en: "Lava", es: "Lava" },
  },
  {
    id: "mud",
    texture: "mud",
    terrain: TerrainType.Swamp,
    full: { fr: "Vase", en: "Mud", es: "Fango" },
  },
];

function solidBlocks(material: Material): BlockDefinition[] {
  const { id, texture, terrain, full, half } = material;
  const shared = { terrain, texture, isLiquid: false } as const;
  return [
    { ...shared, id, name: full, height: 1, slope: null, isPlaceable: true },
    {
      ...shared,
      id: `${id}-half`,
      name: half,
      height: HALF_BLOCK_HEIGHT,
      slope: null,
      isPlaceable: true,
    },
    ...RAMP_DIRECTIONS.map(
      (slope): BlockDefinition => ({
        ...shared,
        id: `${id}-ramp-${slope}`,
        name: {
          fr: `${full.fr} (rampe)`,
          en: `${full.en} (ramp)`,
          es: `${full.es} (rampa)`,
        },
        height: HALF_BLOCK_HEIGHT,
        slope,
        isPlaceable: false,
      }),
    ),
  ];
}

export const BLOCK_CATALOG: readonly BlockDefinition[] = [
  ...SOLID_MATERIALS.flatMap(solidBlocks),
  ...LIQUID_MATERIALS.map(
    ({ id, texture, terrain, full }): BlockDefinition => ({
      id,
      name: full,
      terrain,
      texture,
      height: 1,
      slope: null,
      isLiquid: true,
      isPlaceable: true,
    }),
  ),
];

const BLOCK_BY_ID: ReadonlyMap<string, BlockDefinition> = new Map(
  BLOCK_CATALOG.map((block) => [block.id, block]),
);

export function findBlock(id: string): BlockDefinition | undefined {
  return BLOCK_BY_ID.get(id);
}

/** Throws on an unknown id: whoever holds a `CustomMap` holds ids already checked by its reader. */
export function getBlock(id: string): BlockDefinition {
  const block = BLOCK_BY_ID.get(id);
  if (block === undefined) {
    throw new Error(`Unknown block "${id}"`);
  }
  return block;
}

/** The block of a given look, height and slope: how an opened Tiled map becomes blocks. */
export function blockFor(
  texture: VisualTerrainGroup,
  height: number,
  slope: RampDirection | null,
): BlockDefinition | undefined {
  return BLOCK_CATALOG.find(
    (block) => block.texture === texture && block.height === height && block.slope === slope,
  );
}
