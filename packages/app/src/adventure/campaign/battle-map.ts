import { isSiteStep, PlaceStyle, type WorldMapNode, WorldMapNodeKind } from "@pokemon-tactic/core";
import {
  type AdventureTrainer,
  type BattleSceneries,
  BattleScenery,
  battleSceneryException,
  battleSceneryPlace,
} from "@pokemon-tactic/data";

/** La carte de combat de chaque décor (`question-ouverte-cartes-de-combat-du-solo` reste ouverte). */
export const SCENERY_MAPS: Readonly<Record<BattleScenery, string>> = {
  [BattleScenery.Plain]: "simple-arena",
  [BattleScenery.Route]: "route",
  [BattleScenery.Gym]: "gym",
  [BattleScenery.Building]: "building",
  [BattleScenery.Town]: "town",
  [BattleScenery.Forest]: "forest",
  [BattleScenery.Rock]: "cramped-cave",
  [BattleScenery.Water]: "naval-arena",
  [BattleScenery.Desert]: "desert",
  [BattleScenery.Snow]: "toundra",
  [BattleScenery.Volcano]: "volcano",
  [BattleScenery.Swamp]: "swamp",
};

/**
 * Les lieux qui ont leur propre carte, par `site` ou par lieu (`battleSceneryPlace`), et pour quel
 * décor : le Rival d'Azuria se bat dans la rue, pas dans la piscine d'Ondine.
 */
export const PLACE_MAPS: Readonly<Record<string, Partial<Record<BattleScenery, string>>>> = {
  "rocket-hideout": { [BattleScenery.Building]: "repaire-rocket" },
  "azalea-town": { [BattleScenery.Town]: "rue-ecorcia" },
  "ilex-forest": { [BattleScenery.Forest]: "bois-aux-chenes" },
  "slateport-city": { [BattleScenery.Town]: "port-poivressel" },
  "lake-acuity": { [BattleScenery.Snow]: "lac-savoir" },
  "reflection-cave": { [BattleScenery.Rock]: "grotte-miroitante" },
  "hano-beach": { [BattleScenery.Water]: "plage-hano-hano" },
};

/** La salle des Arènes qui ont mieux que l'Arène officielle : celle de leur type, ou un terrain dehors. */
export const GYM_MAPS: ReadonlyMap<string, string> = new Map(
  Object.entries({
    "arene-roche": ["pewter-city", "rustboro-city", "oreburgh-city", "cyllage-city"],
    "arene-eau": ["cerulean-city", "sootopolis-city", "pastoria-city"],
    "arene-electrik": [
      "vermilion-city",
      "mauville-city",
      "sunyshore-city",
      "nimbasa-city",
      "lumiose-city",
    ],
    "arene-glace": ["mahogany-town", "snowpoint-city", "icirrus-city", "snowbelle-city"],
    "arene-combat": ["cianwood-city", "dewford-town", "veilstone-city", "shalour-city"],
    "arene-plante": ["celadon-city", "eterna-city", "coumarine-city"],
    "arene-psy": ["saffron-city", "mossdeep-city", "anistar-city"],
    "arene-insecte": ["azalea-town", "castelia-city", "santalune-city"],
    "arene-vol": ["violet-city", "fortree-city", "mistralton-city"],
    "arene-feu": ["cinnabar-island", "lavaridge-town"],
    "arene-spectre": ["ecruteak-city", "hearthome-city"],
    "arene-dragon": ["blackthorn-city", "opelucid-city"],
    "arene-acier": ["olivine-city", "canalave-city"],
    // Les stades de Galar, les terrains de Paldea et l'estrade du Doyen d'Alola sont en plein air.
    "simple-arena": [
      "turffield",
      "hulbury",
      "motostoke",
      "stow-on-side",
      "ballonlea",
      "circhester",
      "hammerlocke",
      "wyndon",
      "cortondo",
      "artazon",
      "levincia",
      "cascarrafa",
      "alfornada",
      "iki-town",
    ],
    // Peterson chante dans sa ruelle, Laïm sur une scène enneigée.
    town: ["spikemuth"],
    toundra: ["montenevera"],
  }).flatMap(([map, places]) => places.map((place) => [place, map] as const)),
);

const STYLE_SCENERIES: Readonly<Record<PlaceStyle, BattleScenery>> = {
  [PlaceStyle.Cave]: BattleScenery.Rock,
  [PlaceStyle.Forest]: BattleScenery.Forest,
  [PlaceStyle.Lake]: BattleScenery.Water,
  [PlaceStyle.Tower]: BattleScenery.Building,
  [PlaceStyle.Plant]: BattleScenery.Building,
  [PlaceStyle.Ruins]: BattleScenery.Plain,
};

/** Le décor d'une ville, d'après qui l'on y affronte : `site` nomme un bâtiment, sauf ceux de la Ligue. */
function townScenery(lead: AdventureTrainer | undefined): BattleScenery {
  switch (lead?.kind) {
    case "elite-four":
    case "champion":
      return BattleScenery.Gym;
    // Hors d'un bâtiment, les dresseurs d'une ville sont les élèves de son Arène.
    case "gym-leader":
    case "route":
      return lead.site === undefined ? BattleScenery.Gym : BattleScenery.Building;
    default:
      return lead?.site === undefined ? BattleScenery.Town : BattleScenery.Building;
  }
}

/** Le décor d'un genre de lieu, quand la région n'en dit rien. */
function defaultScenery(node: WorldMapNode, lead: AdventureTrainer | undefined): BattleScenery {
  if (node.kind === WorldMapNodeKind.Town) {
    return townScenery(lead);
  }
  if (node.kind === WorldMapNodeKind.Place || isSiteStep(node)) {
    return STYLE_SCENERIES[node.style];
  }
  return node.water === true ? BattleScenery.Water : BattleScenery.Route;
}

/** La carte d'un combat (plan 335) : son nœud sur la carte du monde, et le premier dresseur adverse. */
export function battleMapFor(
  sceneries: BattleSceneries,
  node: WorldMapNode,
  lead?: AdventureTrainer,
): string {
  const scenery = battleSceneryException(sceneries, node, lead?.site) ?? defaultScenery(node, lead);
  const place = battleSceneryPlace(node);
  const ofSite = lead?.site === undefined ? undefined : PLACE_MAPS[lead.site]?.[scenery];
  const ofPlace =
    scenery === BattleScenery.Gym ? GYM_MAPS.get(place) : PLACE_MAPS[place]?.[scenery];
  return ofSite ?? ofPlace ?? SCENERY_MAPS[scenery];
}
