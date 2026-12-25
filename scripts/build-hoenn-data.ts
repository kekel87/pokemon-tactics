/**
 * Écrit les rencontres sauvages et les dresseurs de Hoenn (plan 326) depuis la décompilation d'Émeraude :
 * `packages/data/src/adventure/hoenn-encounters.ts` et `hoenn-trainers.ts`.
 *
 * Source (hors git) : un clone de `pret/pokeemerald` au commit `POKEEMERALD_COMMIT`. Même règle que pour Johto
 * (`build-johto-data.ts`) : espèces, niveaux, places et primes viennent du jeu, les tables disent seulement quel
 * plan devient quel lieu. Un dresseur dont le combat est lancé par un script est nommé avec son plan, et
 * l'extraction s'arrête s'il n'y est pas.
 *
 * Usage : pnpm build-hoenn-data --sources <clone de pokeemerald>
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import type {
  AdventureTrainer,
  AdventureTrainerKind,
} from "../packages/data/src/adventure/adventure-trainer.js";
import { hoennMap } from "../packages/data/src/adventure/hoenn-map.js";
import type { WildEncounterSlot } from "../packages/data/src/adventure/wild-encounter.js";
import {
  type Draw,
  mergeDraws,
  type Placement,
  type PostedTrainer,
  placeAlongPath,
  routePlacement,
  speciesId,
  writeModule,
} from "./region-data.js";

const POKEEMERALD_COMMIT = "d2e25d26edb99e4341377c8c42af1c41e452a635";

const { values: options } = parseArgs({ options: { sources: { type: "string" } } });
if (options.sources === undefined) {
  throw new Error("Usage : pnpm build-hoenn-data --sources <clone de pokeemerald>");
}
const SOURCES = options.sources;
const read = (path: string): string => readFileSync(resolve(SOURCES, path), "utf8");

// Rencontres sauvages

type Medium = "land_mons" | "water_mons";
const GRASS: Medium = "land_mons";
const SURF: Medium = "water_mons";

interface WildMons {
  readonly mons: readonly {
    readonly min_level: number;
    readonly max_level: number;
    readonly species: string;
  }[];
}
type Encounters = { readonly map: string } & Partial<Readonly<Record<Medium, WildMons>>>;

/** Étape ou lieu → les plans du jeu dont il réunit les rencontres. Les autres routes suivent leur numéro. */
const ENCOUNTER_SOURCES: Readonly<Record<string, readonly [Medium, ...string[]]>> = {
  "granite-cave": [GRASS, "GRANITE_CAVE_1F", "GRANITE_CAVE_B1F", "GRANITE_CAVE_B2F"],
  "petalburg-woods-south": [GRASS, "PETALBURG_WOODS"],
  "petalburg-woods-2": [GRASS, "PETALBURG_WOODS"],
  "petalburg-woods-north": [GRASS, "PETALBURG_WOODS"],
  "rusturf-tunnel-west": [GRASS, "RUSTURF_TUNNEL"],
  "rusturf-tunnel-2": [GRASS, "RUSTURF_TUNNEL"],
  "rusturf-tunnel-east": [GRASS, "RUSTURF_TUNNEL"],
  "meteor-falls-west": [GRASS, "METEOR_FALLS_1F_1R"],
  "meteor-falls-2": [GRASS, "METEOR_FALLS_1F_1R"],
  "meteor-falls-east": [GRASS, "METEOR_FALLS_1F_1R"],
  "fiery-path-south": [GRASS, "FIERY_PATH"],
  "fiery-path-2": [GRASS, "FIERY_PATH"],
  "fiery-path-north": [GRASS, "FIERY_PATH"],
  "victory-road-south": [GRASS, "VICTORY_ROAD_1F"],
  "victory-road-2": [GRASS, "VICTORY_ROAD_B1F"],
  "victory-road-north": [GRASS, "VICTORY_ROAD_B2F"],
  "mt-chimney": [GRASS, "JAGGED_PASS"],
  "hoenn-safari-zone": [
    GRASS,
    "SAFARI_ZONE_SOUTH",
    "SAFARI_ZONE_SOUTHWEST",
    "SAFARI_ZONE_NORTH",
    "SAFARI_ZONE_NORTHWEST",
  ],
  "abandoned-ship": [SURF, "ABANDONED_SHIP_ROOMS_B1F"],
  "new-mauville": [GRASS, "NEW_MAUVILLE_ENTRANCE", "NEW_MAUVILLE_INSIDE"],
  "mt-pyre": [GRASS, "MT_PYRE_1F", "MT_PYRE_3F", "MT_PYRE_EXTERIOR", "MT_PYRE_SUMMIT"],
  "shoal-cave": [GRASS, "SHOAL_CAVE_LOW_TIDE_ENTRANCE_ROOM", "SHOAL_CAVE_LOW_TIDE_ICE_ROOM"],
  "seafloor-cavern": [GRASS, "SEAFLOOR_CAVERN_ROOM1", "SEAFLOOR_CAVERN_ROOM5"],
  "cave-of-origin": [GRASS, "CAVE_OF_ORIGIN_ENTRANCE", "CAVE_OF_ORIGIN_1F"],
  "sky-pillar": [GRASS, "SKY_PILLAR_1F", "SKY_PILLAR_3F", "SKY_PILLAR_5F"],
  // La rive d'Éternara, au pied de la cascade.
  "route-128-2": [SURF, "ROUTE128"],
};

const encounterGroup = (
  JSON.parse(read("src/data/wild_encounters.json")) as {
    wild_encounter_groups: {
      fields: { type: string; encounter_rates: number[] }[];
      encounters: Encounters[];
    }[];
  }
).wild_encounter_groups[0];
if (encounterGroup === undefined) {
  throw new Error("wild_encounters.json sans rencontres");
}
const encountersByMap = Map.groupBy(encounterGroup.encounters, ({ map }) => map);
const weightsOf = (medium: Medium): readonly number[] =>
  encounterGroup.fields.find(({ type }) => type === medium)?.encounter_rates ?? [];

function drawsOf(map: string, medium: Medium): Draw[] {
  const mons = encountersByMap.get(`MAP_${map}`)?.[0]?.[medium]?.mons;
  if (mons === undefined) {
    throw new Error(`plan sans rencontres : ${map} (${medium})`);
  }
  const weights = weightsOf(medium);
  return mons.map((slot, index) => ({
    species: speciesId(slot.species),
    min: slot.min_level,
    max: slot.max_level,
    weight: weights[index] ?? 0,
  }));
}

function buildEncounters(): Record<string, WildEncounterSlot[]> {
  const result: Record<string, WildEncounterSlot[]> = {};
  for (const node of hoennMap.nodes) {
    const known = ENCOUNTER_SOURCES[node.id];
    const route = "route" in node && !("name" in node) ? node.route : undefined;
    if (known === undefined && route === undefined) {
      continue;
    }
    const [medium, ...maps] = known ?? ["water" in node ? SURF : GRASS, `ROUTE${route}`];
    result[node.id] = mergeDraws(maps.flatMap((map) => drawsOf(map, medium)));
  }
  return result;
}

// Dresseurs

const site = (node: string, id: string): Placement => ({ nodes: [node], site: id });

/** Plan du jeu → étapes qui se partagent ses dresseurs, dans l'ordre du chemin. Les routes suivent leur numéro. */
const TRAINER_PLACES: Readonly<Record<string, Placement>> = {
  // À l'est de l'eau : on n'y vient pas avant Lavandia.
  Route103: { nodes: ["route-103-3", "route-103-4"] },
  Route104: { nodes: ["route-104-1", "route-104-2"] },
  Route109_SeashoreHouse: site("slateport-city", "seashore-house"),
  Route110_TrickHousePuzzle1: site("route-110-2", "trick-house"),
  Route114: { nodes: ["route-114-1", "route-114-2", "route-114-3"] },
  Route115: { nodes: ["route-115-1", "route-115-2"] },
  Route119_WeatherInstitute_1F: site("route-119-5", "weather-institute"),
  Route119_WeatherInstitute_2F: site("route-119-5", "weather-institute"),
  Route128: { nodes: ["route-128-1"] },
  PetalburgWoods: {
    nodes: ["petalburg-woods-south", "petalburg-woods-2", "petalburg-woods-north"],
  },
  RustboroCity_Gym: { nodes: ["rustboro-city"] },
  RusturfTunnel: { nodes: ["rusturf-tunnel-west"], site: "rusturf-tunnel" },
  DewfordTown_Gym: { nodes: ["dewford-town"] },
  SlateportCity_OceanicMuseum_2F: site("slateport-city", "oceanic-museum"),
  MauvilleCity_Gym: { nodes: ["mauville-city"] },
  MeteorFalls_1F_2R: { nodes: ["meteor-falls-2"] },
  MeteorFalls_StevensCave: site("meteor-falls-2", "steven-cave"),
  MtChimney: site("mt-chimney", "mt-chimney"),
  JaggedPass: site("mt-chimney", "jagged-pass"),
  LavaridgeTown_Gym_1F: { nodes: ["lavaridge-town"] },
  PetalburgCity_Gym: { nodes: ["petalburg-city"] },
  AbandonedShip_Rooms_1F: site("abandoned-ship", "abandoned-ship"),
  AbandonedShip_Rooms2_1F: site("abandoned-ship", "abandoned-ship"),
  AbandonedShip_Corridors_1F: site("abandoned-ship", "abandoned-ship"),
  AbandonedShip_Corridors_B1F: site("abandoned-ship", "abandoned-ship"),
  FortreeCity_Gym: { nodes: ["fortree-city"] },
  MtPyre_2F: site("mt-pyre", "mt-pyre"),
  MtPyre_3F: site("mt-pyre", "mt-pyre"),
  MtPyre_4F: site("mt-pyre", "mt-pyre"),
  MtPyre_5F: site("mt-pyre", "mt-pyre"),
  MtPyre_6F: site("mt-pyre", "mt-pyre"),
  MtPyre_Summit: site("mt-pyre", "mt-pyre-summit"),
  MagmaHideout_1F: site("mt-chimney", "magma-hideout"),
  MagmaHideout_2F_1R: site("mt-chimney", "magma-hideout"),
  MagmaHideout_2F_2R: site("mt-chimney", "magma-hideout"),
  MagmaHideout_3F_1R: site("mt-chimney", "magma-hideout"),
  MagmaHideout_3F_2R: site("mt-chimney", "magma-hideout"),
  MagmaHideout_4F: site("mt-chimney", "magma-hideout"),
  AquaHideout_1F: site("lilycove-city", "aqua-hideout"),
  AquaHideout_B1F: site("lilycove-city", "aqua-hideout"),
  AquaHideout_B2F: site("lilycove-city", "aqua-hideout"),
  LilycoveCity: { nodes: ["lilycove-city"] },
  MossdeepCity_Gym: { nodes: ["mossdeep-city"] },
  MossdeepCity_SpaceCenter_1F: site("mossdeep-city", "space-center"),
  MossdeepCity_SpaceCenter_2F: site("mossdeep-city", "space-center"),
  SeafloorCavern_Room1: site("seafloor-cavern", "seafloor-cavern"),
  SeafloorCavern_Room3: site("seafloor-cavern", "seafloor-cavern"),
  SeafloorCavern_Room4: site("seafloor-cavern", "seafloor-cavern"),
  SootopolisCity_Gym_B1F: { nodes: ["sootopolis-city"] },
  SootopolisCity_Gym_1F: { nodes: ["sootopolis-city"] },
  VictoryRoad_1F: { nodes: ["victory-road-south"] },
  VictoryRoad_B1F: { nodes: ["victory-road-2"] },
  VictoryRoad_B2F: { nodes: ["victory-road-north"] },
};

/** Dresseurs que leur plan ne suffit pas à placer. */
const MOVED: Readonly<Record<string, { readonly node: string; readonly site?: string }>> = {
  // Pêcheurs de la plage de Myokara, sur le chemin de la Grotte Granite ; le reste de la Route 106 est en mer.
  ELLIOT_1: { node: "granite-cave" },
  NED: { node: "granite-cave" },
  // Du côté de Vergazon, derrière les rochers du Tunnel.
  MIKE_2: { node: "rusturf-tunnel-east" },
  // Sur la plage de Poivressel : on y va à pied, le reste de la Route 109 est en mer.
  ...Object.fromEntries(
    ["HUEY", "EDMOND", "RICKY_1", "LOLA_1", "HAILEY", "CHANDLER"].map((constant) => [
      constant,
      { node: "slateport-city", site: "seashore-house" },
    ]),
  ),
  // Dans le désert, que la route contourne.
  ...Object.fromEntries(
    ["DREW", "BEAU", "HEIDI", "BRANDEN", "CELIA", "BRYAN"].map((constant) => [
      constant,
      { node: "route-111-4" },
    ]),
  ),
  // Il garde l'entrée de la planque, qui ne s'ouvre qu'avec l'Emblème Magma.
  GRUNT_JAGGED_PASS: { node: "mt-chimney", site: "magma-hideout" },
};

const TRICK_HOUSE =
  "les énigmes de la Maison des Pièges, une par badge : seule la première est reprise";
const SS_TIDAL = "le Marina mène à la Zone de Combat, après la Ligue";
/** Les plans dont les dresseurs ne sont pas repris, et pourquoi (plan 326). */
const LEFT_OUT: Readonly<Record<string, string>> = {
  ...Object.fromEntries(
    [2, 3, 4, 6, 7, 8].map((puzzle) => [`Route110_TrickHousePuzzle${puzzle}`, TRICK_HOUSE]),
  ),
  SSTidalLowerDeck: SS_TIDAL,
  SSTidalRooms: SS_TIDAL,
};

interface ScriptedTrainer {
  readonly trainer: string;
  /** Le plan du jeu dont le script lance le combat. */
  readonly map: string;
  readonly node: string;
  readonly site?: string;
  readonly kind: AdventureTrainerKind;
  readonly id?: string;
  readonly name?: string;
}

/** Le rival a le starter qui bat celui du joueur : l'équipe qui le contient → le starter du joueur. */
const PLAYER_STARTER: Readonly<Record<string, string>> = {
  treecko: "mudkip",
  grovyle: "mudkip",
  sceptile: "mudkip",
  torchic: "treecko",
  combusken: "treecko",
  blaziken: "treecko",
  mudkip: "torchic",
  marshtomp: "torchic",
  swampert: "torchic",
};

/** Le joueur est un garçon : le rival d'Émeraude est donc Flora. */
const rival = (place: string, map: string, node: string): ScriptedTrainer[] =>
  ["TREECKO", "TORCHIC", "MUDKIP"].map((starter) => ({
    trainer: `MAY_${place}_${starter}`,
    map,
    node,
    kind: "rival",
    id: `hoenn-rival-${place.toLowerCase().replaceAll("_", "-")}-vs-`,
    name: "Flora",
  }));
const wally = (
  trainer: string,
  map: string,
  node: string,
  id: string,
  siteId?: string,
): ScriptedTrainer => ({
  trainer,
  map,
  node,
  ...(siteId === undefined ? {} : { site: siteId }),
  kind: "route",
  id,
  name: "Timmy",
});
/** La famille après Victor : leur maison les enchaîne. */
const winstrate = (trainer: string, name: string): ScriptedTrainer => ({
  trainer,
  map: "Route111",
  node: "route-111-1",
  kind: "route",
  name: `Famille Stratège ${name}`,
});
const villain = (trainer: string, map: string, node: string, siteId?: string): ScriptedTrainer => ({
  trainer,
  map,
  node,
  kind: "rocket",
  ...(siteId === undefined ? {} : { site: siteId }),
});

/** Dans l'ordre du jeu : un lieu les range après ceux qui y sont postés. */
const SCRIPTED: readonly ScriptedTrainer[] = [
  ...rival("ROUTE_103", "Route103", "route-103-1"),
  villain("GRUNT_PETALBURG_WOODS", "PetalburgWoods", "petalburg-woods-2"),
  ...rival("RUSTBORO", "RustboroCity", "rustboro-city"),
  ...rival("ROUTE_110", "Route110", "route-110-2"),
  wally(
    "WALLY_MAUVILLE",
    "MauvilleCity",
    "mauville-city",
    "hoenn-wally-mauville",
    "wally-mauville",
  ),
  villain("GRUNT_MUSEUM_2", "SlateportCity_OceanicMuseum_2F", "slateport-city", "oceanic-museum"),
  winstrate("VICTORIA", "Victoria"),
  winstrate("VIVI", "Vivi"),
  winstrate("VICKY", "Vicky"),
  ...rival("ROUTE_119", "Route119", "route-119-6"),
  ...rival("LILYCOVE", "LilycoveCity", "lilycove-city"),
  villain("GRUNT_SPACE_CENTER_6", "MossdeepCity_SpaceCenter_2F", "mossdeep-city", "space-center"),
  villain("GRUNT_SPACE_CENTER_7", "MossdeepCity_SpaceCenter_2F", "mossdeep-city", "space-center"),
  villain("TABITHA_MOSSDEEP", "MossdeepCity_SpaceCenter_2F", "mossdeep-city", "space-center"),
  villain("MAXIE_MOSSDEEP", "MossdeepCity_SpaceCenter_2F", "mossdeep-city", "space-center"),
  villain("ARCHIE", "SeafloorCavern_Room9", "seafloor-cavern", "seafloor-cavern"),
  wally(
    "WALLY_VR_1",
    "VictoryRoad_1F",
    "victory-road-south",
    "hoenn-wally-victory-road",
    "wally-victory-road",
  ),
];

/** Champions, Conseil et Maître : postés ou lancés par un script, leur personne donne leur id. */
const PEOPLE: Readonly<Record<string, readonly [AdventureTrainerKind, string, string]>> = {
  ROXANNE_1: ["gym-leader", "leader-roxanne", "Roxanne"],
  BRAWLY_1: ["gym-leader", "leader-brawly", "Bastien"],
  WATTSON_1: ["gym-leader", "leader-wattson", "Voltère"],
  FLANNERY_1: ["gym-leader", "leader-flannery", "Adriane"],
  NORMAN_1: ["gym-leader", "leader-norman", "Norman"],
  WINONA_1: ["gym-leader", "leader-winona", "Alizée"],
  TATE_AND_LIZA_1: ["gym-leader", "leader-tate-and-liza", "Lévy et Tatia"],
  JUAN_1: ["gym-leader", "leader-juan", "Juan"],
  SIDNEY: ["elite-four", "hoenn-elite-four-sidney", "Damien"],
  PHOEBE: ["elite-four", "hoenn-elite-four-phoebe", "Spectra"],
  GLACIA: ["elite-four", "hoenn-elite-four-glacia", "Glacia"],
  DRAKE: ["elite-four", "hoenn-elite-four-drake", "Aragon"],
  WALLACE: ["elite-four", "hoenn-elite-four-wallace", "Marc"],
  // Pas du Conseil : l'ancien Maître se bat comme eux, après la Ligue.
  STEVEN: ["elite-four", "hoenn-elite-four-steven", "Pierre Rochard"],
};
const LEAGUE: readonly string[] = ["SIDNEY", "PHOEBE", "GLACIA", "DRAKE", "WALLACE"];
const LEAGUE_ROOM = /^EverGrandeCity_/;

/** Classe du jeu → la nôtre (`trainer-characters.ts`) et son nom français officiel (Bulbapedia). */
const CLASSES: Readonly<Record<string, readonly [string, string]>> = {
  AROMA_LADY: ["aroma-lady", "Aromathérapeute"],
  BATTLE_GIRL: ["battle-girl", "Combattante"],
  BEAUTY: ["beauty", "Canon"],
  BIRD_KEEPER: ["bird-keeper", "Oiseleur"],
  BLACK_BELT: ["black-belt", "Karatéka"],
  BUG_CATCHER: ["bug-catcher", "Scout"],
  BUG_MANIAC: ["bug-maniac", "Entomomaniac"],
  CAMPER: ["camper", "Campeur"],
  COLLECTOR: ["collector", "Collectionneur"],
  COOLTRAINER: ["cooltrainer", "Topdresseur"],
  COOLTRAINER_2: ["cooltrainer", "Topdresseur"],
  DRAGON_TAMER: ["dragon-tamer", "Dracologue"],
  EXPERT: ["expert", "Expert"],
  FISHERMAN: ["fisherman", "Pêcheur"],
  GENTLEMAN: ["gentleman", "Gentleman"],
  GUITARIST: ["guitarist", "Guitariste"],
  HEX_MANIAC: ["hex-maniac", "Mystimaniac"],
  HIKER: ["hiker", "Montagnard"],
  INTERVIEWER: ["interviewers", "Journalistes"],
  KINDLER: ["kindler", "Saltimbanque"],
  LADY: ["lady", "Mademoiselle"],
  LASS: ["lass", "Fillette"],
  NINJA_BOY: ["ninja-boy", "Ninja Amateur"],
  OLD_COUPLE: ["old-couple", "Vieux Couple"],
  PARASOL_LADY: ["parasol-lady", "Sœur Parasol"],
  PICNICKER: ["picnicker", "Pique-niqueuse"],
  PKMN_BREEDER: ["pokemon-breeder", "Éleveur"],
  PKMN_RANGER: ["pokemon-ranger", "Pokémon Ranger"],
  POKEFAN: ["pokefan", "Pokéfan"],
  POKEMANIAC: ["pokemaniac", "Pokémaniaque"],
  PSYCHIC: ["psychic", "Psy"],
  RICH_BOY: ["rich-boy", "Richard"],
  RUIN_MANIAC: ["ruin-maniac", "Ruinophile"],
  SAILOR: ["sailor", "Marin"],
  SCHOOL_KID: ["school-kid", "Élève"],
  SIS_AND_BRO: ["sis-and-bro", "Frère et Sœur"],
  SR_AND_JR: ["sr-and-jr", "Senior et Junior"],
  SWIMMER_F: ["swimmer", "Nageuse"],
  SWIMMER_M: ["swimmer", "Nageur"],
  TRIATHLETE: ["triathlete", "Triathlète"],
  TUBER_F: ["tuber", "Fille à la Bouée"],
  TUBER_M: ["tuber", "Garçon à la Bouée"],
  TWINS: ["twins", "Jumelles"],
  WINSTRATE: ["winstrate", "Famille Stratège"],
  YOUNGSTER: ["youngster", "Gamin"],
  YOUNG_COUPLE: ["young-couple", "Jeune Couple"],
  RIVAL: ["may", "Flora"],
  TEAM_AQUA: ["aqua-grunt", "Sbire de la Team Aqua"],
  TEAM_MAGMA: ["magma-grunt", "Sbire de la Team Magma"],
};

/** Les chefs des deux Teams, par leur nom dans le jeu : personnage, titre et nom français. */
const VILLAINS: Readonly<Record<string, readonly [string, string]>> = {
  MATT: ["matt", "Admin Team Aqua Matthieu"],
  SHELLY: ["shelly", "Admin Team Aqua Sarah"],
  ARCHIE: ["archie", "Leader Team Aqua Arthur"],
  TABITHA: ["tabitha", "Admin Team Magma Kelvin"],
  COURTNEY: ["courtney", "Admin Team Magma Courtney"],
  MAXIE: ["maxie", "Leader Team Magma Max"],
};

interface SourceTrainer {
  readonly className: string;
  readonly name: string;
  readonly double: boolean;
  readonly team: readonly { readonly species: string; readonly level: number }[];
}

const parties = new Map(
  [...read("src/data/trainer_parties.h").matchAll(/ (sParty_\w+)\[\] = \{(.*?)\n\};/gs)].map(
    ([, party = "", content = ""]) => {
      const levels = [...content.matchAll(/\.lvl = (\d+)/g)].map(([, level]) => Number(level));
      const species = [...content.matchAll(/\.species = (SPECIES_\w+)/g)].map(([, id = ""]) => id);
      return [
        party,
        species.map((id, index) => ({ species: speciesId(id), level: levels[index] ?? 0 })),
      ] as const;
    },
  ),
);

const sourceTrainers = new Map(
  [...read("src/data/trainers.h").matchAll(/\[TRAINER_(\w+)\] =\n {4}\{(.*?)\n {4}\},/gs)].map(
    ([, constant = "", content = ""]) => {
      const field = (pattern: RegExp): string => pattern.exec(content)?.[1] ?? "";
      const trainer: SourceTrainer = {
        className: field(/TRAINER_CLASS_(\w+)/),
        name: field(/trainerName = _\("(.*?)"\)/),
        double: field(/doubleBattle = (\w+)/) === "TRUE",
        team: parties.get(field(/(sParty_\w+)/)) ?? [],
      };
      return [constant, trainer] as const;
    },
  ),
);

/** La prime de chaque classe : le jeu paie 4 × cette valeur × le niveau du dernier Pokémon, le double à deux. */
const prizeValues = new Map(
  [...read("src/battle_main.c").matchAll(/\{TRAINER_CLASS_(\w+), (\d+)\}/g)].map(
    ([, name = "", value]) => [name, Number(value)] as const,
  ),
);
/** La valeur de la dernière ligne de la table, pour les classes qui n'y sont pas (`gTrainerMoneyTable`). */
const DEFAULT_PRIZE = 5;

const rewardOf = ({ className, double, team }: SourceTrainer): number =>
  4 * (prizeValues.get(className) ?? DEFAULT_PRIZE) * (team.at(-1)?.level ?? 0) * (double ? 2 : 1);

const properName = (name: string): string =>
  name
    .toLowerCase()
    .replace(/(^|[ -])\w/g, (letter) => letter.toUpperCase())
    .replace(/ (?:&|And) /, " et ");

function buildTrainer(
  constant: string,
  place: { readonly node: string; readonly site?: string },
  scripted?: ScriptedTrainer,
): AdventureTrainer {
  const source = sourceTrainers.get(constant);
  if (source === undefined || source.team.length === 0) {
    throw new Error(`dresseur sans équipe : ${constant}`);
  }
  const common = {
    nodeId: place.node,
    ...(place.site === undefined ? {} : { site: place.site }),
    team: source.team,
    reward: rewardOf(source),
  };
  const person = PEOPLE[constant];
  if (person !== undefined) {
    const [kind, id, name] = person;
    return { id, kind, classId: kind === "elite-four" ? "elite-four" : "leader", name, ...common };
  }
  const id = `hoenn-${constant.toLowerCase().replaceAll("_", "-")}`;
  const chief = VILLAINS[source.name];
  if (chief !== undefined) {
    return { id, kind: "rocket", classId: chief[0], name: chief[1], ...common };
  }
  const known = CLASSES[source.className];
  if (scripted?.name === undefined && known === undefined) {
    throw new Error(`classe sans traduction : ${source.className} (${constant})`);
  }
  const [classId, label] = known ?? ["wally", ""];
  const isGrunt = /^TEAM_/.test(source.className);
  const starter = PLAYER_STARTER[source.team.at(-1)?.species ?? ""] ?? "";
  return {
    id:
      scripted?.id === undefined ? id : `${scripted.id}${scripted.kind === "rival" ? starter : ""}`,
    kind: scripted?.kind ?? (isGrunt ? "rocket" : "route"),
    classId: scripted?.name === "Timmy" ? "wally" : classId,
    name: scripted?.name ?? (isGrunt ? label : `${label} ${properName(source.name)}`),
    ...common,
  };
}

interface MapEvents {
  readonly name: string;
  readonly object_events?: readonly {
    readonly script?: string;
    readonly x: number;
    readonly y: number;
  }[];
}

interface GameMap {
  readonly events: MapEvents;
  /** Étiquette d'un script → le premier dresseur dont il lance le combat ; les revanches viennent après. */
  readonly battles: ReadonlyMap<string, string>;
  readonly script: string;
}

const gameMaps: readonly GameMap[] = readdirSync(resolve(SOURCES, "data/maps"))
  .filter(
    (name) =>
      existsSync(resolve(SOURCES, "data/maps", name, "map.json")) &&
      existsSync(resolve(SOURCES, "data/maps", name, "scripts.inc")),
  )
  .sort((first, second) => first.localeCompare(second, "en", { numeric: true }))
  .map((name) => {
    const script = read(`data/maps/${name}/scripts.inc`);
    const battles = new Map(
      script.split(/^(?=\w+::?)/m).flatMap((section) => {
        const label = /^\w+/.exec(section)?.[0];
        const trainer = [...section.matchAll(/trainerbattle.*/g)]
          .flatMap(([line]) => [...line.matchAll(/TRAINER_(\w+)/g)].map(([, id = ""]) => id))
          .find((id) => sourceTrainers.has(id));
        return label === undefined || trainer === undefined ? [] : [[label, trainer] as const];
      }),
    );
    return {
      events: JSON.parse(read(`data/maps/${name}/map.json`)) as MapEvents,
      battles,
      script,
    };
  });

function postedOn({ events, battles }: GameMap): PostedTrainer[] {
  return (events.object_events ?? []).flatMap(({ script, x, y }) => {
    const constant = battles.get(script ?? "");
    return constant === undefined ? [] : [{ constant, x, y }];
  });
}

/** Un dresseur que seul un script lance (une porte, une embuscade) : placé au bout de son plan. */
function hiddenOn(map: GameMap, posted: readonly PostedTrainer[]): PostedTrainer[] {
  const known = new Set([
    ...posted.map(({ constant }) => constant),
    ...SCRIPTED.map(({ trainer }) => trainer),
  ]);
  return [...new Set(map.battles.values())]
    .filter((constant) => !known.has(constant) && !/^(?:BRENDAN|MAY)_/.test(constant))
    .filter((constant) => !known.has(constant.replace(/_[2-5]$/, "_1")))
    .map((constant) => ({ constant, x: Number.MAX_SAFE_INTEGER, y: Number.MAX_SAFE_INTEGER }));
}

function placementOf(name: string): Placement | undefined {
  if (LEAGUE_ROOM.test(name)) {
    return site("ever-grande-city", "hoenn-elite-four");
  }
  const route = /^Route(\d+)$/.exec(name)?.[1];
  return (
    TRAINER_PLACES[name] ??
    (route === undefined ? undefined : routePlacement(hoennMap, Number(route)))
  );
}

/** Dans un lieu, les sbires après les autres dresseurs, puis l'Admin, puis le Leader. */
function chiefRank({ kind, classId }: AdventureTrainer): number {
  if (kind !== "rocket") {
    return 0;
  }
  return classId.endsWith("-grunt") ? 1 : classId === "maxie" || classId === "archie" ? 3 : 2;
}

function buildTrainers(): { trainers: AdventureTrainer[]; leftOut: Map<string, number> } {
  const leftOut = new Map<string, number>();
  const placed = new Map<string, AdventureTrainer[]>();
  for (const map of gameMaps) {
    const { name } = map.events;
    const posted = postedOn(map);
    const all = [...posted, ...hiddenOn(map, posted)];
    if (all.length === 0 || /Battle(?!s)/.test(name)) {
      continue;
    }
    const placement = placementOf(name);
    if (placement === undefined) {
      if (LEFT_OUT[name] === undefined) {
        throw new Error(`plan sans place : ${name} (${all.length} dresseurs)`);
      }
      leftOut.set(name, all.length);
      continue;
    }
    placed.set(
      name,
      placeAlongPath(hoennMap, all, placement, true)
        .map(({ constant, node }) =>
          buildTrainer(
            constant,
            MOVED[constant] ?? {
              node,
              ...(placement.site === undefined ? {} : { site: placement.site }),
            },
          ),
        )
        .sort((first, second) => chiefRank(first) - chiefRank(second)),
    );
  }
  const scripted = SCRIPTED.map((entry) => {
    const map = gameMaps.find(({ events }) => events.name === entry.map);
    if (map === undefined || !new RegExp(`\\bTRAINER_${entry.trainer}\\b`).test(map.script)) {
      throw new Error(`${entry.trainer} n'est pas dans le script de ${entry.map}`);
    }
    return buildTrainer(entry.trainer, entry, entry);
  });
  const sitesInOrder = Object.keys(TRAINER_PLACES).flatMap((map) => placed.get(map) ?? []);
  const league = LEAGUE.flatMap((constant) =>
    [...placed.values()].flat().filter(({ id }) => id === PEOPLE[constant]?.[1]),
  );
  const onRoutes = [...placed]
    .filter(([map]) => TRAINER_PLACES[map] === undefined && !LEAGUE_ROOM.test(map))
    .flatMap(([, trainers]) => trainers);
  return { trainers: [...onRoutes, ...sitesInOrder, ...scripted, ...league], leftOut };
}

const source = `Source : pret/pokeemerald, commit ${POKEEMERALD_COMMIT.slice(0, 8)}`;
const encounters = buildEncounters();
writeModule(
  "hoenn-encounters.ts",
  `// Généré par scripts/build-hoenn-data.ts, ne pas éditer.
// Rencontres sauvages de Hoenn (herbe, grottes et eau). ${source}, wild_encounters.json.
// Le poids est en %.

import type { WildEncounterSlot } from "./wild-encounter";

export const HOENN_ENCOUNTERS: Readonly<Record<string, readonly WildEncounterSlot[]>> = ${JSON.stringify(encounters)};
`,
);
const { trainers, leftOut } = buildTrainers();
writeModule(
  "hoenn-trainers.ts",
  `// Généré par scripts/build-hoenn-data.ts, ne pas éditer.
// Dresseurs de Hoenn. ${source} : trainers.h, trainer_parties.h, plans et scripts (data/maps).
// Récompense = 4 x valeur de la classe x niveau du dernier Pokémon, doublée à deux (formule du jeu).
// Les prénoms des dresseurs de route sont ceux de la décompilation (EN), comme à Kanto.

import type { AdventureTrainer } from "./adventure-trainer";

export const HOENN_TRAINERS: readonly AdventureTrainer[] = ${JSON.stringify(trainers)};
`,
);
process.stdout.write(
  `${Object.keys(encounters).length} étapes avec des sauvages, ${trainers.length} dresseurs.\n`,
);
for (const [map, count] of leftOut) {
  process.stdout.write(`Écarté : ${map}, ${count} dresseurs (${LEFT_OUT[map]})\n`);
}
