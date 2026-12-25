/**
 * Écrit les rencontres sauvages et les dresseurs de Sinnoh (plan 328) depuis la décompilation de Platine :
 * `packages/data/src/adventure/sinnoh-encounters.ts` et `sinnoh-trainers.ts`.
 *
 * Source (hors git) : un clone de `pret/pokeplatinum` au commit `POKEPLATINUM_COMMIT`. Même règle que pour Johto et
 * Hoenn : espèces, niveaux, places et primes viennent du jeu, les tables disent seulement quel plan devient quel
 * lieu. Un dresseur dont le combat est lancé par un script est nommé avec son plan, et l'extraction s'arrête s'il
 * n'y est pas.
 *
 * Usage : pnpm build-sinnoh-data --sources <clone de pokeplatinum>
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import type {
  AdventureTrainer,
  AdventureTrainerKind,
} from "../packages/data/src/adventure/adventure-trainer.js";
import { sinnohMap } from "../packages/data/src/adventure/sinnoh-map.js";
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

const POKEPLATINUM_COMMIT = "fe02bc64bbfbb05a09bc08f19827ef176240696c";

const { values: options } = parseArgs({ options: { sources: { type: "string" } } });
if (options.sources === undefined) {
  throw new Error("Usage : pnpm build-sinnoh-data --sources <clone de pokeplatinum>");
}
const SOURCES = options.sources;
const read = (path: string): string => readFileSync(resolve(SOURCES, path), "utf8");
const MAPS = "res/field/maps";

// Rencontres sauvages

interface Encounters {
  readonly land_encounters: readonly { readonly level: number; readonly species: string }[];
  /** Les espèces des créneaux 3 et 4, le jour et la nuit ; le matin garde ceux de la table. */
  readonly day: readonly string[];
  readonly night: readonly string[];
  readonly surf_encounters: readonly {
    readonly level_min: number;
    readonly level_max: number;
    readonly species: string;
  }[];
}

const GRASS = "land";
const SURF = "surf";
/** La part de chaque créneau, en % (`src/overlay006/wild_encounters.c`). */
const GRASS_WEIGHTS = [20, 20, 10, 10, 10, 10, 5, 5, 4, 4, 1, 1];
const SURF_WEIGHTS = [60, 30, 5, 4, 1];
const FIRST_TIMED_SLOT = 2;

const each = <Value>(nodes: readonly string[], value: Value): Record<string, Value> =>
  Object.fromEntries(nodes.map((node) => [node, value]));
type EncounterSource = readonly [typeof GRASS | typeof SURF, ...string[]];

/** Étape ou lieu → les plans du jeu dont il réunit les rencontres. Les autres routes suivent leur numéro. */
const ENCOUNTER_SOURCES: Readonly<Record<string, EncounterSource>> = {
  "lake-verity": [GRASS, "lake_verity"],
  "lake-valor": [GRASS, "lake_valor", "valor_lakefront"],
  "lake-acuity": [GRASS, "lake_acuity"],
  "oreburgh-mine": [GRASS, "oreburgh_mine_b1f", "oreburgh_mine_b2f"],
  "valley-windworks": [GRASS, "valley_windworks_outside"],
  "fuego-ironworks": [GRASS, "fuego_ironworks_outside"],
  "wayward-cave": [GRASS, "wayward_cave_1f", "wayward_cave_b1f"],
  "lost-tower": [
    GRASS,
    "route_209_lost_tower_1f",
    "route_209_lost_tower_2f",
    "route_209_lost_tower_3f",
    "route_209_lost_tower_4f",
    "route_209_lost_tower_5f",
  ],
  "great-marsh": [
    GRASS,
    "great_marsh_1",
    "great_marsh_2",
    "great_marsh_3",
    "great_marsh_4",
    "great_marsh_5",
    "great_marsh_6",
  ],
  "iron-island": [
    GRASS,
    "iron_island_1f",
    "iron_island_b1f_left_room",
    "iron_island_b1f_right_room",
    "iron_island_b2f_left_room",
    "iron_island_b2f_right_room",
  ],
  "spear-pillar": [
    GRASS,
    "mt_coronet_3f",
    "mt_coronet_4f_rooms_1_and_2",
    "mt_coronet_5f",
    "mt_coronet_6f",
  ],
  "stark-mountain": [
    GRASS,
    "stark_mountain_outside",
    "stark_mountain_room_1",
    "stark_mountain_room_2",
  ],
  ...each<EncounterSource>(
    ["oreburgh-gate-west", "oreburgh-gate-2", "oreburgh-gate-east"],
    [GRASS, "oreburgh_gate_1f"],
  ),
  ...each<EncounterSource>(
    ["ravaged-path-south", "ravaged-path-2", "ravaged-path-north"],
    [GRASS, "ravaged_path"],
  ),
  ...each<EncounterSource>(
    ["eterna-forest-south", "eterna-forest-2", "eterna-forest-north"],
    [GRASS, "eterna_forest"],
  ),
  ...each<EncounterSource>(
    ["mt-coronet-south-west", "mt-coronet-south-2", "mt-coronet-south-east"],
    [GRASS, "mt_coronet_1f_south"],
  ),
  ...each<EncounterSource>(
    ["mt-coronet-tunnel-west", "mt-coronet-tunnel-2", "mt-coronet-tunnel-east"],
    [GRASS, "mt_coronet_1f_tunnel_room"],
  ),
  "mt-coronet-north-south": [GRASS, "mt_coronet_b1f"],
  "mt-coronet-north-2": [GRASS, "mt_coronet_1f_north_room_1"],
  "mt-coronet-north-west": [GRASS, "mt_coronet_1f_north_room_2"],
  "victory-road-south": [GRASS, "victory_road_1f"],
  "victory-road-2": [GRASS, "victory_road_b1f"],
  "victory-road-north": [GRASS, "victory_road_2f"],
  "route-204-1": [GRASS, "route_204_south"],
  "route-204-2": [GRASS, "route_204_north"],
  ...each<EncounterSource>(
    ["route-205-1", "route-205-2", "route-205-3"],
    [GRASS, "route_205_south"],
  ),
  "route-205-4": [GRASS, "route_205_north"],
  ...each<EncounterSource>(
    ["route-210-1", "route-210-2", "route-210-3", "route-210-4"],
    [GRASS, "route_210_south"],
  ),
  ...each<EncounterSource>(["route-210-5", "route-210-6"], [GRASS, "route_210_north"]),
  "route-211-1": [GRASS, "route_211_west"],
  "route-211-2": [GRASS, "route_211_east"],
  ...each<EncounterSource>(
    ["route-212-1", "route-212-2", "route-212-3"],
    [GRASS, "route_212_north"],
  ),
  ...each<EncounterSource>(
    ["route-212-4", "route-212-5", "route-212-6", "route-212-7"],
    [GRASS, "route_212_south"],
  ),
  "route-217-5": [GRASS, "acuity_lakefront"],
  "route-219-1": [SURF, "route_219"],
  ...each<EncounterSource>(["route-220-1", "route-220-2"], [SURF, "route_220"]),
  "route-223-1": [SURF, "route_223"],
};

function drawsOf(map: string, medium: EncounterSource[0]): Draw[] {
  const table = JSON.parse(read(`${MAPS}/${map}/encounters.json`)) as Encounters;
  const draws =
    medium === SURF
      ? table.surf_encounters.map((slot, index) => ({
          species: slot.species,
          min: slot.level_min,
          max: slot.level_max,
          weight: SURF_WEIGHTS[index] ?? 0,
        }))
      : table.land_encounters.flatMap(({ species, level }, index) => {
          const timed = [table.day, table.night].map(
            (moment) => moment[index - FIRST_TIMED_SLOT] ?? species,
          );
          // L'Aventure n'a pas d'horloge : le matin, le jour et la nuit à parts égales.
          return [species, ...timed].map((id) => ({
            species: id,
            min: level,
            max: level,
            weight: (GRASS_WEIGHTS[index] ?? 0) / (timed.length + 1),
          }));
        });
  if (draws.some(({ species }) => species === "SPECIES_NONE")) {
    throw new Error(`plan sans rencontres : ${map} (${medium})`);
  }
  return draws.map((draw) => ({ ...draw, species: speciesId(draw.species) }));
}

function buildEncounters(): Record<string, WildEncounterSlot[]> {
  const result: Record<string, WildEncounterSlot[]> = {};
  for (const node of sinnohMap.nodes) {
    const known = ENCOUNTER_SOURCES[node.id];
    const route = "route" in node && !("name" in node) ? node.route : undefined;
    if (known === undefined && route === undefined) {
      continue;
    }
    const [medium, ...maps] = known ?? ["water" in node ? SURF : GRASS, `route_${route}`];
    result[node.id] = mergeDraws(maps.flatMap((map) => drawsOf(map, medium)));
  }
  return result;
}

// Dresseurs

const site = (node: string, id: string): Placement => ({ nodes: [node], site: id });
const rooms = (...nodes: string[]): Placement => ({ nodes });

/** Plan du jeu → étapes qui se partagent ses dresseurs, dans l'ordre du chemin. Les routes suivent leur numéro. */
const TRAINER_PLACES: Readonly<Record<string, Placement>> = {
  oreburgh_gate_1f: rooms("oreburgh-gate-west", "oreburgh-gate-2", "oreburgh-gate-east"),
  oreburgh_mine_b2f: rooms("oreburgh-mine"),
  oreburgh_city_gym: rooms("oreburgh-city"),
  route_204_south: rooms("route-204-1"),
  route_204_north: rooms("route-204-2"),
  route_205_south: rooms("route-205-1", "route-205-2", "route-205-3"),
  valley_windworks_building: site("valley-windworks", "valley-windworks"),
  eterna_forest: rooms("eterna-forest-south", "eterna-forest-2", "eterna-forest-north"),
  route_205_north: rooms("route-205-4"),
  team_galactic_eterna_building_1f: site("eterna-city", "galactic-eterna-building"),
  team_galactic_eterna_building_2f: site("eterna-city", "galactic-eterna-building"),
  team_galactic_eterna_building_3f: site("eterna-city", "galactic-eterna-building"),
  route_211_west: rooms("route-211-1"),
  route_211_east: rooms("route-211-2"),
  wayward_cave_1f: rooms("wayward-cave"),
  hearthome_city_gym_trainer_room_1: rooms("hearthome-city"),
  hearthome_city_gym_trainer_room_2: rooms("hearthome-city"),
  route_209_lost_tower_2f: rooms("lost-tower"),
  route_209_lost_tower_3f: rooms("lost-tower"),
  route_209_lost_tower_4f: rooms("lost-tower"),
  route_210_south: rooms("route-210-1", "route-210-2", "route-210-3", "route-210-4"),
  route_210_north: rooms("route-210-5", "route-210-6"),
  cafe: site("route-210-2", "cafe-cabin"),
  veilstone_city_gym: rooms("veilstone-city"),
  route_212_north: rooms("route-212-1", "route-212-2", "route-212-3"),
  route_212_south: rooms("route-212-4", "route-212-5", "route-212-6", "route-212-7"),
  pastoria_city_gym: rooms("pastoria-city"),
  fuego_ironworks_building: rooms("fuego-ironworks"),
  iron_island_b1f_left_room: rooms("iron-island"),
  iron_island_b1f_right_room: rooms("iron-island"),
  iron_island_b2f_left_room: rooms("iron-island"),
  iron_island_b2f_right_room: rooms("iron-island"),
  canalave_city_gym: rooms("canalave-city"),
  lake_valor_drained: site("lake-valor", "lake-valor-galactic"),
  lake_verity: site("lake-verity", "lake-verity-galactic"),
  snowpoint_city_gym: rooms("snowpoint-city"),
  galactic_hq_1f: site("veilstone-city", "galactic-hq"),
  galactic_hq_2f: site("veilstone-city", "galactic-hq"),
  galactic_hq_3f: site("veilstone-city", "galactic-hq"),
  galactic_hq_b2f: site("veilstone-city", "galactic-hq"),
  mt_coronet_1f_tunnel_room: site("spear-pillar", "spear-pillar"),
  mt_coronet_3f: site("spear-pillar", "spear-pillar"),
  mt_coronet_4f_rooms_1_and_2: site("spear-pillar", "spear-pillar"),
  mt_coronet_5f: site("spear-pillar", "spear-pillar"),
  mt_coronet_6f: site("spear-pillar", "spear-pillar"),
  route_222_west_house: rooms("route-222-1"),
  sunyshore_city_gym_room_1: rooms("sunyshore-city"),
  sunyshore_city_gym_room_2: rooms("sunyshore-city"),
  sunyshore_city_gym_room_3: rooms("sunyshore-city"),
  victory_road_1f: rooms("victory-road-south"),
  victory_road_b1f: rooms("victory-road-2"),
  victory_road_2f: rooms("victory-road-north"),
  victory_road_1f_room_2: site("victory-road-north", "victory-road-depths"),
  stark_mountain_outside: site("stark-mountain", "stark-mountain"),
  stark_mountain_room_2: site("stark-mountain", "stark-mountain"),
};

const OLD_GYM = "l'Arène d'Unionpolis de Diamant et Perle, restée dans les fichiers de Platine";
/** Les plans dont les dresseurs postés ne sont pas repris, et pourquoi (plan 328). */
const LEFT_OUT: Readonly<Record<string, string>> = {
  ...each(
    [1, 2, 3, 4, 5, 6].map((room) => `hearthome_city_dp_gym_trainer_room_${room}`),
    OLD_GYM,
  ),
  oreburgh_gate_b1f: "un seul dresseur, de l'autre côté de l'eau",
  solaceon_ruins_room_3: "un seul dresseur, dans des ruines où ne vit que Zarbi",
};

/** Bien plus forts que leur étape : le jeu les met là où l'on ne passe qu'avec Surf ou Escalade. */
const BEHIND_A_MOVE: ReadonlySet<string> = new Set(["HIKER_ALEXANDER", "FISHERMAN_CODY"]);

interface ScriptedTrainer {
  readonly trainer: string;
  /** Le plan du jeu dont le script lance le combat. */
  readonly map: string;
  readonly node: string;
  readonly site?: string;
  readonly id?: string;
}

const scripted = (
  map: string,
  node: string,
  siteId: string | undefined,
  ...trainers: string[]
): ScriptedTrainer[] =>
  trainers.map((trainer) => ({
    trainer,
    map,
    node,
    ...(siteId === undefined ? {} : { site: siteId }),
  }));

/** Dans Platine, le nom du combat du rival porte le starter du joueur. */
const rival = (place: string, map: string, node: string): ScriptedTrainer[] =>
  ["TURTWIG", "CHIMCHAR", "PIPLUP"].map((starter) => ({
    trainer: `RIVAL_${place}_${starter}`,
    map,
    node,
    id: `sinnoh-rival-${place.toLowerCase().replaceAll("_", "-")}-vs-${starter.toLowerCase()}`,
  }));

/** Dans l'ordre du jeu : un lieu les range avant (`BEFORE_POSTED`) ou après ceux qui y sont postés. */
const SCRIPTED: readonly ScriptedTrainer[] = [
  ...rival("ROUTE_201", "route_201", "twinleaf-town"),
  ...scripted(
    "trainers_school",
    "jubilife-city",
    "trainers-school",
    "SCHOOL_KID_HARRISON",
    "SCHOOL_KID_CHRISTINE",
  ),
  ...rival("ROUTE_203", "route_203", "route-203-1"),
  ...scripted("oreburgh_city_gym", "oreburgh-city", undefined, "LEADER_ROARK"),
  ...scripted(
    "jubilife_city",
    "jubilife-city",
    "jubilife-galactic",
    "GALACTIC_GRUNT_JUBILIFE_CITY_1",
    "GALACTIC_GRUNT_JUBILIFE_CITY_2",
  ),
  ...scripted(
    "floaroma_meadow",
    "floaroma-town",
    "floaroma-meadow",
    "GALACTIC_GRUNT_FLOAROMA_MEADOW_1",
    "GALACTIC_GRUNT_FLOAROMA_MEADOW_2",
  ),
  ...scripted(
    "valley_windworks_outside",
    "valley-windworks",
    "valley-windworks",
    "GALACTIC_GRUNT_VALLEY_WINDWORKS_1",
  ),
  ...scripted(
    "valley_windworks_building",
    "valley-windworks",
    "valley-windworks",
    "COMMANDER_MARS_VALLEY_WINDWORKS",
  ),
  ...scripted(
    "eterna_city_gym",
    "eterna-city",
    undefined,
    "LASS_CAROLINE",
    "AROMA_LADY_JENNA",
    "AROMA_LADY_ANGELA",
    "BEAUTY_LINDSAY",
    "LEADER_GARDENIA",
  ),
  ...scripted(
    "team_galactic_eterna_building_4f",
    "eterna-city",
    "galactic-eterna-building",
    "COMMANDER_JUPITER_TEAM_GALACTIC_ETERNA_BUILDING",
  ),
  ...scripted("hearthome_city_gym_leader_room", "hearthome-city", undefined, "LEADER_FANTINA"),
  ...rival("ROUTE_209", "route_209_gate_to_hearthome_city", "route-209-1"),
  ...scripted(
    "pokemon_mansion",
    "route-212-1",
    "sinnoh-mansion",
    "MAID_BELINDA",
    "MAID_SOPHIE",
    "MAID_EMILY",
    "MAID_ELENA",
    "MAID_CLARE",
    "RICH_BOY_LIAM",
    "LADY_CELESTE",
  ),
  ...scripted("veilstone_city_gym", "veilstone-city", undefined, "LEADER_MAYLENE"),
  ...scripted(
    "veilstone_city",
    "veilstone-city",
    "veilstone-warehouse",
    "GALACTIC_GRUNT_VEILSTONE_CITY_1",
    "GALACTIC_GRUNT_VEILSTONE_CITY_2",
  ),
  ...scripted(
    "restaurant",
    "route-213-2",
    "seven-stars-restaurant",
    "RICH_BOY_ROMAN",
    "LADY_KYLIE",
    "GENTLEMAN_LEONARDO",
    "SOCIALITE_REBECCA",
  ),
  ...scripted("pastoria_city_gym", "pastoria-city", undefined, "LEADER_WAKE"),
  ...rival("PASTORIA_CITY", "pastoria_city", "route-213-1"),
  ...scripted(
    "valor_lakefront",
    "route-213-3",
    "valor-lakefront",
    "GALACTIC_GRUNT_VALOR_LAKEFRONT",
  ),
  ...scripted("celestic_town", "celestic-town", "celestic-ruins", "GALACTIC_GRUNT_CELESTIC_TOWN"),
  ...scripted(
    "celestic_town_cave",
    "celestic-town",
    "celestic-ruins",
    "GALACTIC_BOSS_CYRUS_CELESTIC_TOWN_RUINS",
  ),
  ...rival("CANALAVE_CITY", "canalave_city", "canalave-city"),
  ...scripted(
    "iron_island_b2f_left_room",
    "iron-island",
    "iron-island-galactic",
    "GALACTIC_GRUNT_IRON_ISLAND_1",
    "GALACTIC_GRUNT_IRON_ISLAND_2",
  ),
  ...scripted("canalave_city_gym", "canalave-city", undefined, "LEADER_BYRON"),
  ...scripted("valor_cavern", "lake-valor", "lake-valor-galactic", "COMMANDER_SATURN_VALOR_CAVERN"),
  ...scripted("lake_verity", "lake-verity", "lake-verity-galactic", "COMMANDER_MARS_LAKE_VERITY"),
  ...scripted("snowpoint_city_gym", "snowpoint-city", undefined, "LEADER_CANDICE"),
  ...scripted("galactic_hq_4f", "veilstone-city", "galactic-hq", "GALACTIC_BOSS_CYRUS_GALACTIC_HQ"),
  ...scripted(
    "galactic_hq_control_room",
    "veilstone-city",
    "galactic-hq",
    "COMMANDER_SATURN_GALACTIC_HQ",
  ),
  ...scripted(
    "spear_pillar",
    "spear-pillar",
    "spear-pillar",
    "GALACTIC_GRUNT_SPEAR_PILLAR_1",
    "GALACTIC_GRUNT_SPEAR_PILLAR_2",
    "COMMANDER_MARS_SPEAR_PILLAR",
    "COMMANDER_JUPITER_SPEAR_PILLAR",
  ),
  ...scripted(
    "distortion_world_b7f",
    "spear-pillar",
    "spear-pillar",
    "GALACTIC_BOSS_CYRUS_DISTORTION_WORLD",
  ),
  ...scripted("sunyshore_city_gym_room_3", "sunyshore-city", undefined, "LEADER_VOLKNER"),
  ...rival("POKEMON_LEAGUE", "pokemon_league_north_pokecenter_1f", "pokemon-league"),
  ...scripted(
    "pokemon_league_aaron_room",
    "pokemon-league",
    "sinnoh-elite-four",
    "ELITE_FOUR_AARON",
  ),
  ...scripted(
    "pokemon_league_bertha_room",
    "pokemon-league",
    "sinnoh-elite-four",
    "ELITE_FOUR_BERTHA",
  ),
  ...scripted(
    "pokemon_league_flint_room",
    "pokemon-league",
    "sinnoh-elite-four",
    "ELITE_FOUR_FLINT",
  ),
  ...scripted(
    "pokemon_league_lucian_room",
    "pokemon-league",
    "sinnoh-elite-four",
    "ELITE_FOUR_LUCIAN",
  ),
  ...scripted(
    "pokemon_league_champion_room",
    "pokemon-league",
    "sinnoh-elite-four",
    "CHAMPION_CYNTHIA",
  ),
  ...rival("FIGHT_AREA", "fight_area", "fight-area"),
  ...rival("SURVIVAL_AREA_1", "survival_area", "survival-area"),
  ...scripted(
    "stark_mountain_room_1",
    "stark-mountain",
    "stark-mountain",
    "COMMANDER_MARS_STARK_MOUNTAIN",
    "COMMANDER_JUPITER_STARK_MOUNTAIN",
  ),
];
/** Il garde la porte : le lieu commence par lui. */
const BEFORE_POSTED: ReadonlySet<string> = new Set(["GALACTIC_GRUNT_VALLEY_WINDWORKS_1"]);

/** Champions, Conseil et Maître : leur personne donne leur id. */
const PEOPLE: Readonly<Record<string, readonly [AdventureTrainerKind, string, string]>> = {
  LEADER_ROARK: ["gym-leader", "leader-roark", "Pierrick"],
  LEADER_GARDENIA: ["gym-leader", "leader-gardenia", "Flo"],
  LEADER_FANTINA: ["gym-leader", "leader-fantina", "Kiméra"],
  LEADER_MAYLENE: ["gym-leader", "leader-maylene", "Mélina"],
  LEADER_WAKE: ["gym-leader", "leader-wake", "Lovis"],
  LEADER_BYRON: ["gym-leader", "leader-byron", "Charles"],
  LEADER_CANDICE: ["gym-leader", "leader-candice", "Gladys"],
  LEADER_VOLKNER: ["gym-leader", "leader-volkner", "Tanguy"],
  ELITE_FOUR_AARON: ["elite-four", "sinnoh-elite-four-aaron", "Aaron"],
  ELITE_FOUR_BERTHA: ["elite-four", "sinnoh-elite-four-bertha", "Terry"],
  ELITE_FOUR_FLINT: ["elite-four", "sinnoh-elite-four-flint", "Adrien"],
  ELITE_FOUR_LUCIAN: ["elite-four", "sinnoh-elite-four-lucian", "Lucio"],
  CHAMPION_CYNTHIA: ["elite-four", "sinnoh-elite-four-cynthia", "Cynthia"],
};

/** Classe du jeu → la nôtre (`trainer-characters.ts`) et son nom français officiel (Bulbapedia). */
const CLASSES: Readonly<Record<string, readonly [string, string]>> = {
  ACE_TRAINER_FEMALE: ["cooltrainer", "Topdresseuse"],
  ACE_TRAINER_MALE: ["cooltrainer", "Topdresseur"],
  ACE_TRAINER_SNOW_FEMALE: ["cooltrainer", "Topdresseuse"],
  ACE_TRAINER_SNOW_MALE: ["cooltrainer", "Topdresseur"],
  AROMA_LADY: ["aroma-lady", "Aromathérapeute"],
  ARTIST: ["artist", "Peintre"],
  BATTLE_GIRL: ["battle-girl", "Combattante"],
  BEAUTY: ["beauty", "Canon"],
  BELLE_AND_PA: ["belle-and-pa", "Fille et Père"],
  BIRD_KEEPER: ["bird-keeper", "Oiseleur"],
  BLACK_BELT: ["black-belt", "Karatéka"],
  BREEDER_FEMALE: ["pokemon-breeder", "Éleveuse"],
  BREEDER_MALE: ["pokemon-breeder", "Éleveur"],
  BUG_CATCHER: ["bug-catcher", "Scout"],
  CAMPER: ["camper", "Campeur"],
  COLLECTOR: ["collector", "Collectionneur"],
  COWGIRL: ["cowgirl", "Cowgirl"],
  CYCLIST_FEMALE: ["cyclist", "Cycliste"],
  CYCLIST_MALE: ["cyclist", "Cycliste"],
  DOUBLE_TEAM: ["double-team", "Duo"],
  DRAGON_TAMER: ["dragon-tamer", "Dracologue"],
  FISHERMAN: ["fisherman", "Pêcheur"],
  GENTLEMAN: ["gentleman", "Gentleman"],
  GUITARIST: ["guitarist", "Guitariste"],
  HIKER: ["hiker", "Montagnard"],
  JOGGER: ["jogger", "Joggeur"],
  LADY: ["lady", "Mademoiselle"],
  LASS: ["lass", "Fillette"],
  MAID: ["maid", "Gouvernante"],
  NINJA_BOY: ["ninja-boy", "Ninja Amateur"],
  PARASOL_LADY: ["parasol-lady", "Sœur Parasol"],
  PI: ["detective", "Détective"],
  PICNICKER: ["picnicker", "Pique-niqueuse"],
  POKEFAN_FEMALE: ["pokefan", "Pokéfan"],
  POKEFAN_MALE: ["pokefan", "Pokéfan"],
  POKE_KID: ["poke-kid", "Poké Enfant"],
  POLICEMAN: ["policeman", "Policier"],
  PSYCHIC_FEMALE: ["psychic", "Psy"],
  PSYCHIC_MALE: ["psychic", "Psy"],
  RANCHER: ["rancher", "Fermier"],
  RANGER_FEMALE: ["pokemon-ranger", "Pokémon Ranger"],
  RANGER_MALE: ["pokemon-ranger", "Pokémon Ranger"],
  RICH_BOY: ["rich-boy", "Richard"],
  ROUGHNECK: ["roughneck", "Loubard"],
  RUIN_MANIAC: ["ruin-maniac", "Ruinophile"],
  SAILOR: ["sailor", "Marin"],
  SCHOOL_KID_FEMALE: ["school-kid", "Élève"],
  SCHOOL_KID_MALE: ["school-kid", "Élève"],
  SCIENTIST: ["scientist", "Scientifique"],
  SKIER_FEMALE: ["skier", "Skieuse"],
  SKIER_MALE: ["skier", "Skieur"],
  SOCIALITE: ["socialite", "Mondaine"],
  SWIMMER_FEMALE: ["swimmer", "Nageuse"],
  SWIMMER_MALE: ["swimmer", "Nageur"],
  TUBER_FEMALE: ["tuber", "Fille à la Bouée"],
  TUBER_MALE: ["tuber", "Garçon à la Bouée"],
  TWINS: ["twins", "Jumelles"],
  VETERAN: ["veteran", "Vénérable"],
  WAITRESS: ["waitress", "Serveuse"],
  WORKER: ["worker", "Ouvrier"],
  YOUNGSTER: ["youngster", "Gamin"],
  YOUNG_COUPLE: ["young-couple", "Jeune Couple"],
};

/** Ceux dont la classe donne le nom entier : personnage, nom affiché, rang dans leur lieu. */
const NAMED_CLASSES: Readonly<Record<string, readonly [AdventureTrainerKind, string, string]>> = {
  RIVAL: ["rival", "barry", "René"],
  GALACTIC_GRUNT_FEMALE: ["rocket", "galactic-grunt", "Sbire de la Team Galaxie"],
  GALACTIC_GRUNT_MALE: ["rocket", "galactic-grunt", "Sbire de la Team Galaxie"],
  COMMANDER_MARS: ["rocket", "mars", "Commandante Mars"],
  COMMANDER_JUPITER: ["rocket", "jupiter", "Commandante Jupiter"],
  COMMANDER_SATURN: ["rocket", "saturn", "Commandant Saturne"],
  GALACTIC_BOSS: ["rocket", "cyrus", "Boss Hélio"],
};

interface SourceTrainer {
  readonly name: string;
  readonly class: string;
  readonly double_battle: boolean;
  readonly party: readonly { readonly species: string; readonly level: number }[];
}

/** La prime de chaque classe : le jeu paie 4 × cette valeur × le niveau du dernier Pokémon. */
const prizeValues = new Map(
  [
    ...read("include/data/trainer_class_prize_mul.h").matchAll(
      /\[TRAINER_CLASS_(\w+)\]\s*= (\d+)/g,
    ),
  ].map(([, name = "", value]) => [name, Number(value)] as const),
);

function buildTrainer(
  constant: string,
  place: { readonly node: string; readonly site?: string },
  scriptedId?: string,
): AdventureTrainer {
  const source = JSON.parse(
    read(`res/trainers/data/${constant.toLowerCase()}.json`),
  ) as SourceTrainer;
  const className = source.class.replace(/^TRAINER_CLASS_/, "");
  const prize = prizeValues.get(className);
  if (source.party.length === 0 || prize === undefined) {
    throw new Error(`dresseur sans équipe ou sans prime : ${constant}`);
  }
  const common = {
    nodeId: place.node,
    ...(place.site === undefined ? {} : { site: place.site }),
    team: source.party.map(({ species, level }) => ({ species: speciesId(species), level })),
    reward: 4 * prize * (source.party.at(-1)?.level ?? 0) * (source.double_battle ? 2 : 1),
  };
  const person = PEOPLE[constant];
  if (person !== undefined) {
    const [kind, id, name] = person;
    return { id, kind, classId: kind === "elite-four" ? "elite-four" : "leader", name, ...common };
  }
  const id = scriptedId ?? `sinnoh-${constant.toLowerCase().replaceAll("_", "-")}`;
  const named = NAMED_CLASSES[className];
  if (named !== undefined) {
    const [kind, classId, name] = named;
    return { id, kind, classId, name, ...common };
  }
  const known = CLASSES[className];
  if (known === undefined) {
    throw new Error(`classe sans traduction : ${className} (${constant})`);
  }
  const [classId, label] = known;
  return {
    id,
    kind: "route",
    classId,
    name: `${label} ${source.name.replace(/ (?:&|and) /i, " et ")}`,
    ...common,
  };
}

interface MapEvents {
  readonly object_events?: readonly {
    readonly trainer?: { readonly id: string };
    readonly x: number;
    readonly z: number;
  }[];
}

function postedOn(map: string): PostedTrainer[] {
  const { object_events } = JSON.parse(read(`${MAPS}/${map}/events.json`)) as MapEvents;
  return (object_events ?? [])
    .flatMap(({ trainer, x, z }) =>
      trainer === undefined ? [] : [{ constant: trainer.id.replace(/^TRAINER_/, ""), x, y: z }],
    )
    .filter(({ constant }) => !BEHIND_A_MOVE.has(constant));
}

function placementOf(map: string): Placement | undefined {
  const route = /^route_(\d+)$/.exec(map)?.[1];
  return (
    TRAINER_PLACES[map] ??
    (route === undefined ? undefined : routePlacement(sinnohMap, Number(route)))
  );
}

function buildScripted(entry: ScriptedTrainer): AdventureTrainer {
  const script = read(`${MAPS}/${entry.map}/scripts.s`);
  if (!new RegExp(`\\bTRAINER_${entry.trainer}\\b`).test(script)) {
    throw new Error(`${entry.trainer} n'est pas dans le script de ${entry.map}`);
  }
  return buildTrainer(entry.trainer, entry, entry.id);
}

function buildTrainers(): { trainers: AdventureTrainer[]; leftOut: Map<string, number> } {
  const leftOut = new Map<string, number>();
  const placed = new Map<string, AdventureTrainer[]>();
  const maps = readdirSync(resolve(SOURCES, MAPS))
    .filter((name) => existsSync(resolve(SOURCES, MAPS, name, "events.json")))
    .sort();
  for (const map of maps) {
    const posted = postedOn(map);
    if (posted.length === 0) {
      continue;
    }
    const placement = placementOf(map);
    if (placement === undefined) {
      if (LEFT_OUT[map] === undefined) {
        throw new Error(`plan sans place : ${map} (${posted.length} dresseurs)`);
      }
      leftOut.set(map, posted.length);
      continue;
    }
    placed.set(
      map,
      placeAlongPath(sinnohMap, posted, placement).map(({ constant, node }) =>
        buildTrainer(constant, {
          node,
          ...(placement.site === undefined ? {} : { site: placement.site }),
        }),
      ),
    );
  }
  const first = SCRIPTED.filter(({ trainer }) => BEFORE_POSTED.has(trainer));
  const after = SCRIPTED.filter(({ trainer }) => !BEFORE_POSTED.has(trainer));
  const onRoutes = [...placed]
    .filter(([map]) => TRAINER_PLACES[map] === undefined)
    .flatMap(([, trainers]) => trainers);
  const inOrder = Object.keys(TRAINER_PLACES).flatMap((map) => placed.get(map) ?? []);
  return {
    trainers: [...onRoutes, ...first.map(buildScripted), ...inOrder, ...after.map(buildScripted)],
    leftOut,
  };
}

const source = `Source : pret/pokeplatinum, commit ${POKEPLATINUM_COMMIT.slice(0, 8)}`;
const encounters = buildEncounters();
writeModule(
  "sinnoh-encounters.ts",
  `// Généré par scripts/build-sinnoh-data.ts, ne pas éditer.
// Rencontres sauvages de Sinnoh (herbe, grottes et eau). ${source}, encounters.json de chaque plan.
// Le poids est en %.

import type { WildEncounterSlot } from "./wild-encounter";

export const SINNOH_ENCOUNTERS: Readonly<Record<string, readonly WildEncounterSlot[]>> = ${JSON.stringify(encounters)};
`,
);
const { trainers, leftOut } = buildTrainers();
writeModule(
  "sinnoh-trainers.ts",
  `// Généré par scripts/build-sinnoh-data.ts, ne pas éditer.
// Dresseurs de Sinnoh. ${source} : res/trainers/data, plans et scripts (res/field/maps).
// Récompense = 4 x valeur de la classe x niveau du dernier Pokémon, doublée à deux (formule du jeu).
// Les prénoms des dresseurs de route sont ceux de la décompilation (EN), comme à Kanto.

import type { AdventureTrainer } from "./adventure-trainer";

export const SINNOH_TRAINERS: readonly AdventureTrainer[] = ${JSON.stringify(trainers)};
`,
);
process.stdout.write(
  `${Object.keys(encounters).length} étapes avec des sauvages, ${trainers.length} dresseurs.\n`,
);
for (const [map, count] of leftOut) {
  process.stdout.write(`Écarté : ${map}, ${count} dresseurs (${LEFT_OUT[map]})\n`);
}
