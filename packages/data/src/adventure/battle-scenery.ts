import { isSiteStep, type WorldMapNode, WorldMapNodeKind } from "@pokemon-tactic/core";

/** Le décor d'un combat d'Aventure (plan 335) ; la carte de combat de chacun est choisie par l'application. */
export const BattleScenery = {
  /** Une prairie, des ruines, un lieu à découvert. */
  Plain: "plain",
  /** Une route ordinaire : un chemin de terre entre l'herbe et les arbres. */
  Route: "route",
  /** Une Arène, une Ligue : le terrain officiel d'un combat de dresseurs. */
  Gym: "gym",
  /** L'intérieur d'un bâtiment, d'une tour, d'un repaire. */
  Building: "building",
  /** Une place de ville, dehors. */
  Town: "town",
  Forest: "forest",
  /** Une grotte, ou un terrain rocheux à ciel ouvert. */
  Rock: "rock",
  Water: "water",
  Desert: "desert",
  Snow: "snow",
  Volcano: "volcano",
  Swamp: "swamp",
} as const;
export type BattleScenery = (typeof BattleScenery)[keyof typeof BattleScenery];

/**
 * Les lieux d'une région dont le décor n'est pas celui de leur genre. Clé : l'identifiant d'une seule
 * étape (`route-111-4`), le lieu entier (`battleSceneryPlace`), ou le `site` de ses dresseurs.
 */
export type BattleSceneries = Readonly<Record<string, BattleScenery>>;

/** Le lieu dont un nœud fait partie : son nom, sa zone, sinon `route-<numéro>`, sans la région. */
export function battleSceneryPlace(node: WorldMapNode): string {
  return node.kind !== WorldMapNodeKind.Step || isSiteStep(node)
    ? node.name
    : (node.area ?? `route-${node.route}`);
}

/** L'exception de la région pour ce combat : le `site` passe avant l'étape, l'étape avant son lieu. */
export function battleSceneryException(
  sceneries: BattleSceneries,
  node: WorldMapNode,
  site?: string,
): BattleScenery | undefined {
  const siteScenery = site === undefined ? undefined : sceneries[site];
  return siteScenery ?? sceneries[node.id] ?? sceneries[battleSceneryPlace(node)];
}

const { Plain, Route, Gym, Building, Town, Forest, Rock, Water, Desert, Snow, Volcano, Swamp } =
  BattleScenery;

// Terrain de chaque lieu : pages de Bulbapedia, relevé du 2026-12-25 (plan 335).

export const KANTO_SCENERIES: BattleSceneries = {
  "route-2": Forest,
  "route-9": Rock,
  // Un long ponton au-dessus de l'eau.
  "route-12": Water,
  // La plage au sud de Parmanie.
  "route-19": Water,
  "pokemon-mansion": Building,
  // Le rival se bat dans le labo du Prof. Chen.
  "pallet-town": Building,
};

export const JOHTO_SCENERIES: BattleSceneries = {
  "route-45": Rock,
  "ice-path": Snow,
  // La plage d'Oliville.
  "route-40": Water,
};

export const HOENN_SCENERIES: BattleSceneries = {
  // Entre les deux passages qui demandent les Lunettes Sable.
  "route-111-4": Desert,
  "desert-ruins": Desert,
  "route-112": Rock,
  "mt-chimney": Volcano,
  "fiery-path": Volcano,
  "route-119": Forest,
  "route-120": Forest,
  "route-123": Forest,
  // Une épave et un cimetière en étages : l'icône de grotte n'en fait pas des grottes.
  "abandoned-ship": Building,
  "mt-pyre": Building,
  "mt-pyre-summit": Plain,
  // Timmy attend devant l'Arène.
  "wally-mauville": Town,
};

export const SINNOH_SCENERIES: BattleSceneries = {
  "route-216": Snow,
  "route-217": Snow,
  "lake-acuity": Snow,
  "great-marsh": Swamp,
  // L'arrivée à Verchamps : ses bourbiers gardent la forêt, la Tourbière y rendait les combats trop longs.
  "route-212-6": Forest,
  "route-212-7": Forest,
  "route-207": Rock,
  "route-211": Rock,
  "route-213": Water,
  "route-219": Water,
  "route-228": Desert,
  "route-227": Rock,
  "stark-mountain": Volcano,
  // Les hautes herbes sont dehors, autour des éoliennes et de la forge.
  "valley-windworks": Plain,
  "fuego-ironworks": Plain,
  "floaroma-meadow": Plain,
  "celestic-ruins": Plain,
  // Les sbires barrent la rue, devant la porte.
  "jubilife-galactic": Town,
  "veilstone-warehouse": Town,
};

export const UNOVA_SCENERIES: BattleSceneries = {
  "route-2": Forest,
  "route-4": Desert,
  "desert-resort": Desert,
  "relic-castle": Desert,
  "route-5": Forest,
  // Des flaques, pas un marais.
  "route-8": Forest,
  "moor-of-icirrus": Swamp,
  "route-9": Forest,
  "route-13": Water,
  "route-18": Rock,
  // Les hangars sont dehors ; la Team Plasma se cache dans un conteneur.
  "cold-storage": Plain,
  "cold-storage-plasma": Building,
  "castelia-dancers": Town,
  "nimbasa-plasma": Town,
  "unova-cynthia-villa": Building,
};

export const KALOS_SCENERIES: BattleSceneries = {
  "route-9": Rock,
  "route-13": Desert,
  // Un sentier de forêt détrempé.
  "route-14": Forest,
  "route-17": Snow,
  "frost-cavern": Snow,
  "route-20": Forest,
  "lost-hotel": Building,
};

export const ALOLA_SCENERIES: BattleSceneries = {
  "route-7": Rock,
  "route-12": Rock,
  "wela-volcano-park": Volcano,
  "haina-desert": Desert,
  "route-14": Water,
  "mount-lanakila": Snow,
  // Des prés et un ranch, sans arbres.
  "melemele-meadow": Plain,
  "paniola-ranch": Plain,
  "ulaula-meadow": Plain,
  "poni-wilds": Plain,
  "poni-plains": Plain,
  "poni-meadow": Plain,
  "akala-outskirts": Plain,
  // Une plage d'hôtel, un autel et des sommets : l'icône de tour ou d'usine n'en fait pas des intérieurs.
  "hano-grand-resort": Plain,
  "altar-of-the-sunne": Plain,
  "blush-mountain": Plain,
  "mount-hokulani": Plain,
  "trial-sophocles": Building,
  "thrifty-megamart": Building,
  "shady-house": Building,
};

export const GALAR_SCENERIES: BattleSceneries = {
  "route-6": Desert,
  "route-7": Forest,
  // La fin enneigée, juste avant Ludester.
  "galar-route-8-4": Snow,
  "galar-route-9-1": Snow,
  "galar-route-9-2": Snow,
  "galar-route-9-3": Snow,
  "route-10": Snow,
  // La descente vers Winscor n'a plus de neige.
  "galar-route-10-6": Route,
  "dusty-bowl": Desert,
  // Les prairies des Terres Sauvages.
  "rolling-fields": Plain,
  "bridge-field": Plain,
  "hammerlocke-hills": Plain,
  "motostoke-outskirts": Plain,
  // Le stade de Winscor, rivaux compris.
  "galar-semifinals": Gym,
  "galar-finals": Gym,
  // La rue couverte de Smashings.
  "spikemuth-yell": Town,
};

export const PALDEA_SCENERIES: BattleSceneries = {
  "asado-desert": Desert,
  "glaseado-mountain": Snow,
  "glaseado-gym": Snow,
  "south-three": Rock,
  "east-three": Rock,
  "north-one": Rock,
  "socarrat-trail": Forest,
  "north-two": Forest,
  "paldea-elite-four": Gym,
  // Devant l'école et dans sa cour.
  "academy-gate": Town,
  "star-finale": Town,
};
