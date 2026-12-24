/**
 * Écrit les rencontres sauvages et les dresseurs de Johto (plan 322) depuis la décompilation de HeartGold et
 * SoulSilver : `packages/data/src/adventure/johto-encounters.ts` et `johto-trainers.ts`.
 *
 * Source (hors git) : un clone de `pret/pokeheartgold` au commit `POKEHEARTGOLD_COMMIT`. Les espèces, niveaux,
 * places et primes en viennent ; les tables de ce fichier disent seulement quel plan du jeu devient quel lieu de
 * notre carte. Un dresseur dont le combat est lancé par un script (Champions, rival, Rocket, Ligue) est nommé avec
 * ce script, et l'extraction s'arrête s'il n'y est pas.
 *
 * Usage : pnpm build-johto-data --sources <clone de pokeheartgold>
 */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import type {
  AdventureTrainer,
  AdventureTrainerKind,
} from "../packages/data/src/adventure/adventure-trainer.js";
import { johtoMap } from "../packages/data/src/adventure/johto-map.js";
import type { WildEncounterSlot } from "../packages/data/src/adventure/wild-encounter.js";

const POKEHEARTGOLD_COMMIT = "da82c9d3c31ead534cc587721d8ab383fc608006";

const ROOT = resolve(import.meta.dirname, "..");
const OUTPUT = resolve(ROOT, "packages/data/src/adventure");
const { values: options } = parseArgs({ options: { sources: { type: "string" } } });
if (options.sources === undefined) {
  throw new Error("Usage : pnpm build-johto-data --sources <clone de pokeheartgold>");
}
const SOURCES = options.sources;
const read = (path: string): string => readFileSync(resolve(SOURCES, path), "utf8");
const readJson = <Content>(path: string): Content => JSON.parse(read(path)) as Content;

// Rencontres sauvages

type Version = "HEARTGOLD" | "SOULSILVER";
type PerVersion<Value> = Value | Readonly<Record<Version, Value>>;
interface GrassSlot {
  readonly level: PerVersion<number>;
  readonly species: Readonly<Record<"morn" | "day" | "nite", PerVersion<string>>>;
}
interface SurfSlot {
  readonly level: { readonly min: PerVersion<number>; readonly max: PerVersion<number> };
  readonly species: PerVersion<string>;
}
interface Encounters {
  readonly map: string;
  readonly land: { readonly mons: readonly GrassSlot[] };
  readonly surf: { readonly mons: readonly SurfSlot[] };
}

const VERSIONS: readonly Version[] = ["HEARTGOLD", "SOULSILVER"];
/** La part de chaque créneau, en % (moteur de la quatrième génération). */
const GRASS_WEIGHTS = [20, 20, 10, 10, 10, 10, 5, 5, 4, 4, 1, 1];
const SURF_WEIGHTS = [60, 30, 5, 4, 1];
/** En dessous, l'espèce n'est qu'un créneau rare d'une seule version à une seule heure. */
const MIN_WEIGHT = 1;

const GRASS = "land";
const SURF = "surf";
/** Étape ou lieu → les plans du jeu dont il réunit les rencontres. Les autres routes suivent leur numéro. */
const ENCOUNTER_SOURCES: Readonly<
  Record<string, readonly [typeof GRASS | typeof SURF, ...string[]]>
> = {
  "sprout-tower": [GRASS, "D15R0102", "D15R0103"],
  "bell-tower": [GRASS, "D17R0102", "D17R0104", "D17R0106", "D17R0108", "D17R0112"],
  "burned-tower": [GRASS, "D18R0101", "D18R0102"],
  // Les salles souterraines n'ont que Zarbi, absent du jeu (decision-1272) : restent les hautes herbes.
  "ruins-of-alph": [GRASS, "D24R0101"],
  "slowpoke-well": [GRASS, "D26R0102"],
  "mt-mortar": [GRASS, "D38R0101", "D38R0102"],
  "whirl-islands": [GRASS, "D40R0101", "D40R0102", "D40R0104", "D40R0106"],
  "lake-of-rage": [SURF, "T29"],
  "dragons-den": [SURF, "D44R0102"],
  "national-park-south": [GRASS, "D22R0101"],
  "national-park-2": [GRASS, "D22R0101"],
  "national-park-east": [GRASS, "D22R0101"],
  "union-cave-north": [GRASS, "D25R0101"],
  "union-cave-2": [GRASS, "D25R0101", "D25R0102"],
  "union-cave-south": [GRASS, "D25R0101"],
  "ilex-forest-east": [GRASS, "D36R0101"],
  "ilex-forest-2": [GRASS, "D36R0101"],
  "ilex-forest-north": [GRASS, "D36R0101"],
  "ice-path-west": [GRASS, "D39R0101"],
  "ice-path-2": [GRASS, "D39R0102"],
  "ice-path-3": [GRASS, "D39R0103", "D39R0104"],
  "ice-path-east": [GRASS, "D39R0101"],
  "dark-cave-west": [GRASS, "D42R0102"],
  "dark-cave-2": [GRASS, "D42R0102"],
  "dark-cave-east": [GRASS, "D42R0101"],
  "tohjo-falls-west": [GRASS, "D45R0101"],
  "tohjo-falls-2": [GRASS, "D45R0101"],
  "tohjo-falls-east": [GRASS, "D45R0101"],
  "victory-road-south": [GRASS, "D43R0101"],
  "victory-road-2": [GRASS, "D43R0102"],
  "victory-road-north": [GRASS, "D43R0103"],
  // La plage de la Route 40 : on n'y surfe pas encore.
  "route-40-1": [GRASS],
  ...Object.fromEntries(["route-40-2", "route-40-3"].map((id) => [id, [SURF, "W40"] as const])),
  ...Object.fromEntries(
    ["route-41-1", "route-41-2", "route-41-3"].map((id) => [id, [SURF, "W41"] as const]),
  ),
};

/** Queulorior ne sait que Gribouille, que le jeu n'a pas : il ne pourrait rien faire en combat. */
const SPECIES_WITHOUT_MOVE: ReadonlySet<string> = new Set(["smeargle"]);

const isPerVersion = <Value>(value: PerVersion<Value>): value is Readonly<Record<Version, Value>> =>
  typeof value === "object" && value !== null && "HEARTGOLD" in value;
const inVersion = <Value>(value: PerVersion<Value>, version: Version): Value =>
  isPerVersion(value) ? value[version] : value;

const referenceIds = new Set(
  (
    JSON.parse(readFileSync(resolve(ROOT, "packages/data/reference/pokemon.json"), "utf8")) as {
      id: string;
    }[]
  ).map((entry) => entry.id),
);

/** Les noms que la décompilation écrit autrement. */
const SPECIES_IDS: Readonly<Record<string, string>> = { SPECIES_FARFETCHD: "farfetch-d" };

function speciesId(constant: string): string {
  const id =
    SPECIES_IDS[constant] ??
    constant
      .replace(/^SPECIES_/, "")
      .toLowerCase()
      .replaceAll("_", "-");
  if (!referenceIds.has(id)) {
    throw new Error(`espèce inconnue : ${constant}`);
  }
  return id;
}

interface Draw {
  readonly species: string;
  readonly min: number;
  readonly max: number;
  readonly weight: number;
}

/** Les tirages d'un plan : les deux versions et les trois moments de la journée à parts égales. */
function drawsOf(encounters: Encounters, medium: typeof GRASS | typeof SURF): Draw[] {
  if (medium === SURF) {
    return VERSIONS.flatMap((version) =>
      encounters.surf.mons.map((slot, index) => ({
        species: speciesId(inVersion(slot.species, version)),
        min: inVersion(slot.level.min, version),
        max: inVersion(slot.level.max, version),
        weight: (SURF_WEIGHTS[index] ?? 0) / VERSIONS.length,
      })),
    );
  }
  return VERSIONS.flatMap((version) =>
    encounters.land.mons.flatMap((slot, index) => {
      const level = inVersion(slot.level, version);
      const moments = Object.values(slot.species);
      return moments.map((species) => ({
        species: speciesId(inVersion(species, version)),
        min: level,
        max: level,
        weight: (GRASS_WEIGHTS[index] ?? 0) / VERSIONS.length / moments.length,
      }));
    }),
  );
}

function mergeDraws(draws: readonly Draw[]): WildEncounterSlot[] {
  const total = draws.reduce((sum, draw) => sum + draw.weight, 0);
  const bySpecies = Map.groupBy(draws, (draw) => draw.species);
  return [...bySpecies]
    .map(([species, own]) => ({
      species,
      minLevel: Math.min(...own.map((draw) => draw.min)),
      maxLevel: Math.max(...own.map((draw) => draw.max)),
      weight: Math.round((own.reduce((sum, draw) => sum + draw.weight, 0) / total) * 100),
    }))
    .filter((slot) => slot.weight >= MIN_WEIGHT)
    .sort((first, second) => second.weight - first.weight);
}

function buildEncounters(): Record<string, WildEncounterSlot[]> {
  const byMap = new Map(
    readJson<{ encounters: Encounters[] }>(
      "files/fielddata/encountdata/gs_enc_data.json",
    ).encounters.map((entry) => [entry.map, entry]),
  );
  const result: Record<string, WildEncounterSlot[]> = {};
  for (const node of johtoMap.nodes) {
    const route = "route" in node && !("name" in node) ? node.route : undefined;
    const [medium, ...maps] =
      ENCOUNTER_SOURCES[node.id] ?? (route === undefined ? [GRASS] : [GRASS, `R${route}`]);
    if (maps.length === 0) {
      continue;
    }
    const draws = maps.flatMap((map) => {
      const encounters = byMap.get(map);
      if (!encounters) {
        throw new Error(`plan sans rencontres : ${map} (${node.id})`);
      }
      return drawsOf(encounters, medium).filter(
        ({ species }) => !SPECIES_WITHOUT_MOVE.has(species),
      );
    });
    if (draws.length === 0) {
      throw new Error(`aucune rencontre pour ${node.id}`);
    }
    result[node.id] = mergeDraws(draws);
  }
  return result;
}

// Dresseurs

interface Placement {
  readonly nodes: readonly string[];
  readonly site?: string;
}

/** Plan du jeu → étapes qui se partagent ses dresseurs, dans l'ordre du chemin. Les routes suivent leur numéro. */
const TRAINER_PLACES: Readonly<Record<string, Placement>> = {
  // Les deux sont à l'ouest de l'arbre bizarre, du côté du Parc : jamais avant la première Arène.
  MAP_ROUTE_36: { nodes: ["route-36-1", "route-36-2"] },
  // Le bas de la Route 46 est coupé du haut par des rebords : ses dresseurs sont en haut.
  MAP_ROUTE_46: { nodes: ["route-46-2", "route-46-3"] },
  MAP_NATIONAL_PARK: {
    nodes: ["national-park-south", "national-park-2", "national-park-east"],
  },
  MAP_UNION_CAVE_1F: { nodes: ["union-cave-north", "union-cave-2", "union-cave-south"] },
  // Derrière l'eau de la grotte, au niveau 23 et plus : un lieu à part, avec le Surf.
  MAP_UNION_CAVE_B1F: { nodes: ["union-cave-2"], site: "union-cave-depths" },
  MAP_UNION_CAVE_B2F: { nodes: ["union-cave-2"], site: "union-cave-depths" },
  MAP_SPROUT_TOWER_1F: { nodes: ["sprout-tower"], site: "sprout-tower" },
  MAP_SPROUT_TOWER_2F: { nodes: ["sprout-tower"], site: "sprout-tower" },
  MAP_SPROUT_TOWER_3F: { nodes: ["sprout-tower"], site: "sprout-tower" },
  MAP_VIOLET_GYM: { nodes: ["violet-city"] },
  MAP_SLOWPOKE_WELL_B1F: { nodes: ["slowpoke-well"], site: "slowpoke-well" },
  MAP_AZALEA_GYM: { nodes: ["azalea-town"] },
  MAP_GOLDENROD_GYM: { nodes: ["goldenrod-city"] },
  MAP_GOLDENROD_TUNNEL_B1F: { nodes: ["goldenrod-city"], site: "goldenrod-tunnel" },
  MAP_BURNED_TOWER_1F: { nodes: ["burned-tower"], site: "burned-tower" },
  MAP_ECRUTEAK_GYM: { nodes: ["ecruteak-city"] },
  MAP_OLIVINE_LIGHTHOUSE_2F: { nodes: ["lighthouse"], site: "lighthouse" },
  MAP_OLIVINE_LIGHTHOUSE_3F: { nodes: ["lighthouse"], site: "lighthouse" },
  MAP_OLIVINE_LIGHTHOUSE_4F: { nodes: ["lighthouse"], site: "lighthouse" },
  MAP_OLIVINE_LIGHTHOUSE_5F: { nodes: ["lighthouse"], site: "lighthouse" },
  MAP_CIANWOOD_GYM: { nodes: ["cianwood-city"] },
  MAP_MOUNT_MORTAR_1F_BACK: { nodes: ["mt-mortar"], site: "mt-mortar" },
  MAP_MOUNT_MORTAR_2F: { nodes: ["mt-mortar"], site: "mt-mortar-depths" },
  MAP_RUINS_OF_ALPH: { nodes: ["ruins-of-alph"] },
  MAP_LAKE_OF_RAGE: { nodes: ["lake-of-rage"] },
  MAP_TEAM_ROCKET_HEADQUARTERS_B1F: { nodes: ["mahogany-town"], site: "mahogany-hideout" },
  MAP_TEAM_ROCKET_HEADQUARTERS_B2F: { nodes: ["mahogany-town"], site: "mahogany-hideout" },
  MAP_TEAM_ROCKET_HEADQUARTERS_B3F: { nodes: ["mahogany-town"], site: "mahogany-hideout" },
  MAP_MAHOGANY_GYM_ROOM_2: { nodes: ["mahogany-town"] },
  MAP_MAHOGANY_GYM_LEADER_ROOM: { nodes: ["mahogany-town"] },
  MAP_GOLDENROD_RADIO_TOWER_2F: { nodes: ["radio-tower"], site: "radio-tower" },
  MAP_GOLDENROD_TUNNEL_B2F: { nodes: ["goldenrod-city"], site: "goldenrod-warehouse" },
  MAP_GOLDENROD_TUNNEL_WAREHOUSE: { nodes: ["goldenrod-city"], site: "goldenrod-warehouse" },
  MAP_GOLDENROD_RADIO_TOWER_3F: { nodes: ["radio-tower"], site: "radio-tower-top" },
  MAP_GOLDENROD_RADIO_TOWER_4F: { nodes: ["radio-tower"], site: "radio-tower-top" },
  MAP_GOLDENROD_RADIO_TOWER_5F: { nodes: ["radio-tower"], site: "radio-tower-top" },
  MAP_BLACKTHORN_GYM: { nodes: ["blackthorn-city"] },
  MAP_DRAGONS_DEN: { nodes: ["dragons-den"], site: "dragons-den" },
};

/** Les plans de Johto dont les dresseurs ne sont pas repris, et pourquoi (plan 322). */
const LEFT_OUT: Readonly<Record<string, string>> = {
  MAP_ROUTE_47: "route absente de la carte",
  MAP_SS_AQUA_1F_SOUTHEAST_ROOMS: "l'Aquaria mène à Kanto, après la Ligue",
  MAP_SS_AQUA_1F_SOUTHWEST_ROOMS: "l'Aquaria mène à Kanto, après la Ligue",
  MAP_SS_AQUA_1F_NORTHEAST_ROOMS: "l'Aquaria mène à Kanto, après la Ligue",
  MAP_SS_AQUA_1F_NORTHWEST_ROOMS: "l'Aquaria mène à Kanto, après la Ligue",
  MAP_SS_AQUA_B1F: "l'Aquaria mène à Kanto, après la Ligue",
};

interface ScriptedTrainer {
  readonly trainer: string;
  /** Le script du jeu qui lance le combat (`files/fielddata/script/scr_seq/scr_seq_NNNN_<plan>.s`). */
  readonly script: string;
  readonly node: string;
  readonly site?: string;
  readonly kind: AdventureTrainerKind;
  readonly id?: string;
  readonly name?: string;
}

/** Le rival a le starter qui bat celui du joueur : l'équipe qui le contient → le starter du joueur. */
const PLAYER_STARTER: Readonly<Record<string, string>> = {
  chikorita: "totodile",
  bayleef: "totodile",
  meganium: "totodile",
  cyndaquil: "chikorita",
  quilava: "chikorita",
  typhlosion: "chikorita",
  totodile: "cyndaquil",
  croconaw: "cyndaquil",
  feraligatr: "cyndaquil",
};

const rival = (
  prefix: string,
  script: string,
  node: string,
  trainers: readonly string[],
  site?: string,
): ScriptedTrainer[] =>
  trainers.map((trainer) => ({
    trainer,
    script,
    node,
    kind: "rival",
    id: `johto-rival-${prefix}-vs-`,
    name: "Silver",
    ...(site === undefined ? {} : { site }),
  }));
const leader = (trainer: string, script: string, node: string, name: string): ScriptedTrainer => ({
  trainer: `LEADER_${trainer}`,
  script,
  node,
  kind: "gym-leader",
  id: `leader-${trainer.split("_")[0]?.toLowerCase()}`,
  name,
});
const elite = (trainer: string, script: string, name: string): ScriptedTrainer => ({
  trainer,
  script,
  node: "indigo-plateau",
  site: "johto-elite-four",
  kind: "elite-four",
  id: `johto-elite-four-${trainer.split("_").at(-1)?.toLowerCase()}`,
  name,
});
const rocket = (
  trainer: string,
  script: string,
  node: string,
  site: string,
  name?: string,
): ScriptedTrainer => ({
  trainer,
  script,
  node,
  site,
  kind: "rocket",
  ...(name === undefined ? {} : { name }),
});

/** Dans l'ordre du jeu : un lieu les range après ceux qui y sont postés. */
const SCRIPTED: readonly ScriptedTrainer[] = [
  ...rival("cherrygrove", "T21", "cherrygrove-city", [
    "PASSERBY_BOY",
    "PASSERBY_BOY_2",
    "PASSERBY_BOY_3",
  ]),
  {
    trainer: "ELDER_LI",
    script: "D15R0103",
    node: "sprout-tower",
    site: "sprout-tower",
    kind: "route",
    name: "Ancien Jehan",
  },
  leader("FALKNER_FALKNER", "T22GYM0101", "violet-city", "Albert"),
  rocket("EXECUTIVE_PROTON_PROTON", "D26R0102", "slowpoke-well", "slowpoke-well", "Lance"),
  leader("BUGSY_BUGSY", "T23GYM0102", "azalea-town", "Hector"),
  ...rival("azalea", "T23", "azalea-town", ["RIVAL_SILVER", "RIVAL_SILVER_7", "RIVAL_SILVER_10"]),
  leader("WHITNEY", "T25GYM0101", "goldenrod-city", "Blanche"),
  ...rival(
    "burned-tower",
    "D18R0101",
    "burned-tower",
    ["RIVAL_SILVER_4", "RIVAL_SILVER_8", "RIVAL_SILVER_11"],
    "burned-tower",
  ),
  rocket("TEAM_ROCKET_GRUNT_26", "T27R0501", "ecruteak-city", "dance-theater"),
  leader("MORTY_MORTY", "T27GYM0101", "ecruteak-city", "Mortimer"),
  leader("CHUCK_CHUCK", "T24GYM0101", "cianwood-city", "Chuck"),
  leader("JASMINE_JASMINE", "T26GYM0101", "olivine-city", "Jasmine"),
  {
    trainer: "BLACK_BELT_KIYO",
    script: "D38R0104",
    node: "mt-mortar",
    site: "mt-mortar-depths",
    kind: "route",
  },
  rocket("EXECUTIVE_PETREL_PETREL_2", "D35R0104", "mahogany-town", "mahogany-hideout", "Lambda"),
  rocket("TEAM_ROCKET_GRUNT_20", "D35R0102", "mahogany-town", "mahogany-hideout"),
  rocket("TEAM_ROCKET_GRUNT_21", "D35R0102", "mahogany-town", "mahogany-hideout"),
  rocket("TEAM_ROCKET_GRUNT_25", "D35R0103", "mahogany-town", "mahogany-hideout"),
  rocket("EXECUTIVE_ARIANA_ARIANA_2", "D35R0103", "mahogany-town", "mahogany-hideout", "Ariane"),
  leader("PRYCE_PRYCE", "T28GYM0101", "mahogany-town", "Frédo"),
  rocket("TEAM_ROCKET_GRUNT_3", "D23R0101", "radio-tower", "radio-tower"),
  rocket("EXECUTIVE_PETREL_PETREL", "D23R0105", "radio-tower", "radio-tower", "Lambda"),
  ...rival(
    "goldenrod",
    "D37R0104",
    "goldenrod-city",
    ["RIVAL_SILVER_12", "RIVAL_SILVER_17", "RIVAL_SILVER_18"],
    "goldenrod-warehouse",
  ),
  rocket("TEAM_ROCKET_F_GRUNT_4", "D23R0104", "radio-tower", "radio-tower-top"),
  rocket("EXECUTIVE_ARCHER_ARCHER", "D23R0106", "radio-tower", "radio-tower-top", "Amos"),
  leader("CLAIR_CLAIR", "T30GYM0101", "blackthorn-city", "Sandra"),
  ...["ZUKI", "NAOKO", "MIKI", "SAYO", "KUNI"].map(
    (name): ScriptedTrainer => ({
      trainer: `KIMONO_GIRL_${name}`,
      script: "T27R0501",
      node: "ecruteak-city",
      site: "kimono-girls",
      kind: "route",
    }),
  ),
  ...rival("victory-road", "D43R0103", "victory-road-2", [
    "RIVAL_SILVER_5",
    "RIVAL_SILVER_9",
    "RIVAL_SILVER_13",
  ]),
  elite("ELITE_FOUR_WILL_WILL", "T10R0201", "Clément"),
  elite("ELITE_FOUR_KOGA_KOGA", "T10R0301", "Koga"),
  elite("ELITE_FOUR_BRUNO_BRUNO", "T10R0401", "Aldo"),
  elite("ELITE_FOUR_KAREN_KAREN", "T10R0501", "Marion"),
  elite("CHAMPION_LANCE", "T10R0601", "Peter"),
];

/** Classe du jeu → la nôtre (`trainer-characters.ts`) et son nom français officiel. */
const CLASSES: Readonly<Record<string, readonly [string, string]>> = {
  YOUNGSTER: ["youngster", "Gamin"],
  LASS: ["lass", "Fillette"],
  CAMPER: ["camper", "Campeur"],
  PICNICKER: ["picnicker", "Pique-niqueuse"],
  BUG_CATCHER: ["bug-catcher", "Scout"],
  TWINS: ["twins", "Jumelles"],
  HIKER: ["hiker", "Montagnard"],
  FISHERMAN: ["fisherman", "Pêcheur"],
  BLACK_BELT: ["black-belt", "Karatéka"],
  POKEFAN_M: ["pokefan", "Pokéfan"],
  POKEFAN: ["pokefan", "Pokéfan"],
  SCHOOL_KID_M: ["school-kid", "Élève"],
  PSYCHIC_M: ["psychic", "Psy"],
  GENTLEMAN: ["gentleman", "Gentleman"],
  BEAUTY: ["beauty", "Canon"],
  POLICEMAN: ["policeman", "Policier"],
  SAILOR: ["sailor", "Marin"],
  BIRD_KEEPER_GS: ["bird-keeper", "Oiseleur"],
  SWIMMER_M: ["swimmer", "Nageur"],
  SWIMMER_F: ["swimmer", "Nageuse"],
  ACE_TRAINER_M: ["cooltrainer", "Topdresseur"],
  ACE_TRAINER_F: ["cooltrainer", "Topdresseur"],
  JUGGLER: ["juggler", "Jongleur"],
  SAGE: ["sage", "Sage"],
  ELDER: ["sage", "Ancien"],
  MEDIUM: ["channeler", "Médium"],
  KIMONO_GIRL: ["kimono-girl", "Kimono"],
  FIREBREATHER: ["firebreather", "Crache-Feu"],
  POKE_MANIAC: ["pokemaniac", "Pokémaniaque"],
  SUPER_NERD: ["super-nerd", "Intello"],
  SCIENTIST_GS: ["scientist", "Scientifique"],
  BURGLAR: ["burglar", "Cambrioleur"],
  BOARDER: ["boarder", "Surfer"],
  SKIER: ["boarder", "Skieuse"],
  TEAM_ROCKET: ["rocket-grunt", "Sbire de la Team Rocket"],
  TEAM_ROCKET_F: ["rocket-grunt", "Sbire de la Team Rocket"],
  EXECUTIVE_PROTON: ["rocket-executive", "Admin Team Rocket"],
  EXECUTIVE_PETREL: ["rocket-executive", "Admin Team Rocket"],
  EXECUTIVE_ARIANA: ["rocket-executive", "Admin Team Rocket"],
  EXECUTIVE_ARCHER: ["rocket-executive", "Admin Team Rocket"],
  PASSERBY: ["silver", "Silver"],
  RIVAL: ["silver", "Silver"],
};

interface SourceTrainer {
  readonly class: string;
  readonly name: string;
  readonly party: readonly { readonly level: number; readonly species: string }[];
}

interface ZoneEvents {
  readonly objects?: readonly {
    readonly scriptId: string | number;
    readonly x: number;
    readonly z: number;
  }[];
}

const trainerNumbers = new Map(
  [...read("include/constants/trainers.h").matchAll(/#define TRAINER_(\w+)\s+(\d+)/g)].map(
    ([, name, number]) => [name ?? "", Number(number)] as const,
  ),
);
const sourceTrainers = readJson<{ trainers: SourceTrainer[] }>(
  "files/poketool/trainer/trainers.json",
).trainers;

function sourceTrainer(constant: string): SourceTrainer {
  const trainer = sourceTrainers[trainerNumbers.get(constant) ?? -1];
  if (!trainer) {
    throw new Error(`dresseur inconnu : ${constant}`);
  }
  return trainer;
}

/** La prime de chaque classe : le jeu paie 4 × cette valeur × le niveau du dernier Pokémon. */
const prizeValues = new Map(
  [
    ...(read("asm/overlay_12_battle_command.s")
      .split("sPrizeMoneyTbl:")[1]
      ?.matchAll(/\.short TRAINERCLASS_(\w+), (\d+)/g) ?? []),
  ].map(([, name, value]) => [name ?? "", Number(value)] as const),
);

function rewardOf(trainer: SourceTrainer): number {
  const value = prizeValues.get(trainer.class.replace("TRAINERCLASS_", ""));
  if (value === undefined) {
    throw new Error(`classe sans prime : ${trainer.class}`);
  }
  return 4 * value * (trainer.party.at(-1)?.level ?? 0);
}

const properName = (trainer: SourceTrainer): string =>
  trainer.name.replace(/^\{\w+\}/, "").replace(/ (?:&|and) /, " et ");

function buildTrainer(
  constant: string,
  place: { readonly node: string; readonly site?: string },
  scripted?: ScriptedTrainer,
): AdventureTrainer {
  const source = sourceTrainer(constant);
  const className = source.class.replace("TRAINERCLASS_", "");
  const kind =
    scripted?.kind ?? (/^(?:TEAM_ROCKET|EXECUTIVE)/.test(className) ? "rocket" : "route");
  const isPerson = kind === "gym-leader" || kind === "elite-four";
  const [classId, label] = CLASSES[className] ?? (isPerson ? ["leader", ""] : []);
  if (classId === undefined || label === undefined) {
    throw new Error(`classe sans traduction : ${source.class}`);
  }
  const team = source.party.map(({ species, level }) => ({ species: speciesId(species), level }));
  const starter = PLAYER_STARTER[team.at(-1)?.species ?? ""] ?? "";
  const name = isPerson || kind === "rival" ? scripted?.name : undefined;
  const isGrunt = classId === "rocket-grunt";
  const executive = EXECUTIVE_NAMES[className];
  return {
    id:
      scripted?.id === undefined
        ? `johto-${constant.toLowerCase().replaceAll("_", "-")}`
        : `${scripted.id}${kind === "rival" ? starter : ""}`,
    kind,
    classId: kind === "elite-four" ? "elite-four" : classId,
    name:
      name ??
      (executive === undefined
        ? (scripted?.name ?? (isGrunt ? label : `${label} ${properName(source)}`))
        : `${label} ${executive}`),
    nodeId: place.node,
    ...(place.site === undefined ? {} : { site: place.site }),
    team,
    reward: rewardOf(source),
  };
}

/** Les Admins Rocket gardent leur nom français d'un combat à l'autre. */
const EXECUTIVE_NAMES: Readonly<Record<string, string>> = {
  EXECUTIVE_PROTON: "Lance",
  EXECUTIVE_PETREL: "Lambda",
  EXECUTIVE_ARIANA: "Ariane",
  EXECUTIVE_ARCHER: "Amos",
};

function placementOf(map: string): Placement | undefined {
  const known = TRAINER_PLACES[map];
  if (known) {
    return known;
  }
  const route = /^MAP_ROUTE_(\d+)$/.exec(map)?.[1];
  const nodes = johtoMap.nodes
    .filter((node) => !("name" in node) && "route" in node && node.route === Number(route))
    .map((node) => node.id);
  return nodes.length === 0 ? undefined : { nodes };
}

/** Les dresseurs postés d'un plan, dans l'ordre où le chemin les croise, répartis entre ses étapes. */
function placedTrainers(events: ZoneEvents, { nodes, site }: Placement): AdventureTrainer[] {
  const positions = nodes.map((id) => {
    const node = johtoMap.nodes.find((entry) => entry.id === id);
    if (!node) {
      throw new Error(`lieu absent de la carte : ${id}`);
    }
    return node;
  });
  const first = positions[0];
  const last = positions.at(-1);
  const dx = (last?.x ?? 0) - (first?.x ?? 0);
  const dy = (last?.y ?? 0) - (first?.y ?? 0);
  const alongPath = ({ x, z }: { readonly x: number; readonly z: number }): number =>
    Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) * x : Math.sign(dy) * z;
  const standing = new Map<string, number>();
  for (const object of events.objects ?? []) {
    const constant = /TRAINER_(\w+)/.exec(String(object.scriptId))?.[1];
    // Des jumelles sont deux personnes pour un seul combat.
    if (constant !== undefined && !standing.has(constant)) {
      standing.set(constant, alongPath(object));
    }
  }
  const ordered = [...standing].sort(([, left], [, right]) => left - right);
  return ordered.map(([constant], index) => {
    const node = nodes[Math.floor((index * nodes.length) / ordered.length)] ?? "";
    return buildTrainer(constant, { node, ...(site === undefined ? {} : { site }) });
  });
}

function buildTrainers(): { trainers: AdventureTrainer[]; leftOut: Map<string, number> } {
  const eventsDirectory = "files/fielddata/eventdata/zone_event";
  const eventFiles = new Map(
    readdirSync(resolve(SOURCES, eventsDirectory))
      .filter((file) => file.endsWith(".json"))
      .map((file) => [file.slice(0, 3), file]),
  );
  const leftOut = new Map<string, number>();
  const placed = new Map<string, AdventureTrainer[]>();
  for (const [, map = "", header = ""] of read("src/data/map_headers.h").matchAll(
    /\[(MAP_\w+)\] = \{(.*?)\n\s*\},/gs,
  )) {
    const file = eventFiles.get(/zone_event_(\d+)/.exec(header)?.[1] ?? "");
    const placement = placementOf(map);
    if (file === undefined) {
      continue;
    }
    const events = readJson<ZoneEvents>(`${eventsDirectory}/${file}`);
    if (placement) {
      placed.set(map, placedTrainers(events, placement));
      continue;
    }
    const count = new Set(
      (events.objects ?? []).flatMap(
        ({ scriptId }) => /TRAINER_\w+/.exec(String(scriptId))?.[0] ?? [],
      ),
    ).size;
    if (count === 0) {
      continue;
    }
    if (LEFT_OUT[map]) {
      leftOut.set(map, count);
    } else if (header.includes("MAP_REGION_JOHTO")) {
      throw new Error(`plan de Johto sans place : ${map} (${count} dresseurs)`);
    }
  }
  const scripts = readdirSync(resolve(SOURCES, "files/fielddata/script/scr_seq"));
  const scripted = SCRIPTED.map((entry) => {
    const file = scripts.find((name) =>
      new RegExp(`^scr_seq_\\d+_${entry.script}\\.s$`).test(name),
    );
    if (
      file === undefined ||
      !new RegExp(`\\bTRAINER_${entry.trainer}\\b`).test(
        read(`files/fielddata/script/scr_seq/${file}`),
      )
    ) {
      throw new Error(`${entry.trainer} n'est pas dans le script ${entry.script}`);
    }
    return buildTrainer(entry.trainer, entry, entry);
  });
  // Les étages d'un lieu dans l'ordre de `TRAINER_PLACES` ; les combats de script viennent après.
  const sitesInOrder = Object.keys(TRAINER_PLACES).flatMap((map) => placed.get(map) ?? []);
  const onRoutes = [...placed]
    .filter(([map]) => TRAINER_PLACES[map] === undefined)
    .flatMap(([, trainers]) => trainers);
  return { trainers: [...onRoutes, ...sitesInOrder, ...scripted], leftOut };
}

function writeModule(file: string, content: string): void {
  const path = resolve(OUTPUT, file);
  writeFileSync(path, content);
  execFileSync("pnpm", ["exec", "biome", "check", "--write", path], {
    cwd: ROOT,
    stdio: "inherit",
  });
}

const source = `Source : pret/pokeheartgold, commit ${POKEHEARTGOLD_COMMIT.slice(0, 8)}`;
const encounters = buildEncounters();
writeModule(
  "johto-encounters.ts",
  `// Généré par scripts/build-johto-data.ts, ne pas éditer.
// Rencontres sauvages de Johto (herbe, grottes et eau). ${source}, gs_enc_data.json.
// Les deux versions et les trois moments de la journée comptent à parts égales ; le poids est en %.

import type { WildEncounterSlot } from "./wild-encounter";

export const JOHTO_ENCOUNTERS: Readonly<Record<string, readonly WildEncounterSlot[]>> = ${JSON.stringify(encounters)};
`,
);
const { trainers, leftOut } = buildTrainers();
writeModule(
  "johto-trainers.ts",
  `// Généré par scripts/build-johto-data.ts, ne pas éditer.
// Dresseurs de Johto. ${source} : trainers.json, zone_event, scr_seq.
// Récompense = 4 x valeur de la classe x niveau du dernier Pokémon (formule du jeu).
// Les prénoms des dresseurs de route sont ceux de la décompilation (EN), comme à Kanto.

import type { AdventureTrainer } from "./adventure-trainer";

export const JOHTO_TRAINERS: readonly AdventureTrainer[] = ${JSON.stringify(trainers)};
`,
);
process.stdout.write(
  `${Object.keys(encounters).length} étapes avec des sauvages, ${trainers.length} dresseurs.\n`,
);
for (const [map, count] of leftOut) {
  process.stdout.write(`Écarté : ${map}, ${count} dresseurs (${LEFT_OUT[map]})\n`);
}
