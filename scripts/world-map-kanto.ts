import { PlaceStyle } from "../packages/core/src/adventure/place-style.js";
import { KANTO_FRAME } from "./world-map-frame.js";
import type { RegionMap } from "./world-map-region.js";

/** La carte de Kanto (plans 253 et 254) : ce que le prototype P10 ne dit pas. */
export const KANTO_MAP: RegionMap = {
  name: "Kanto",
  start: "pallet-town",
  module: "kanto-map.ts",
  constant: "kantoMap",
  frame: KANTO_FRAME,
  placeKeys: {
    "Bourg Palette": "pallet-town",
    Jadielle: "viridian-city",
    Argenta: "pewter-city",
    Azuria: "cerulean-city",
    Lavanville: "lavender-town",
    "Carmin sur Mer": "vermilion-city",
    Céladopole: "celadon-city",
    Parmanie: "fuchsia-city",
    Safrania: "saffron-city",
    "Cramois'Île": "cinnabar-island",
    "Plateau Indigo": "indigo-plateau",
    "Forêt de Jade": "viridian-forest",
    "Mont Sélénite": "mt-moon",
    "Grotte Sombre": "rock-tunnel",
    "Route Victoire": "victory-road",
    "Îles Écume": "seafoam-islands",
    "Grotte Taupiqueur": "digletts-cave",
    "Caverne Azurée": "cerulean-cave",
    Centrale: "power-plant",
    "Tour Pokémon": "pokemon-tower",
    "Parc Safari": "safari-zone",
    "Manoir Pokémon": "pokemon-mansion",
  },
  townSizes: {
    "pallet-town": "village",
    "lavender-town": "village",
    "cinnabar-island": "village",
    "indigo-plateau": "village",
    "viridian-city": "town",
    "pewter-city": "town",
    "fuchsia-city": "town",
    "cerulean-city": "city",
    "vermilion-city": "city",
    "celadon-city": "metropolis",
    "saffron-city": "metropolis",
  },
  // Les Souterrains, sans Pokémon (recette du 2026-12-01).
  removedPlaces: new Set(["Souterrain"]),
  // Recette du 2026-12-01 : la Caverne Azurée est au nord de la Route 4, à l'ouest d'Azuria, derrière le lac que
  // `scripts/world-map-relief.ts` creuse devant son entrée, d'où le Surf. La Tour Pokémon se colle à Lavanville
  // comme le Manoir Pokémon à Cramois'Île.
  movedPlaces: {
    "cerulean-cave": { x: 1318.8, y: 626, from: "route-4-5", kind: "surf" },
    "pokemon-tower": { x: 1621.8, y: 838 },
  },
  elbows: {
    "route-2-2>digletts-cave-route-2": [["from", "to"]],
    "route-10-1>power-plant": [["to", "from"]],
    "lavender-town>pokemon-tower": [["to", "from"]],
    "fuchsia-city>safari-zone": [["from", "to"]],
    "cinnabar-island>pokemon-mansion": [["to", "from"]],
  },
  // La montée d'Azuria à la Route 24.
  bridges: new Set(["cerulean-city>route-24-1"]),
  crossings: [
    {
      name: "viridian-forest",
      style: PlaceStyle.Forest,
      ends: ["route-2-1", "route-2-2"],
      removed: ["viridian-forest"],
      corners: [],
      entrances: {
        mouths: [
          { id: "viridian-forest-south", at: [827.4, 889.9] },
          { id: "viridian-forest-north", at: [827.4, 835.3] },
        ],
        outside: "road",
      },
      steps: [[827.4, 862.6]],
    },
    {
      name: "mt-moon",
      style: PlaceStyle.Cave,
      ends: ["route-4-1", "route-4-2"],
      removed: ["mt-moon"],
      corners: [],
      entrances: {
        mouths: [
          { id: "mt-moon-west", at: [1073.1, 698.8] },
          { id: "mt-moon-east", at: [1127.7, 698.8] },
        ],
        outside: "road",
      },
      steps: [[1100.4, 698.8]],
    },
    {
      name: "rock-tunnel",
      style: PlaceStyle.Cave,
      ends: ["route-10-1", "route-10-2"],
      removed: ["rock-tunnel"],
      corners: [],
      entrances: {
        mouths: [
          { id: "rock-tunnel-north", at: "route-10-1" },
          { id: "rock-tunnel-south", at: [1591.8, 753] },
        ],
        outside: "road",
      },
      steps: [[1591.8, 725.9]],
    },
    {
      name: "victory-road",
      style: PlaceStyle.Cave,
      ends: ["route-23-3", "indigo-plateau"],
      removed: ["victory-road"],
      corners: [],
      entrances: {
        mouths: [
          { id: "victory-road-south", at: [718.2, 780.7] },
          { id: "victory-road-north", at: [718.2, 726.1] },
        ],
        outside: "road",
      },
      steps: [[718.2, 753.4]],
    },
    {
      name: "seafoam-islands",
      style: PlaceStyle.Cave,
      ends: ["route-20-3", "route-20-5"],
      removed: ["seafoam-islands", "route-20-4"],
      corners: [
        [1040, 1299.4],
        [1040, 1400],
        [975, 1400],
        [975, 1299.4],
      ],
      entrances: {
        mouths: [
          { id: "seafoam-islands-east", at: [1040, 1299.4] },
          { id: "seafoam-islands-west", at: [975, 1299.4] },
        ],
        outside: "surf",
      },
      steps: [
        [1040, 1360],
        [1007.5, 1400],
        [975, 1360],
      ],
    },
    {
      // La Grotte Taupiqueur part à l'est de la Route 2, descend entre les Routes 2 et 17, passe la Route 17 et
      // file sous la baie, puis rejoint par le sud l'entrée de la Route 11, à l'est de Carmin sur Mer, en passant
      // sous le nom de la ville plutôt qu'à travers. Ses entrées viennent du prototype ; ses deux salles du milieu
      // sont sur la terre, de part et d'autre de la baie.
      name: "digletts-cave",
      style: PlaceStyle.Cave,
      ends: ["digletts-cave-route-2", "digletts-cave-route-11"],
      removed: [],
      corners: [
        [909, 797],
        [909, 944.5],
        [1250, 944.5],
        [1250, 1100],
        [1428, 1100],
      ],
      entrances: {
        mouths: [
          { id: "digletts-cave-route-2", at: "digletts-cave-route-2" },
          { id: "digletts-cave-route-11", at: "digletts-cave-route-11" },
        ],
        outside: "road",
      },
      steps: [
        [909, 870],
        [1360, 1100],
      ],
    },
  ],
};
