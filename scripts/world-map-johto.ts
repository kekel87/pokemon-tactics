import { PlaceStyle } from "../packages/core/src/adventure/place-style.js";
import { WorldMapEdgeKind } from "../packages/core/src/adventure/world-map-edge-kind.js";
import { JOHTO_FRAME, WORLD_MAP_SCALE } from "./world-map-frame.js";
import type { AddedLink, Point, RegionMap } from "./world-map-region.js";

const round = (value: number): number => Math.round(value * 10) / 10;

/** Un point de la zone Japon du prototype, en pixels de la carte de Johto. */
const at = (x: number, y: number): Point => [
  round((x - JOHTO_FRAME.x) * WORLD_MAP_SCALE),
  round((y - JOHTO_FRAME.y) * WORLD_MAP_SCALE),
];
const placeAt = (x: number, y: number): { x: number; y: number } => {
  const [mapX, mapY] = at(x, y);
  return { x: mapX, y: mapY };
};

const road = (from: string, to: string): AddedLink => ({ from, to, kind: WorldMapEdgeKind.Road });
const access = (from: string, to: string): AddedLink => ({
  from,
  to,
  kind: WorldMapEdgeKind.Access,
});
const surf = (from: string, to: string): AddedLink => ({ from, to, kind: WorldMapEdgeKind.Surf });

/**
 * La carte de Johto (plan 322). Le prototype P10 place ses villes, ses étapes et ses lieux, sans numéroter les
 * routes : `stepsOfRoute` les range d'après les cartes de Cristal (`data/maps/landmarks.asm`, pret/pokecrystal).
 * Les Routes 26 et 27 suivent Cristal (la 27 vers l'est, la 26 vers le nord jusqu'à la Route Victoire) plutôt que
 * le détour du prototype. Les salles suivent les étages de HeartGold/SoulSilver.
 */
export const JOHTO_MAP: RegionMap = {
  name: "Johto",
  start: "new-bark-town",
  module: "johto-map.ts",
  constant: "johtoMap",
  frame: JOHTO_FRAME,
  placeKeys: {
    "Bourg Geon": "new-bark-town",
    "Ville Griotte": "cherrygrove-city",
    Mauville: "violet-city",
    Écorcia: "azalea-town",
    Doublonville: "goldenrod-city",
    Rosalia: "ecruteak-city",
    Oliville: "olivine-city",
    Irisia: "cianwood-city",
    Acajou: "mahogany-town",
    Ébènelle: "blackthorn-city",
    "Tour Chétiflor": "sprout-tower",
    "Ruines d'Alpha": "ruins-of-alph",
    "Puits Ramoloss": "slowpoke-well",
    "Tour Radio": "radio-tower",
    "Tour Carillon": "bell-tower",
    "Tour Cendrée": "burned-tower",
    Phare: "lighthouse",
    "Tourb'Îles": "whirl-islands",
    "Mont Creuset": "mt-mortar",
    "Lac Colère": "lake-of-rage",
    "Antre du Dragon": "dragons-den",
    "Plateau Indigo": "indigo-plateau",
  },
  townSizes: {
    "new-bark-town": "village",
    "azalea-town": "village",
    "mahogany-town": "village",
    "cherrygrove-city": "town",
    "cianwood-city": "town",
    "blackthorn-city": "town",
    "violet-city": "city",
    "olivine-city": "city",
    "ecruteak-city": "city",
    "goldenrod-city": "metropolis",
    "indigo-plateau": "village",
  },
  // Les lieux qu'on traverse deviennent des salles (`crossings`). La Tour de Combat n'a pas de combat de trame ;
  // le Mont Argenté ne s'ouvre, dans le jeu, qu'avec les badges de Kanto en plus.
  removedPlaces: new Set([
    "Caves Jumelles",
    "Bois aux Chênes",
    "Parc Naturel",
    "Route de Glace",
    "Antre Noir",
    "Tour de Combat",
    "Mont Argenté",
  ]),
  // Écartés des icônes de leur ville, et le lac ramené au bout de la Route 43.
  movedPlaces: {
    "burned-tower": placeAt(1050.4, 1856.3),
    "radio-tower": placeAt(1036.4, 2012.9),
    lighthouse: placeAt(984.4, 1925.4),
    "whirl-islands": placeAt(955.8, 2032.1),
    "mt-mortar": placeAt(1135.8, 1856.3),
    "lake-of-rage": placeAt(1202.4, 1835.4),
    "dragons-den": placeAt(1297.4, 1840.1),
  },
  elbows: {
    "violet-city>sprout-tower": [["to", "from"]],
    "route-32-2>ruins-of-alph": [["from", "to"]],
    "azalea-town>slowpoke-well": [["to", "from"]],
    "goldenrod-city>radio-tower": [["from", "to"]],
    "ecruteak-city>bell-tower": [["to", "from"]],
    "ecruteak-city>burned-tower": [["to", "from"]],
    "route-42-2>mt-mortar": [["to", "from"]],
    "blackthorn-city>dragons-den": [["from", "to"]],
    "route-26-5>route-26-6": [["to", "from"]],
  },
  bridges: new Set(),
  // Le Plateau Indigo est à Kanto dans le prototype : la Ligue est commune aux deux régions.
  sharedPlaces: new Set(["Plateau Indigo"]),
  stepsOfRoute: {
    29: [220, 240, 210, 236],
    30: [228, 192, 208],
    31: [229, 190, 212],
    32: [216, 198, 235, 215, 199, 233],
    33: [203, 234],
    34: [207, 223, 189],
    35: [225, 241, 206],
    36: [204, 232, 211],
    37: [197],
    38: [239, 205, 231],
    39: [209, 194],
    40: [193, 242, 243],
    41: [244, 245, 246],
    42: [195, 213, 196, 227],
    43: [214],
    44: [230, 201],
    45: [219, 200, 238, 218],
    46: [202, 221, 237],
  },
  movedSteps: {
    "route-43-1": at(1202.4, 1853.7),
    // Serrées pour laisser à la Route de Glace la place de ses quatre étages.
    "route-44-1": at(1224.4, 1872.1),
    "route-44-2": at(1242.4, 1872.1),
  },
  addedSteps: [
    { id: "route-27-1", route: 27, at: at(1335.8, 2058.8) },
    { id: "route-27-2", route: 27, at: at(1362.4, 2058.8) },
    { id: "route-27-3", route: 27, at: at(1442.4, 2058.8) },
    { id: "route-26-1", route: 26, at: at(1469.5, 2058.8) },
    { id: "route-26-2", route: 26, at: at(1469.5, 2024.3) },
    { id: "route-26-3", route: 26, at: at(1469.5, 1989.8) },
    { id: "route-26-4", route: 26, at: at(1469.5, 1955.3) },
    { id: "route-26-5", route: 26, at: at(1469.5, 1920.8) },
    { id: "route-26-6", route: 26, at: at(1509.1, 1886.3) },
    { id: "route-26-7", route: 26, at: at(1509.1, 1838.3) },
  ],
  addedLinks: [
    access("violet-city", "sprout-tower"),
    access("route-32-2", "ruins-of-alph"),
    access("azalea-town", "slowpoke-well"),
    access("goldenrod-city", "radio-tower"),
    access("ecruteak-city", "bell-tower"),
    access("ecruteak-city", "burned-tower"),
    access("olivine-city", "lighthouse"),
    access("route-42-2", "mt-mortar"),
    access("route-43-1", "lake-of-rage"),
    access("blackthorn-city", "dragons-den"),
    surf("route-40-1", "route-40-2"),
    surf("route-40-2", "route-40-3"),
    surf("route-40-3", "route-41-1"),
    surf("route-41-1", "route-41-2"),
    surf("route-41-2", "route-41-3"),
    surf("route-41-3", "cianwood-city"),
    surf("route-41-2", "whirl-islands"),
    surf("new-bark-town", "route-27-1"),
    road("route-27-1", "route-27-2"),
    road("route-27-3", "route-26-1"),
    road("route-26-1", "route-26-2"),
    road("route-26-2", "route-26-3"),
    road("route-26-3", "route-26-4"),
    road("route-26-4", "route-26-5"),
    road("route-26-5", "route-26-6"),
    road("route-26-6", "route-26-7"),
  ],
  crossings: [
    {
      name: "union-cave",
      style: PlaceStyle.Cave,
      ends: ["route-32-6", "route-33-1"],
      removed: [],
      corners: [],
      entrances: {
        mouths: [
          { id: "union-cave-north", at: at(1122.4, 2098.8) },
          { id: "union-cave-south", at: at(1122.4, 2125.4) },
        ],
        outside: "road",
      },
      steps: [at(1122.4, 2112.1)],
    },
    {
      name: "ilex-forest",
      style: PlaceStyle.Forest,
      ends: ["azalea-town", "route-34-1"],
      removed: [],
      corners: [at(1015.8, 2138.8)],
      entrances: {
        mouths: [
          { id: "ilex-forest-east", at: at(1036.4, 2138.8) },
          { id: "ilex-forest-north", at: at(1015.8, 2125.4) },
        ],
        outside: "road",
      },
      steps: [at(1015.8, 2138.8)],
    },
    {
      name: "national-park",
      style: PlaceStyle.Forest,
      ends: ["route-35-3", "route-36-1"],
      removed: [],
      corners: [at(1015.8, 1925.4)],
      entrances: {
        mouths: [
          { id: "national-park-south", at: at(1015.8, 1938.8) },
          { id: "national-park-east", at: at(1029.1, 1925.4) },
        ],
        outside: "road",
      },
      steps: [at(1015.8, 1925.4)],
    },
    {
      name: "ice-path",
      style: PlaceStyle.Cave,
      ends: ["route-44-2", "blackthorn-city"],
      removed: [],
      corners: [at(1242.4, 1845.4), at(1262.4, 1845.4), at(1262.4, 1872.1)],
      entrances: {
        mouths: [
          { id: "ice-path-west", at: at(1242.4, 1858.7) },
          { id: "ice-path-east", at: at(1262.4, 1858.7) },
        ],
        outside: "road",
      },
      steps: [at(1242.4, 1845.4), at(1262.4, 1845.4)],
    },
    {
      // Dans le jeu, le côté de la Route 31 et celui de la Route 45 se rejoignent en Surf.
      name: "dark-cave",
      style: PlaceStyle.Cave,
      ends: ["route-31-1", "route-45-3"],
      removed: [],
      corners: [],
      entrances: {
        mouths: [
          { id: "dark-cave-west", at: at(1200, 1952.1) },
          { id: "dark-cave-east", at: at(1258.2, 1952.1) },
        ],
        outside: "road",
      },
      steps: [at(1229.1, 1952.1)],
    },
    {
      name: "tohjo-falls",
      style: PlaceStyle.Cave,
      ends: ["route-27-2", "route-27-3"],
      removed: [],
      corners: [],
      entrances: {
        mouths: [
          { id: "tohjo-falls-west", at: at(1382.4, 2058.8) },
          { id: "tohjo-falls-east", at: at(1422.4, 2058.8) },
        ],
        outside: "road",
      },
      steps: [at(1402.4, 2058.8)],
    },
    {
      // Les mêmes nœuds qu'à Kanto, au même endroit.
      name: "victory-road",
      style: PlaceStyle.Cave,
      ends: ["route-26-7", "indigo-plateau"],
      removed: [],
      corners: [],
      entrances: {
        mouths: [
          { id: "victory-road-south", at: at(1509.1, 1790.4) },
          { id: "victory-road-north", at: at(1509.1, 1763.1) },
        ],
        outside: "road",
      },
      steps: [at(1509.1, 1776.7)],
    },
  ],
};
