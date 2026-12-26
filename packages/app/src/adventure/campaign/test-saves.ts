import { AdventureItemId } from "@pokemon-tactic/core";
import {
  AdventureRegionId,
  adventureSpecies,
  badgesOf,
  LEVEL_EVOLUTIONS,
  legendFlag,
  loadData,
  MEGA_RING,
} from "@pokemon-tactic/data";
import { REGIONS } from "../story/regions";
import { receiveGain, receiveSiteReward } from "../story/story-gain";
import {
  Flag,
  facesPlayer,
  gymLineup,
  rivalAt,
  siteById,
  siteLineup,
  starterFlag,
} from "../story/storyline";
import {
  type AdventureSave,
  createOwnedPokemon,
  isPlayableMove,
  newAdventureSave,
  receivePokemon,
  type WandererRecord,
  withLateKeyItems,
} from "./adventure-save";
import { travelToRegion } from "./region-travel";

/**
 * Sauvegardes de test (retour de recette du 2026-12-08) : des points d'étape de la trame, construits
 * depuis une partie neuve, pour tester la suite de l'Aventure sans rejouer le début. Ouvertes par
 * `?aventure=1&sauvegarde=<nom>`, elles remplacent la partie en cours.
 */
export const TEST_SAVE_NAMES = [
  "apres-labo",
  "colis-livre",
  "argenta",
  "azuria",
  "carmin",
  "celadopole",
  "rival-balade",
  "team-rocket",
  "team-rocket-barrage",
  "ronflex",
  "parmanie",
  "sylphe",
  "cramois-ile",
  "manoir",
  "ligue",
  "champion",
  "apres-ligue",
  "legendaire-errant",
  "legendaire-coince",
  "kanto-fini",
  "conseil-reuni",
  "johto-depart",
  "johto-albert",
  "johto-blanche",
  "johto-mortimer",
  "johto-jasmine",
  "johto-fredo",
  "johto-sandra",
  "johto-ligue",
  "johto-lugia",
  "hoenn-depart",
  "hoenn-roxanne",
  "hoenn-bastien",
  "hoenn-voltere",
  "hoenn-adriane",
  "hoenn-norman",
  "hoenn-alizee",
  "hoenn-levy-tatia",
  "hoenn-atalanopolis",
  "hoenn-juan",
  "hoenn-rayquaza",
  "hoenn-ligue",
  "hoenn-marc",
  "hoenn-fini",
  "hoenn-groudon",
  "sinnoh-depart",
  "sinnoh-pierrick",
  "sinnoh-mars",
  "sinnoh-flo",
  "sinnoh-jupiter",
  "sinnoh-kimera",
  "sinnoh-melina",
  "sinnoh-lovis",
  "sinnoh-helio",
  "sinnoh-charles",
  "sinnoh-gladys",
  "sinnoh-colonnes-lances",
  "sinnoh-tanguy",
  "sinnoh-cynthia",
  "sinnoh-mont-abrupt",
  "unova-depart",
  "unova-ogoesse",
  "unova-vestiges",
  "unova-aloe",
  "unova-artie",
  "unova-meanville",
  "unova-bardane",
  "unova-carolina",
  "unova-dragospire",
  "unova-watson",
  "unova-ghetis",
  "unova-goyah",
  "kalos-depart",
  "kalos-violette",
  "kalos-platane",
  "kalos-lino",
  "kalos-cornelia",
  "kalos-mega",
  "kalos-lem",
  "kalos-labos",
  "kalos-repaire",
  "kalos-ligue",
  "kalos-maitre",
  "alola-depart",
  "alola-altheo",
  "alola-pectorius",
  "alola-kiawe",
  "alola-alyxia",
  "alola-guzma",
  "alola-danh",
  "alola-paradis",
  "alola-autel",
  "alola-ligue",
  "alola-maitre",
  "alola-mega",
  "galar-depart",
  "galar-percy",
  "galar-kabu",
  "galar-sally",
  "galar-ligue",
  "galar-tarak",
  "galar-maitre",
  "paldea-depart",
  "paldea-chasse",
  "paldea-dominant",
  "paldea-mashynn",
  "paldea-star",
  "paldea-ligue",
  "paldea-zone-zero",
  "paldea-fin",
  "johto-apres-kanto",
  "albert-apres-kanto",
  "pierre-apres-johto",
  "johto-fini-apres-kanto",
  "hoenn-troisieme-region",
  "marc-troisieme-region",
  "kanto-fini-bas",
  "johto-apres-kanto-bas",
  "unys-cinquieme-region-bas",
  "paldea-derniere-ligue-bas",
] as const;
export type TestSaveName = (typeof TEST_SAVE_NAMES)[number];

type LongGameName = "unys-cinquieme-region-bas" | "paldea-derniere-ligue-bas";

export function isTestSaveName(name: string): name is TestSaveName {
  return TEST_SAVE_NAMES.some((entry) => entry === name);
}

interface Checkpoint {
  /** Sans elle, Kanto. */
  region?: AdventureRegionId;
  /** La partie vient de cette autre région, finie : son équipe et ses badges ont fait le voyage. */
  after?: TestSaveName;
  /** Ou de plusieurs, finies dans cet ordre. */
  journey?: readonly TestSaveName[];
  /** L'équipe arrivée jusqu'ici : elle remplace celle du voyage, qui attend au PC. */
  veterans?: readonly { species: string; level: number }[];
  /** L'équipe d'une partie vraiment jouée : ni niveaux en plus, ni attaques choisies. */
  asPlayed?: true;
  position: string;
  lastCenter: string;
  /** Niveaux de l'équipe, le starter en tête. */
  team: readonly { species: string | "starter"; level: number }[];
  /** Étapes dont tous les dresseurs de route et de la Team Rocket sont battus. */
  clearedPrefixes: readonly string[];
  /** Nombre d'Arènes battues (élèves et champion), dans l'ordre de la région. */
  gyms: number;
  /** Nœuds où le rival est battu. */
  rivals: readonly string[];
  /** Visites de la trame faites, et ce qu'elles donnent. */
  visits: readonly string[];
  money: number;
  potions: number;
  /** Objets en plus des Potions et des Poké Balls. */
  items?: Partial<Record<AdventureItemId, number>>;
  /** Lieux à étapes faits (plan 259) : leurs dresseurs battus, leur récompense acquise. */
  sites?: readonly string[];
  /** Lieu à étapes fait jusqu'à son dernier dresseur, qui attend encore (retour de recette du 2026-12-11). */
  siteBeforeLast?: string;
  /** Arène dont il ne reste que le champion. */
  gymBeforeLeader?: string;
  /** Drapeaux et objets clés en plus de ceux des lieux faits. */
  flags?: readonly string[];
  keyItems?: readonly string[];
  /** Ceux qui se baladent déjà sur la carte (plan 337). */
  wanderers?: WandererRecord;
}

const PARCEL_VISITS = ["parcel", "parcel-delivery"];

const UNTIL_CERULEAN = [
  "route-22-",
  "route-2-",
  "viridian-forest-",
  "route-3-",
  "mt-moon-",
  "route-4-",
];
const UNTIL_VERMILION = [...UNTIL_CERULEAN, "route-24-", "route-25-", "route-5-", "route-6-"];
const UNTIL_CELADON = [
  ...UNTIL_VERMILION,
  "route-9-",
  "rock-tunnel-",
  "route-10-",
  "route-8-",
  "route-7-",
];
const UNTIL_FUCHSIA = [
  ...UNTIL_CELADON,
  "route-11-",
  "route-12-",
  "route-13-",
  "route-14-",
  "route-15-",
  "route-16-",
  "route-17-",
  "route-18-",
];
const UNTIL_CINNABAR = [
  ...UNTIL_FUCHSIA,
  "route-19-",
  "route-20-",
  "seafoam-islands-",
  "route-21-",
];
const UNTIL_LEAGUE = [...UNTIL_CINNABAR, "route-23-", "victory-road-"];

const MYSTERY_EGG_VISITS = ["mystery-egg", "mystery-egg-delivery"];

const HOENN_UNTIL_RUSTBORO = ["route-102-", "route-104-", "petalburg-woods-"];

const HOENN_UNTIL_MAUVILLE = [
  ...HOENN_UNTIL_RUSTBORO,
  "route-116-",
  "granite-cave",
  "route-110-",
  "route-117-",
];
const HOENN_UNTIL_LAVARIDGE = [
  ...HOENN_UNTIL_MAUVILLE,
  "rusturf-tunnel-",
  "route-111-1",
  "route-111-2",
  "route-111-6",
  "route-112-",
  "route-113-",
  "route-114-",
];
const HOENN_UNTIL_FORTREE = [
  ...HOENN_UNTIL_LAVARIDGE,
  "route-111-4",
  "route-118-",
  "route-119-",
  "route-120-1",
  "route-120-2",
];
const HOENN_RIVALS = ["route-103-1", "rustboro-city", "route-110-2"];
const HOENN_VISITS = [
  "hoenn-pokedex",
  "devon-letter",
  "briney-cottage",
  "steven-letter-delivery",
  "devon-parts-delivery",
];

/** L'avancée d'Alola, île par île : chaque liste reprend la précédente. */
const ALOLA_UNTIL_PECTORIUS = [
  "alola-route-1-",
  "alola-route-2-",
  "alola-route-3-",
  "hauoli-cemetery",
];
const ALOLA_RIVALS_UNTIL_PECTORIUS = ["iki-town", "iki-town", "hauoli-city", "alola-route-3-2"];
const ALOLA_VISITS_UNTIL_PECTORIUS = ["alola-pokedex", "alola-lab", "alola-meadow"];

const ALOLA_UNTIL_ALYXIA = [
  ...ALOLA_UNTIL_PECTORIUS,
  "alola-route-4-",
  "alola-route-5-",
  "alola-route-6-",
  "alola-route-7-",
  "alola-route-8-",
  "alola-route-9-",
  "alola-digletts-tunnel-",
  "memorial-hill",
  "akala-outskirts",
  "paniola-ranch",
];
const ALOLA_RIVALS_UNTIL_ALYXIA = [
  ...ALOLA_RIVALS_UNTIL_PECTORIUS,
  "heahea-city",
  "paniola-town",
  "alola-route-5-1",
  "akala-outskirts",
];
const ALOLA_VISITS_UNTIL_ALYXIA = [...ALOLA_VISITS_UNTIL_PECTORIUS, "alola-breaches"];
const ALOLA_SITES_UNTIL_ALYXIA = ["trial-ilima", "trial-lana", "trial-kiawe", "trial-mallow"];

const ALOLA_UNTIL_DANH = [
  ...ALOLA_UNTIL_ALYXIA,
  "malie-garden",
  "alola-route-10-",
  "alola-route-11-",
  "alola-route-12-",
  "alola-route-14-",
  "alola-route-15-",
  "alola-route-16-",
  "alola-route-17-",
  "ulaula-meadow",
  "blush-mountain",
];
const ALOLA_RIVALS_UNTIL_KOKOHIO = [
  ...ALOLA_RIVALS_UNTIL_ALYXIA,
  "malie-city",
  "malie-garden",
  "mount-hokulani",
  "alola-route-15-1",
];
const ALOLA_VISITS_UNTIL_KOKOHIO = [
  ...ALOLA_VISITS_UNTIL_ALYXIA,
  "alola-aether-visit",
  "alola-acerola",
];
const ALOLA_SITES_UNTIL_KOKOHIO = [
  ...ALOLA_SITES_UNTIL_ALYXIA,
  "aether-breach",
  "trial-sophocles",
  "trial-acerola",
];
const ALOLA_RIVALS_UNTIL_DANH = [...ALOLA_RIVALS_UNTIL_KOKOHIO, "aether-house"];
const ALOLA_VISITS_UNTIL_DANH = [...ALOLA_VISITS_UNTIL_KOKOHIO, "alola-lillie-taken"];
const ALOLA_SITES_UNTIL_DANH = [...ALOLA_SITES_UNTIL_KOKOHIO, "shady-house"];

const ALOLA_UNTIL_AUTEL = [
  ...ALOLA_UNTIL_DANH,
  "poni-wilds",
  "ancient-poni-path",
  "vast-poni-canyon",
];
const ALOLA_VISITS_UNTIL_AUTEL = [
  ...ALOLA_VISITS_UNTIL_DANH,
  "alola-hapu-kahuna",
  "alola-flute",
  "alola-altar",
];
const ALOLA_SITES_UNTIL_AUTEL = [...ALOLA_SITES_UNTIL_DANH, "aether-raid", "trial-canyon"];
const ALOLA_RIVALS_UNTIL_LIGUE = [
  ...ALOLA_RIVALS_UNTIL_DANH,
  "mount-lanakila-base",
  "mount-lanakila-summit",
];
const ALOLA_SITES_UNTIL_LIGUE = [...ALOLA_SITES_UNTIL_AUTEL, "ultra-space"];

/** L'avancée de Galar : chaque liste reprend la précédente. */
const GALAR_UNTIL_PERCY = ["galar-route-2-", "galar-route-3-", "galar-mine-", "galar-route-4-"];
const GALAR_VISITS_UNTIL_PERCY = ["galar-weald", "galar-pokedex", "galar-letter", "galar-ceremony"];
const GALAR_RIVALS_UNTIL_PERCY = ["postwick", "galar-route-2-4", "motostoke", "galar-mine-north"];

const GALAR_UNTIL_KABU = [
  ...GALAR_UNTIL_PERCY,
  "galar-route-5-",
  "galar-mine-no-2-",
  "motostoke-outskirts",
];
const GALAR_VISITS_UNTIL_KABU = [...GALAR_VISITS_UNTIL_PERCY, "galar-bike", "galar-rose"];
const GALAR_RIVALS_UNTIL_KABU = [
  ...GALAR_RIVALS_UNTIL_PERCY,
  "galar-route-5-4",
  "galar-mine-no-2-south",
];

const GALAR_UNTIL_SALLY = [...GALAR_UNTIL_KABU, "galar-route-6-", "glimwood-tangle-"];
const GALAR_VISITS_UNTIL_SALLY = [
  ...GALAR_VISITS_UNTIL_KABU,
  "galar-vault",
  "galar-noise",
  "galar-mural",
];
const GALAR_RIVALS_UNTIL_SALLY = [
  ...GALAR_RIVALS_UNTIL_KABU,
  "motostoke",
  "stow-on-side",
  "stow-on-side",
];

const GALAR_UNTIL_LIGUE = [
  ...GALAR_UNTIL_SALLY,
  "galar-route-7-",
  "galar-route-8-",
  "galar-route-9-",
  "galar-route-10-",
];
const GALAR_VISITS_UNTIL_LIGUE = [
  ...GALAR_VISITS_UNTIL_SALLY,
  "galar-heir",
  "galar-hero-bath",
  "galar-water-bike",
];
const GALAR_RIVALS_UNTIL_LIGUE = [
  ...GALAR_RIVALS_UNTIL_SALLY,
  "galar-route-7-3",
  "circhester",
  "galar-route-9-7",
];
const GALAR_SITES_UNTIL_TARAK = [
  "budew-inn",
  "spikemuth-yell",
  "galar-semifinals",
  "rose-tower",
  "galar-finals",
  "energy-plant",
];

/** L'avancée de Paldea : la Chasse aux Trésors ouverte, puis les trois routes au bout. */
const PALDEA_RIVALS_UNTIL_CHASSE = ["cabo-poco", "poco-path-2", "south-one-3"];
const PALDEA_VISITS_UNTIL_CHASSE = ["paldea-koraidon", "paldea-academy"];
const PALDEA_VISITS_UNTIL_LIGUE = [
  ...PALDEA_VISITS_UNTIL_CHASSE,
  "paldea-herb-sweet",
  "paldea-herb-bitter",
  "paldea-herb-salty",
  "paldea-herb-sour",
  "paldea-herb-spicy",
  "paldea-wallet",
];
const PALDEA_RIVALS_UNTIL_LIGUE = [
  ...PALDEA_RIVALS_UNTIL_CHASSE,
  "mesagoza",
  "medali",
  "alfornada",
];
const PALDEA_SITES_UNTIL_LIGUE = [
  "academy-gate",
  "titan-cliff",
  "titan-sky",
  "titan-steel",
  "titan-quake",
  "titan-dragon",
  "star-segin",
  "star-schedar",
  "star-tsih",
  "star-ruchbah",
  "star-caph",
];
const PALDEA_SITES_UNTIL_ZONE_ZERO = [
  ...PALDEA_SITES_UNTIL_LIGUE,
  "paldea-elite-four",
  "titan-finale",
  "star-finale",
];

const SINNOH_UNTIL_OREBURGH = ["route-202-", "route-203-", "oreburgh-gate-", "oreburgh-mine"];
const SINNOH_UNTIL_WINDWORKS = [...SINNOH_UNTIL_OREBURGH, "route-204-", "route-205-1"];
const SINNOH_UNTIL_ETERNA = [...SINNOH_UNTIL_WINDWORKS, "route-205-", "eterna-forest-"];
const SINNOH_UNTIL_HEARTHOME = [...SINNOH_UNTIL_ETERNA, "route-206-", "route-207-", "route-208-"];
const SINNOH_UNTIL_VEILSTONE = [
  ...SINNOH_UNTIL_HEARTHOME,
  "route-209-",
  "route-210-1",
  "route-210-2",
  "route-215-",
];
const SINNOH_UNTIL_PASTORIA = [...SINNOH_UNTIL_VEILSTONE, "route-214-", "route-213-"];
const SINNOH_UNTIL_CELESTIC = [...SINNOH_UNTIL_PASTORIA, "route-210-"];
const SINNOH_UNTIL_SNOWPOINT = [
  ...SINNOH_UNTIL_CELESTIC,
  "route-218-",
  "route-211-",
  "route-216-",
  "route-217-",
];
const SINNOH_RIVALS_UNTIL_CANALAVE = ["route-209-1", "route-213-1", "canalave-city"];
const SINNOH_SITES_UNTIL_LAKES = [
  "galactic-eterna-building",
  "veilstone-warehouse",
  "valor-lakefront",
  "celestic-ruins",
  "lake-valor-galactic",
  "lake-verity-galactic",
];
const SINNOH_UNTIL_SUNYSHORE = [...SINNOH_UNTIL_SNOWPOINT, "route-222-"];
const SINNOH_UNTIL_LEAGUE = [
  ...SINNOH_UNTIL_SUNYSHORE,
  "route-223-",
  "victory-road-south",
  "victory-road-2",
];
const SINNOH_UNTIL_STARK_MOUNTAIN = [
  ...SINNOH_UNTIL_LEAGUE,
  "victory-road-north",
  "route-225-",
  "route-226-",
  "route-227-",
];
const SINNOH_SITES_UNTIL_LEAGUE = ["galactic-hq", "spear-pillar"];
const SINNOH_SITES_UNTIL_ETERNA = ["jubilife-galactic", "floaroma-meadow", "valley-windworks"];
const SINNOH_VISITS_UNTIL_ETERNA = [
  "sinnoh-lake-verity",
  "sinnoh-pokedex",
  "roark-mine",
  "cheryl",
  "eterna-statue",
];
/** Bianca et Tcheren attendent tous les deux à Renouet. */
const UNOVA_RIVALS_UNTIL_STRIATON = [
  "nuvema-town",
  "nuvema-town",
  "accumula-town",
  "unova-route-2-3",
  "striaton-city",
];
const UNOVA_VISITS_UNTIL_STRIATON = ["unova-pokedex", "unova-accumula-speech"];
const UNOVA_UNTIL_CASTELIA = [
  "unova-route-2-",
  "unova-route-3-",
  "dreamyard",
  "pinwheel-forest-",
  "castelia-city",
];
const UNOVA_RIVALS_UNTIL_CASTELIA = [
  ...UNOVA_RIVALS_UNTIL_STRIATON,
  "unova-route-3-2",
  "nacrene-city",
];
const UNOVA_VISITS_UNTIL_CASTELIA = [...UNOVA_VISITS_UNTIL_STRIATON, "unova-fennel"];
const UNOVA_SITES_UNTIL_CASTELIA = [
  "dreamyard-plasma",
  "wellspring-plasma",
  "pinwheel-plasma",
  "castelia-plasma",
];
const UNOVA_UNTIL_DRIFTVEIL = [
  ...UNOVA_UNTIL_CASTELIA,
  "unova-route-4-",
  "nimbasa-city",
  "unova-route-5-",
  "cold-storage",
  "driftveil-city",
];
const UNOVA_RIVALS_UNTIL_DRIFTVEIL = [
  ...UNOVA_RIVALS_UNTIL_CASTELIA,
  "unova-route-4-1",
  "unova-route-4-3",
  "nimbasa-city",
  "unova-route-5-1",
];
const UNOVA_VISITS_UNTIL_DRIFTVEIL = [...UNOVA_VISITS_UNTIL_CASTELIA, "unova-clay"];
const UNOVA_SITES_UNTIL_DRIFTVEIL = [
  ...UNOVA_SITES_UNTIL_CASTELIA,
  "nimbasa-plasma",
  "cold-storage-plasma",
];
const UNOVA_UNTIL_ICIRRUS = [
  ...UNOVA_UNTIL_DRIFTVEIL,
  "unova-route-6-",
  "chargestone-cave-",
  "unova-route-7-",
  "celestial-tower",
  "mistralton-city",
  "twist-mountain-",
  "icirrus-city",
];
const UNOVA_RIVALS_UNTIL_ICIRRUS = [
  ...UNOVA_RIVALS_UNTIL_DRIFTVEIL,
  "unova-route-6-1",
  "chargestone-cave-north",
  "twist-mountain-west",
];
const UNOVA_VISITS_UNTIL_ICIRRUS = [
  ...UNOVA_VISITS_UNTIL_DRIFTVEIL,
  "unova-celestial-bell",
  "unova-alder",
];
const UNOVA_UNTIL_OPELUCID = [
  ...UNOVA_UNTIL_ICIRRUS,
  "dragonspiral-tower",
  "desert-resort",
  "relic-castle",
  "unova-route-8-",
  "unova-route-9-",
  "opelucid-city",
];
const UNOVA_RIVALS_UNTIL_OPELUCID = [...UNOVA_RIVALS_UNTIL_ICIRRUS, "unova-route-8-3"];
const UNOVA_VISITS_UNTIL_OPELUCID = [
  ...UNOVA_VISITS_UNTIL_ICIRRUS,
  "unova-light-stone",
  "unova-dragon-legend",
];
const UNOVA_SITES_UNTIL_OPELUCID = [
  ...UNOVA_SITES_UNTIL_DRIFTVEIL,
  "dragonspiral-plasma",
  "relic-plasma",
];
const KALOS_UNTIL_RELIFAC = [
  "kalos-route-2-",
  "kalos-route-3-",
  "santalune-forest-",
  "kalos-route-4-",
  "kalos-route-5-",
  "kalos-route-6-",
  "connecting-cave-",
  "kalos-route-8-",
  "kalos-route-9-",
];
const KALOS_RIVALS_UNTIL_RELIFAC = [
  "vaniville-town",
  "lumiose-city",
  "kalos-route-5-1",
  "kalos-route-7-1",
  "kalos-route-7-1",
];
const KALOS_VISITS_UNTIL_RELIFAC = [
  "kalos-pokedex",
  "kalos-sycamore",
  "kalos-lysandre",
  "kalos-poke-flute",
];
const KALOS_SITES_UNTIL_RELIFAC = ["glittering-flare"];
const KALOS_UNTIL_YANTREIZH = [
  ...KALOS_UNTIL_RELIFAC,
  "kalos-route-10-",
  "kalos-route-11-",
  "reflection-cave-",
];
const KALOS_RIVALS_UNTIL_YANTREIZH = [
  ...KALOS_RIVALS_UNTIL_RELIFAC,
  "geosenge-town",
  "tower-of-mastery",
];
const KALOS_VISITS_UNTIL_YANTREIZH = [...KALOS_VISITS_UNTIL_RELIFAC];
const KALOS_SITES_UNTIL_YANTREIZH = [...KALOS_SITES_UNTIL_RELIFAC];
const KALOS_UNTIL_ILLUMIS = [...KALOS_UNTIL_YANTREIZH, "kalos-route-12-", "kalos-route-13-"];
const KALOS_RIVALS_UNTIL_ILLUMIS = [
  ...KALOS_RIVALS_UNTIL_YANTREIZH,
  "tower-of-mastery",
  "coumarine-city",
];
const KALOS_VISITS_UNTIL_ILLUMIS = [
  ...KALOS_VISITS_UNTIL_YANTREIZH,
  "kalos-mega-scene",
  "kalos-surf",
];
const KALOS_SITES_UNTIL_ILLUMIS = [...KALOS_SITES_UNTIL_YANTREIZH, "power-plant-flare"];
const KALOS_UNTIL_LABOS = [
  ...KALOS_UNTIL_ILLUMIS,
  "kalos-route-14-",
  "kalos-route-15-",
  "kalos-route-17-",
  "frost-cavern",
];
const KALOS_RIVALS_UNTIL_LABOS = [
  ...KALOS_RIVALS_UNTIL_ILLUMIS,
  "kalos-route-14-1",
  "anistar-city",
];
const KALOS_VISITS_UNTIL_LABOS = [
  ...KALOS_VISITS_UNTIL_ILLUMIS,
  "kalos-master-ball",
  "kalos-flare-broadcast",
];
const KALOS_SITES_UNTIL_LABOS = [...KALOS_SITES_UNTIL_ILLUMIS, "ball-factory-flare", "frost-flare"];
const KALOS_UNTIL_LIGUE = [
  ...KALOS_UNTIL_LABOS,
  "kalos-route-18-",
  "kalos-route-19-",
  "kalos-route-20-",
  "kalos-route-21-",
  "victory-road-",
];
const KALOS_RIVALS_UNTIL_LIGUE = [
  ...KALOS_RIVALS_UNTIL_LABOS,
  "couriway-town",
  "kalos-route-19-1",
  "kalos-route-19-1",
  "kalos-route-19-1",
  "victory-road-south",
];
const KALOS_VISITS_UNTIL_LIGUE = [...KALOS_VISITS_UNTIL_LABOS, "kalos-wulfric"];
const KALOS_SITES_UNTIL_LIGUE = [...KALOS_SITES_UNTIL_LABOS, "lysandre-labs", "flare-hq"];
const SINNOH_RIVALS = ["twinleaf-town", "route-203-1"];

const UNTIL_GOLDENROD = [
  "route-30-",
  "route-31-",
  "route-32-",
  "union-cave-",
  "route-33-",
  "route-34-",
];
const UNTIL_ECRUTEAK = [
  ...UNTIL_GOLDENROD,
  "route-35-",
  "national-park-",
  "route-36-",
  "route-37-",
];
const UNTIL_CIANWOOD = [...UNTIL_ECRUTEAK, "route-38-", "route-39-", "route-40-", "route-41-"];
const UNTIL_MAHOGANY = [...UNTIL_CIANWOOD, "route-42-", "route-43-", "lake-of-rage"];
const UNTIL_BLACKTHORN = [...UNTIL_MAHOGANY, "route-44-"];
const UNTIL_JOHTO_LEAGUE = [
  ...UNTIL_BLACKTHORN,
  "route-45-",
  "route-46-",
  "route-27-",
  "route-26-",
];

const SITES_UNTIL_MAHOGANY = [
  "sprout-tower",
  "slowpoke-well",
  "burned-tower",
  "dance-theater",
  "lighthouse",
  "mahogany-hideout",
];
const SITES_UNTIL_BLACKTHORN = [
  ...SITES_UNTIL_MAHOGANY,
  "radio-tower",
  "goldenrod-warehouse",
  "radio-tower-top",
];
const SITES_UNTIL_JOHTO_LEAGUE = [...SITES_UNTIL_BLACKTHORN, "dragons-den", "kimono-girls"];

const HOENN_UNTIL_MOSSDEEP = [
  ...HOENN_UNTIL_FORTREE,
  "route-120-",
  "route-121-",
  "route-122-",
  "route-124-",
];
const HOENN_UNTIL_SOOTOPOLIS = [...HOENN_UNTIL_MOSSDEEP, "route-126-", "route-127-", "route-128-"];
const HOENN_UNTIL_SKY_PILLAR = [
  ...HOENN_UNTIL_SOOTOPOLIS,
  "route-129-",
  "route-130-",
  "route-131-",
];
const HOENN_VISITS_UNTIL_MOSSDEEP = [
  ...HOENN_VISITS,
  "meteorite",
  "go-goggles",
  "wally-ralts",
  "hoenn-surf",
  "devon-scope",
  "submarine-stolen",
];
const HOENN_VISITS_UNTIL_LEAGUE = [
  ...HOENN_VISITS_UNTIL_MOSSDEEP,
  "hoenn-dive",
  "hoenn-titans",
  "wallace-cave-of-origin",
  "rayquaza-awakening",
  "sootopolis-saved",
];
const HOENN_SITES_UNTIL_MOSSDEEP = [
  "rusturf-tunnel",
  "oceanic-museum",
  "wally-mauville",
  "mt-chimney",
  "weather-institute",
  "mt-pyre-summit",
  "magma-hideout",
  "aqua-hideout",
];
const HOENN_SITES_UNTIL_SOOTOPOLIS = [
  ...HOENN_SITES_UNTIL_MOSSDEEP,
  "space-center",
  "seafloor-cavern",
];

const AFTER_LEAGUE: Checkpoint = {
  position: "cerulean-city",
  lastCenter: "cerulean-city",
  team: [
    { species: "starter", level: 60 },
    { species: "pidgey", level: 57 },
    { species: "pikachu", level: 55 },
    { species: "geodude", level: 56 },
    { species: "magikarp", level: 55 },
    { species: "snorlax", level: 55 },
  ],
  clearedPrefixes: UNTIL_LEAGUE,
  gyms: 8,
  rivals: ["pallet-town", "route-22-1", "cerulean-city", "route-22-1"],
  visits: PARCEL_VISITS,
  money: 80000,
  potions: 20,
  keyItems: ["ss-ticket", "hm-surf", "hm-strength"],
  sites: [
    "ss-anne",
    "rocket-hideout",
    "pokemon-tower",
    "silph-co",
    "pokemon-mansion",
    "elite-four",
  ],
  flags: [Flag.SnorlaxRoute12, Flag.SnorlaxRoute16, Flag.SafariExplored],
  items: { [AdventureItemId.GreatBall]: 20 },
};

const STORY_CHECKPOINTS = {
  "apres-labo": {
    position: "pallet-town",
    lastCenter: "pallet-town",
    team: [{ species: "starter", level: 6 }],
    clearedPrefixes: [],
    gyms: 0,
    rivals: ["pallet-town"],
    visits: [],
    money: 3175,
    potions: 2,
  },
  "colis-livre": {
    position: "pallet-town",
    lastCenter: "viridian-city",
    team: [
      { species: "starter", level: 9 },
      { species: "pidgey", level: 6 },
    ],
    clearedPrefixes: [],
    gyms: 0,
    rivals: ["pallet-town"],
    visits: PARCEL_VISITS,
    money: 3175,
    potions: 3,
    // De quoi comparer les balls au scénario de capture, avant que les boutiques vendent la Super Ball.
    items: { [AdventureItemId.GreatBall]: 5 },
  },
  argenta: {
    position: "pewter-city",
    lastCenter: "pewter-city",
    team: [
      { species: "starter", level: 13 },
      { species: "pidgey", level: 11 },
      { species: "pikachu", level: 9 },
    ],
    clearedPrefixes: ["route-22-", "route-2-", "viridian-forest-"],
    gyms: 0,
    rivals: ["pallet-town", "route-22-1"],
    visits: PARCEL_VISITS,
    money: 4200,
    potions: 4,
  },
  azuria: {
    position: "route-4-5",
    lastCenter: "pewter-city",
    team: [
      { species: "starter", level: 18 },
      { species: "pidgey", level: 17 },
      { species: "pikachu", level: 15 },
      { species: "geodude", level: 13 },
    ],
    clearedPrefixes: [
      "route-22-",
      "route-2-",
      "viridian-forest-",
      "route-3-",
      "mt-moon-",
      "route-4-",
    ],
    gyms: 1,
    rivals: ["pallet-town", "route-22-1"],
    visits: PARCEL_VISITS,
    money: 6500,
    potions: 5,
    // De quoi voir une évolution par pierre sur le Pikachu (plan 259).
    items: { [AdventureItemId.ThunderStone]: 1 },
  },
  carmin: {
    position: "vermilion-city",
    lastCenter: "vermilion-city",
    team: [
      { species: "starter", level: 25 },
      { species: "pidgey", level: 23 },
      { species: "pikachu", level: 22 },
      { species: "geodude", level: 22 },
    ],
    clearedPrefixes: UNTIL_VERMILION,
    gyms: 2,
    rivals: ["pallet-town", "route-22-1", "cerulean-city"],
    visits: PARCEL_VISITS,
    money: 8000,
    potions: 6,
    keyItems: ["ss-ticket"],
  },
  celadopole: {
    position: "celadon-city",
    lastCenter: "celadon-city",
    team: [
      { species: "starter", level: 32 },
      { species: "pidgey", level: 30 },
      { species: "pikachu", level: 28 },
      { species: "geodude", level: 28 },
      { species: "magikarp", level: 25 },
    ],
    clearedPrefixes: UNTIL_CELADON,
    gyms: 3,
    rivals: ["pallet-town", "route-22-1", "cerulean-city"],
    visits: PARCEL_VISITS,
    money: 15000,
    potions: 8,
    keyItems: ["ss-ticket"],
    sites: ["ss-anne"],
  },
  // Le rival se balade Route 7 : au premier pas de Red vers l'ouest, il passe Safrania et l'attend Route 8 (plan 337).
  "rival-balade": {
    position: "lavender-town",
    lastCenter: "lavender-town",
    team: [
      { species: "starter", level: 30 },
      { species: "pidgey", level: 27 },
      { species: "pikachu", level: 26 },
      { species: "geodude", level: 26 },
    ],
    clearedPrefixes: UNTIL_CELADON,
    gyms: 3,
    rivals: ["pallet-town", "route-22-1", "cerulean-city"],
    visits: PARCEL_VISITS,
    money: 12000,
    potions: 8,
    keyItems: ["ss-ticket"],
    sites: ["ss-anne"],
    wanderers: { steps: 2, places: { rival: { node: "route-7-1", since: 0, level: 29 } } },
  },
  // Un sbire tient le Pont Pépite ; Léo, deux étapes plus loin, donne le Passe Bateau, et d'autres s'installent au
  // sud d'Azuria (plan 337).
  "team-rocket": {
    position: "cerulean-city",
    lastCenter: "cerulean-city",
    team: [
      { species: "starter", level: 21 },
      { species: "pidgey", level: 19 },
      { species: "pikachu", level: 18 },
      { species: "geodude", level: 18 },
    ],
    clearedPrefixes: [...UNTIL_CERULEAN, "route-24-", "route-25-"],
    gyms: 2,
    rivals: ["pallet-town", "route-22-1", "cerulean-city"],
    visits: PARCEL_VISITS,
    money: 6500,
    potions: 5,
  },
  // Quatre sbires barrent le bas de la Piste Cyclable ; Parmanie reste ouverte par l'est (plan 337).
  "team-rocket-barrage": {
    position: "route-18-2",
    lastCenter: "celadon-city",
    team: [
      { species: "starter", level: 38 },
      { species: "pidgey", level: 35 },
      { species: "pikachu", level: 33 },
      { species: "geodude", level: 34 },
      { species: "magikarp", level: 32 },
    ],
    clearedPrefixes: UNTIL_FUCHSIA,
    gyms: 4,
    rivals: ["pallet-town", "route-22-1", "cerulean-city"],
    visits: PARCEL_VISITS,
    money: 25000,
    potions: 10,
    keyItems: ["ss-ticket"],
    sites: ["ss-anne", "rocket-hideout", "pokemon-tower"],
    flags: [Flag.SnorlaxRoute12, Flag.SnorlaxRoute16],
  },
  // Après la Tour Pokémon : la Pokéflûte en poche, les deux Ronflex dorment encore.
  ronflex: {
    position: "celadon-city",
    lastCenter: "celadon-city",
    team: [
      { species: "starter", level: 36 },
      { species: "pidgey", level: 33 },
      { species: "pikachu", level: 31 },
      { species: "geodude", level: 32 },
      { species: "magikarp", level: 30 },
    ],
    clearedPrefixes: UNTIL_CELADON,
    gyms: 4,
    rivals: ["pallet-town", "route-22-1", "cerulean-city"],
    visits: PARCEL_VISITS,
    money: 20000,
    potions: 8,
    keyItems: ["ss-ticket"],
    sites: ["ss-anne", "rocket-hideout", "pokemon-tower"],
  },
  parmanie: {
    position: "fuchsia-city",
    lastCenter: "fuchsia-city",
    team: [
      { species: "starter", level: 40 },
      { species: "pidgey", level: 37 },
      { species: "pikachu", level: 35 },
      { species: "geodude", level: 36 },
      { species: "magikarp", level: 34 },
      { species: "snorlax", level: 32 },
    ],
    clearedPrefixes: UNTIL_FUCHSIA,
    gyms: 4,
    rivals: ["pallet-town", "route-22-1", "cerulean-city"],
    visits: PARCEL_VISITS,
    money: 25000,
    potions: 10,
    keyItems: ["ss-ticket"],
    sites: ["ss-anne", "rocket-hideout", "pokemon-tower"],
    flags: [Flag.SnorlaxRoute12, Flag.SnorlaxRoute16],
  },
  "cramois-ile": {
    position: "cinnabar-island",
    lastCenter: "cinnabar-island",
    team: [
      { species: "starter", level: 46 },
      { species: "pidgey", level: 43 },
      { species: "pikachu", level: 41 },
      { species: "geodude", level: 42 },
      { species: "magikarp", level: 41 },
      { species: "snorlax", level: 40 },
    ],
    clearedPrefixes: UNTIL_CINNABAR,
    gyms: 6,
    rivals: ["pallet-town", "route-22-1", "cerulean-city"],
    visits: PARCEL_VISITS,
    money: 40000,
    potions: 12,
    keyItems: ["ss-ticket", "hm-surf", "hm-strength"],
    sites: ["ss-anne", "rocket-hideout", "pokemon-tower", "silph-co"],
    flags: [Flag.SnorlaxRoute12, Flag.SnorlaxRoute16, Flag.SafariExplored],
  },
  ligue: {
    position: "indigo-plateau",
    lastCenter: "indigo-plateau",
    team: [
      { species: "starter", level: 55 },
      { species: "pidgey", level: 52 },
      { species: "pikachu", level: 50 },
      { species: "geodude", level: 51 },
      { species: "magikarp", level: 50 },
      { species: "snorlax", level: 50 },
    ],
    clearedPrefixes: UNTIL_LEAGUE,
    gyms: 8,
    rivals: ["pallet-town", "route-22-1", "cerulean-city", "route-22-1"],
    visits: PARCEL_VISITS,
    money: 60000,
    potions: 20,
    keyItems: ["ss-ticket", "hm-surf", "hm-strength"],
    sites: ["ss-anne", "rocket-hideout", "pokemon-tower", "silph-co", "pokemon-mansion"],
    flags: [Flag.SnorlaxRoute12, Flag.SnorlaxRoute16, Flag.SafariExplored],
  },
  "apres-ligue": AFTER_LEAGUE,
  // Après la Ligue, le légendaire en balade est Route 9, à trois étapes : il s'éloigne au premier pas vers lui (plan 339).
  "legendaire-errant": {
    ...AFTER_LEAGUE,
    position: "route-5-1",
    wanderers: { steps: 2, places: { "roaming-legend": { node: "route-9-2", since: 0 } } },
  },
  // Le même, engagé Route 24 : par Azuria, il n'a plus que le cul-de-sac de la Route 25.
  "legendaire-coince": {
    ...AFTER_LEAGUE,
    position: "route-5-1",
    wanderers: { steps: 2, places: { "roaming-legend": { node: "route-24-1", since: 0 } } },
  },
  // Tout Kanto fait, au Plateau Indigo : prêt à partir pour Johto, aux niveaux du robot.
  "kanto-fini": {
    asPlayed: true,
    position: "indigo-plateau",
    lastCenter: "indigo-plateau",
    team: [
      { species: "starter", level: 74 },
      { species: "pidgey", level: 72 },
      { species: "pikachu", level: 71 },
      { species: "geodude", level: 70 },
      { species: "magikarp", level: 70 },
      { species: "snorlax", level: 70 },
    ],
    clearedPrefixes: UNTIL_LEAGUE,
    gyms: 8,
    rivals: ["pallet-town", "route-22-1", "cerulean-city", "route-22-1"],
    visits: PARCEL_VISITS,
    money: 70000,
    potions: 10,
    keyItems: ["ss-ticket", "hm-surf", "hm-strength"],
    sites: [
      "ss-anne",
      "rocket-hideout",
      "pokemon-tower",
      "silph-co",
      "pokemon-mansion",
      "elite-four",
    ],
    flags: [Flag.SnorlaxRoute12, Flag.SnorlaxRoute16, Flag.SafariExplored],
    items: { [AdventureItemId.GreatBall]: 10, [AdventureItemId.HyperPotion]: 8 },
  },
  // Le starter en main, avant la Route 29.
  "hoenn-depart": {
    region: AdventureRegionId.Hoenn,
    asPlayed: true,
    position: "littleroot-town",
    lastCenter: "littleroot-town",
    team: [{ species: "starter", level: 5 }],
    clearedPrefixes: [],
    gyms: 0,
    rivals: [],
    visits: [],
    money: 3000,
    potions: 2,
  },
  // Devant Roxanne : le Bois Clémenti et les élèves de l'Arène sont faits.
  "hoenn-roxanne": {
    region: AdventureRegionId.Hoenn,
    asPlayed: true,
    position: "rustboro-city",
    lastCenter: "rustboro-city",
    team: [
      { species: "starter", level: 15 },
      { species: "ralts", level: 12 },
      { species: "wingull", level: 12 },
      { species: "shroomish", level: 12 },
    ],
    clearedPrefixes: HOENN_UNTIL_RUSTBORO,
    gyms: 0,
    rivals: ["route-103-1"],
    visits: ["hoenn-pokedex"],
    money: 4000,
    potions: 4,
    gymBeforeLeader: "rustboro-city",
  },
  // Devant Bastien : la lettre est livrée.
  "hoenn-bastien": {
    region: AdventureRegionId.Hoenn,
    asPlayed: true,
    position: "dewford-town",
    lastCenter: "dewford-town",
    team: [
      { species: "starter", level: 19 },
      { species: "ralts", level: 17 },
      { species: "wingull", level: 17 },
      { species: "shroomish", level: 17 },
    ],
    clearedPrefixes: [...HOENN_UNTIL_RUSTBORO, "route-116-", "granite-cave"],
    gyms: 1,
    rivals: ["route-103-1", "rustboro-city"],
    visits: ["hoenn-pokedex", "devon-letter", "briney-cottage", "steven-letter-delivery"],
    money: 6000,
    potions: 6,
    sites: ["rusturf-tunnel"],
    gymBeforeLeader: "dewford-town",
  },
  // Devant Voltère : le Pack Devon est livré, Timmy est battu.
  "hoenn-voltere": {
    region: AdventureRegionId.Hoenn,
    asPlayed: true,
    position: "mauville-city",
    lastCenter: "mauville-city",
    team: [
      { species: "starter", level: 25 },
      { species: "ralts", level: 23 },
      { species: "wingull", level: 23 },
      { species: "shroomish", level: 23 },
      { species: "poochyena", level: 23 },
    ],
    clearedPrefixes: HOENN_UNTIL_MAUVILLE,
    gyms: 2,
    rivals: HOENN_RIVALS,
    visits: HOENN_VISITS,
    money: 14000,
    potions: 8,
    sites: ["rusturf-tunnel", "oceanic-museum", "wally-mauville"],
    gymBeforeLeader: "mauville-city",
  },
  // Devant Adriane : la Team Magma a quitté le Mont Chimnée.
  "hoenn-adriane": {
    region: AdventureRegionId.Hoenn,
    asPlayed: true,
    position: "lavaridge-town",
    lastCenter: "lavaridge-town",
    team: [
      { species: "starter", level: 34 },
      { species: "ralts", level: 32 },
      { species: "wingull", level: 32 },
      { species: "shroomish", level: 32 },
      { species: "poochyena", level: 32 },
      { species: "numel", level: 31 },
    ],
    clearedPrefixes: HOENN_UNTIL_LAVARIDGE,
    gyms: 3,
    rivals: HOENN_RIVALS,
    visits: [...HOENN_VISITS, "meteorite"],
    money: 30000,
    potions: 8,
    sites: ["rusturf-tunnel", "oceanic-museum", "wally-mauville", "mt-chimney"],
    gymBeforeLeader: "lavaridge-town",
  },
  // Devant Norman : quatre badges, les Lunettes Sable en poche.
  "hoenn-norman": {
    region: AdventureRegionId.Hoenn,
    asPlayed: true,
    position: "petalburg-city",
    lastCenter: "petalburg-city",
    team: [
      { species: "starter", level: 38 },
      { species: "ralts", level: 36 },
      { species: "wingull", level: 36 },
      { species: "shroomish", level: 36 },
      { species: "poochyena", level: 36 },
      { species: "numel", level: 35 },
    ],
    clearedPrefixes: HOENN_UNTIL_LAVARIDGE,
    gyms: 4,
    rivals: HOENN_RIVALS,
    visits: [...HOENN_VISITS, "meteorite", "go-goggles", "wally-ralts"],
    money: 50000,
    potions: 10,
    sites: ["rusturf-tunnel", "oceanic-museum", "wally-mauville", "mt-chimney"],
    gymBeforeLeader: "petalburg-city",
  },
  // Devant Alizée : le Centre Météo est libre, le Devon Scope en poche.
  "hoenn-alizee": {
    region: AdventureRegionId.Hoenn,
    asPlayed: true,
    position: "fortree-city",
    lastCenter: "fortree-city",
    team: [
      { species: "starter", level: 47 },
      { species: "ralts", level: 45 },
      { species: "wingull", level: 45 },
      { species: "shroomish", level: 45 },
      { species: "poochyena", level: 45 },
      { species: "numel", level: 44 },
    ],
    clearedPrefixes: HOENN_UNTIL_FORTREE,
    gyms: 5,
    rivals: [...HOENN_RIVALS, "route-119-6"],
    visits: [
      ...HOENN_VISITS,
      "meteorite",
      "go-goggles",
      "wally-ralts",
      "hoenn-surf",
      "devon-scope",
    ],
    money: 80000,
    potions: 10,
    sites: [
      "rusturf-tunnel",
      "oceanic-museum",
      "wally-mauville",
      "mt-chimney",
      "weather-institute",
    ],
    gymBeforeLeader: "fortree-city",
  },
  // Devant Lévy et Tatia : le large de Nénucrique est ouvert.
  "hoenn-levy-tatia": {
    region: AdventureRegionId.Hoenn,
    asPlayed: true,
    position: "mossdeep-city",
    lastCenter: "mossdeep-city",
    team: [
      { species: "starter", level: 58 },
      { species: "ralts", level: 57 },
      { species: "wingull", level: 56 },
      { species: "shroomish", level: 55 },
      { species: "poochyena", level: 55 },
      { species: "numel", level: 54 },
    ],
    clearedPrefixes: HOENN_UNTIL_MOSSDEEP,
    gyms: 6,
    rivals: [...HOENN_RIVALS, "route-119-6", "lilycove-city"],
    visits: HOENN_VISITS_UNTIL_MOSSDEEP,
    money: 200000,
    potions: 12,
    items: { [AdventureItemId.UltraBall]: 10 },
    sites: HOENN_SITES_UNTIL_MOSSDEEP,
    gymBeforeLeader: "mossdeep-city",
  },
  // Kyogre vient de s'éveiller : Groudon et lui se battent à Atalanopolis.
  "hoenn-atalanopolis": {
    region: AdventureRegionId.Hoenn,
    asPlayed: true,
    position: "sootopolis-city",
    lastCenter: "sootopolis-city",
    team: [
      { species: "starter", level: 62 },
      { species: "ralts", level: 61 },
      { species: "wingull", level: 60 },
      { species: "shroomish", level: 59 },
      { species: "poochyena", level: 59 },
      { species: "numel", level: 58 },
    ],
    clearedPrefixes: HOENN_UNTIL_SOOTOPOLIS,
    gyms: 7,
    rivals: [...HOENN_RIVALS, "route-119-6", "lilycove-city"],
    visits: [...HOENN_VISITS_UNTIL_MOSSDEEP, "hoenn-dive"],
    money: 240000,
    potions: 12,
    items: { [AdventureItemId.UltraBall]: 10 },
    sites: HOENN_SITES_UNTIL_SOOTOPOLIS,
  },
  // Devant Juan : Rayquaza a calmé Groudon et Kyogre.
  "hoenn-juan": {
    region: AdventureRegionId.Hoenn,
    asPlayed: true,
    position: "sootopolis-city",
    lastCenter: "sootopolis-city",
    team: [
      { species: "starter", level: 65 },
      { species: "ralts", level: 64 },
      { species: "wingull", level: 63 },
      { species: "shroomish", level: 62 },
      { species: "poochyena", level: 62 },
      { species: "numel", level: 61 },
    ],
    clearedPrefixes: HOENN_UNTIL_SKY_PILLAR,
    gyms: 7,
    rivals: [...HOENN_RIVALS, "route-119-6", "lilycove-city"],
    visits: HOENN_VISITS_UNTIL_LEAGUE,
    money: 260000,
    potions: 12,
    items: { [AdventureItemId.UltraBall]: 10 },
    sites: HOENN_SITES_UNTIL_SOOTOPOLIS,
    gymBeforeLeader: "sootopolis-city",
  },
  // Juan battu, Rayquaza attend au Pilier Céleste.
  "hoenn-rayquaza": {
    region: AdventureRegionId.Hoenn,
    asPlayed: true,
    position: "sky-pillar",
    lastCenter: "pacifidlog-town",
    team: [
      { species: "starter", level: 65 },
      { species: "ralts", level: 64 },
      { species: "wingull", level: 63 },
      { species: "shroomish", level: 62 },
      { species: "poochyena", level: 62 },
      { species: "numel", level: 61 },
    ],
    clearedPrefixes: HOENN_UNTIL_SKY_PILLAR,
    gyms: 8,
    rivals: [...HOENN_RIVALS, "route-119-6", "lilycove-city"],
    visits: HOENN_VISITS_UNTIL_LEAGUE,
    money: 270000,
    potions: 12,
    items: { [AdventureItemId.UltraBall]: 10 },
    sites: HOENN_SITES_UNTIL_SOOTOPOLIS,
  },
  // Au seuil de la Ligue : la Route Victoire est passée.
  "hoenn-ligue": {
    region: AdventureRegionId.Hoenn,
    asPlayed: true,
    position: "ever-grande-city",
    lastCenter: "ever-grande-city",
    team: [
      { species: "starter", level: 73 },
      { species: "ralts", level: 72 },
      { species: "wingull", level: 71 },
      { species: "shroomish", level: 70 },
      { species: "poochyena", level: 70 },
      { species: "numel", level: 69 },
    ],
    clearedPrefixes: [...HOENN_UNTIL_SKY_PILLAR, "victory-road-"],
    gyms: 8,
    rivals: [...HOENN_RIVALS, "route-119-6", "lilycove-city"],
    visits: HOENN_VISITS_UNTIL_LEAGUE,
    money: 330000,
    potions: 12,
    items: { [AdventureItemId.UltraBall]: 10 },
    sites: [...HOENN_SITES_UNTIL_SOOTOPOLIS, "wally-victory-road"],
  },
  // La Ligue gagnée : restent Rayquaza, Groudon, Kyogre et Pierre Rochard, ou une autre région.
  "hoenn-fini": {
    region: AdventureRegionId.Hoenn,
    asPlayed: true,
    position: "ever-grande-city",
    lastCenter: "ever-grande-city",
    team: [
      { species: "starter", level: 75 },
      { species: "ralts", level: 74 },
      { species: "wingull", level: 73 },
      { species: "shroomish", level: 72 },
      { species: "poochyena", level: 72 },
      { species: "numel", level: 71 },
    ],
    clearedPrefixes: [...HOENN_UNTIL_SKY_PILLAR, "victory-road-"],
    gyms: 8,
    rivals: [...HOENN_RIVALS, "route-119-6", "lilycove-city"],
    visits: HOENN_VISITS_UNTIL_LEAGUE,
    money: 400000,
    potions: 12,
    items: { [AdventureItemId.UltraBall]: 10 },
    sites: [...HOENN_SITES_UNTIL_SOOTOPOLIS, "wally-victory-road", "hoenn-elite-four"],
  },
  "johto-depart": {
    region: AdventureRegionId.Johto,
    asPlayed: true,
    position: "new-bark-town",
    lastCenter: "new-bark-town",
    team: [{ species: "starter", level: 5 }],
    clearedPrefixes: [],
    gyms: 0,
    rivals: [],
    visits: [],
    money: 3000,
    potions: 2,
  },
  // Les niveaux du robot (plan 322) à chaque Arène de Johto.
  // Devant Albert : la Tour Chétiflor et les deux Oiseleurs de l'Arène sont faits.
  "johto-albert": {
    region: AdventureRegionId.Johto,
    asPlayed: true,
    position: "violet-city",
    lastCenter: "violet-city",
    team: [
      { species: "starter", level: 13 },
      { species: "hoothoot", level: 11 },
      { species: "geodude", level: 10 },
    ],
    clearedPrefixes: ["route-30-", "route-31-"],
    gyms: 0,
    rivals: ["cherrygrove-city"],
    visits: MYSTERY_EGG_VISITS,
    money: 4200,
    potions: 4,
    sites: ["sprout-tower"],
    gymBeforeLeader: "violet-city",
  },
  "johto-blanche": {
    region: AdventureRegionId.Johto,
    asPlayed: true,
    position: "goldenrod-city",
    lastCenter: "goldenrod-city",
    team: [
      { species: "starter", level: 23 },
      { species: "togepi", level: 22 },
      { species: "hoothoot", level: 22 },
      { species: "nidoran-f", level: 21 },
      { species: "rattata", level: 20 },
    ],
    clearedPrefixes: UNTIL_GOLDENROD,
    gyms: 2,
    rivals: ["cherrygrove-city", "azalea-town"],
    visits: MYSTERY_EGG_VISITS,
    money: 8000,
    potions: 6,
    items: { [AdventureItemId.PokeBall]: 5 },
    sites: ["sprout-tower", "slowpoke-well"],
    flags: ["gift-togepi"],
    gymBeforeLeader: "goldenrod-city",
  },
  "johto-mortimer": {
    region: AdventureRegionId.Johto,
    asPlayed: true,
    position: "ecruteak-city",
    lastCenter: "ecruteak-city",
    team: [
      { species: "starter", level: 32 },
      { species: "togepi", level: 32 },
      { species: "hoothoot", level: 30 },
      { species: "nidoran-f", level: 30 },
      { species: "rattata", level: 29 },
    ],
    clearedPrefixes: UNTIL_ECRUTEAK,
    gyms: 3,
    rivals: ["cherrygrove-city", "azalea-town"],
    visits: MYSTERY_EGG_VISITS,
    money: 20000,
    potions: 10,
    items: { [AdventureItemId.PokeBall]: 5 },
    sites: ["sprout-tower", "slowpoke-well", "burned-tower", "dance-theater"],
    flags: ["gift-togepi"],
    gymBeforeLeader: "ecruteak-city",
  },
  "johto-jasmine": {
    region: AdventureRegionId.Johto,
    asPlayed: true,
    position: "olivine-city",
    lastCenter: "olivine-city",
    team: [
      { species: "starter", level: 41 },
      { species: "togepi", level: 42 },
      { species: "hoothoot", level: 40 },
      { species: "nidoran-f", level: 39 },
      { species: "rattata", level: 38 },
      { species: "gastly", level: 38 },
    ],
    clearedPrefixes: UNTIL_CIANWOOD,
    gyms: 5,
    rivals: ["cherrygrove-city", "azalea-town"],
    visits: MYSTERY_EGG_VISITS,
    money: 54000,
    potions: 12,
    items: { [AdventureItemId.PokeBall]: 5 },
    sites: ["sprout-tower", "slowpoke-well", "burned-tower", "dance-theater", "lighthouse"],
    flags: ["gift-togepi"],
    gymBeforeLeader: "olivine-city",
  },
  "johto-fredo": {
    region: AdventureRegionId.Johto,
    asPlayed: true,
    position: "mahogany-town",
    lastCenter: "mahogany-town",
    team: [
      { species: "starter", level: 46 },
      { species: "togepi", level: 49 },
      { species: "hoothoot", level: 46 },
      { species: "nidoran-f", level: 45 },
      { species: "rattata", level: 44 },
      { species: "gastly", level: 44 },
    ],
    clearedPrefixes: UNTIL_MAHOGANY,
    gyms: 6,
    rivals: ["cherrygrove-city", "azalea-town"],
    visits: MYSTERY_EGG_VISITS,
    money: 86000,
    potions: 12,
    items: { [AdventureItemId.PokeBall]: 5 },
    sites: SITES_UNTIL_MAHOGANY,
    flags: ["gift-togepi", legendFlag("gyarados")],
    gymBeforeLeader: "mahogany-town",
  },
  "johto-sandra": {
    region: AdventureRegionId.Johto,
    asPlayed: true,
    position: "blackthorn-city",
    lastCenter: "blackthorn-city",
    team: [
      { species: "starter", level: 54 },
      { species: "togepi", level: 57 },
      { species: "hoothoot", level: 54 },
      { species: "nidoran-f", level: 53 },
      { species: "rattata", level: 52 },
      { species: "gastly", level: 52 },
    ],
    clearedPrefixes: UNTIL_BLACKTHORN,
    gyms: 7,
    rivals: ["cherrygrove-city", "azalea-town"],
    visits: MYSTERY_EGG_VISITS,
    money: 136000,
    potions: 12,
    items: { [AdventureItemId.PokeBall]: 5 },
    sites: SITES_UNTIL_BLACKTHORN,
    flags: ["gift-togepi", legendFlag("gyarados")],
    gymBeforeLeader: "blackthorn-city",
  },
  "johto-ligue": {
    region: AdventureRegionId.Johto,
    asPlayed: true,
    position: "indigo-plateau",
    lastCenter: "indigo-plateau",
    team: [
      { species: "starter", level: 60 },
      { species: "togepi", level: 65 },
      { species: "hoothoot", level: 60 },
      { species: "nidoran-f", level: 59 },
      { species: "rattata", level: 58 },
      { species: "gastly", level: 58 },
    ],
    clearedPrefixes: UNTIL_JOHTO_LEAGUE,
    gyms: 8,
    rivals: ["cherrygrove-city", "azalea-town", "victory-road-2"],
    visits: MYSTERY_EGG_VISITS,
    money: 200000,
    potions: 12,
    items: { [AdventureItemId.PokeBall]: 5 },
    sites: SITES_UNTIL_JOHTO_LEAGUE,
    flags: ["gift-togepi", legendFlag("gyarados"), legendFlag("ho-oh")],
  },
  // La Ligue gagnée : Lugia attend aux Tourb'Îles.
  "johto-lugia": {
    region: AdventureRegionId.Johto,
    asPlayed: true,
    position: "cianwood-city",
    lastCenter: "cianwood-city",
    team: [
      { species: "starter", level: 64 },
      { species: "togepi", level: 68 },
      { species: "hoothoot", level: 63 },
      { species: "nidoran-f", level: 62 },
      { species: "rattata", level: 61 },
      { species: "gastly", level: 61 },
    ],
    clearedPrefixes: UNTIL_JOHTO_LEAGUE,
    gyms: 8,
    rivals: ["cherrygrove-city", "azalea-town", "victory-road-2"],
    visits: MYSTERY_EGG_VISITS,
    money: 230000,
    potions: 12,
    items: { [AdventureItemId.PokeBall]: 5 },
    sites: [...SITES_UNTIL_JOHTO_LEAGUE, "johto-elite-four"],
    flags: ["gift-togepi", legendFlag("gyarados"), legendFlag("ho-oh")],
  },
} satisfies Record<string, Checkpoint>;

/**
 * Les points d'étape, et des sauvegardes posées devant le dernier dresseur d'un lieu, pour tester sa
 * fin sans tout rejouer.
 */
const CHECKPOINTS: Readonly<Record<Exclude<TestSaveName, LongGameName>, Checkpoint>> = {
  ...STORY_CHECKPOINTS,
  // Devant Giovanni, à la Sylphe SARL.
  sylphe: {
    ...STORY_CHECKPOINTS.parmanie,
    position: "saffron-city",
    lastCenter: "saffron-city",
    siteBeforeLast: "silph-co",
  },
  // Devant le dernier dresseur du Manoir Pokémon, avant la Clé Secrète.
  manoir: {
    ...STORY_CHECKPOINTS["cramois-ile"],
    position: "pokemon-mansion",
    siteBeforeLast: "pokemon-mansion",
  },
  // Le Conseil des 4 battu, devant le Maître.
  champion: { ...STORY_CHECKPOINTS.ligue, siteBeforeLast: "elite-four" },
  // Au Plateau Indigo, la Ligue gagnée, avec une équipe choisie pour le Conseil des 4 réuni.
  "conseil-reuni": {
    ...STORY_CHECKPOINTS["apres-ligue"],
    position: "indigo-plateau",
    lastCenter: "indigo-plateau",
    team: [
      { species: "starter", level: 65 },
      { species: "magikarp", level: 65 },
      { species: "snorlax", level: 65 },
      { species: "alakazam", level: 65 },
      { species: "raichu", level: 65 },
      { species: "lapras", level: 65 },
    ],
    items: { [AdventureItemId.HyperPotion]: 10 },
  },
  "hoenn-marc": { ...STORY_CHECKPOINTS["hoenn-ligue"], siteBeforeLast: "hoenn-elite-four" },
  // Devant Groudon : le Centre Météo a dit où il se cache, et Kyogre aussi.
  "hoenn-groudon": {
    ...STORY_CHECKPOINTS["hoenn-fini"],
    position: "route-115-2",
    lastCenter: "rustboro-city",
    visits: [...HOENN_VISITS_UNTIL_LEAGUE, "weather-report"],
  },
  // Le starter en main, Bianca et Tcheren battus, avant le labo.
  "unova-depart": {
    region: AdventureRegionId.Unova,
    asPlayed: true,
    position: "nuvema-town",
    lastCenter: "nuvema-town",
    team: [{ species: "starter", level: 6 }],
    clearedPrefixes: [],
    gyms: 0,
    rivals: ["nuvema-town", "nuvema-town"],
    visits: [],
    money: 3000,
    potions: 2,
  },
  // Devant le champion d'Ogoesse que désigne le starter.
  "unova-ogoesse": {
    region: AdventureRegionId.Unova,
    asPlayed: true,
    position: "striaton-city",
    lastCenter: "striaton-city",
    team: [
      { species: "starter", level: 13 },
      { species: "lillipup", level: 11 },
      { species: "purrloin", level: 11 },
      { species: "munna", level: 11 },
    ],
    clearedPrefixes: ["unova-route-2-", "dreamyard"],
    gyms: 0,
    rivals: UNOVA_RIVALS_UNTIL_STRIATON,
    visits: UNOVA_VISITS_UNTIL_STRIATON,
    money: 4000,
    potions: 4,
    gymBeforeLeader: "striaton-city",
  },
  // Aux Vestiges du Rêve, devant les deux sbires de la Team Plasma.
  "unova-vestiges": {
    region: AdventureRegionId.Unova,
    asPlayed: true,
    position: "dreamyard",
    lastCenter: "striaton-city",
    team: [
      { species: "starter", level: 15 },
      { species: "lillipup", level: 13 },
      { species: "purrloin", level: 13 },
      { species: "munna", level: 13 },
    ],
    clearedPrefixes: ["unova-route-2-", "dreamyard"],
    gyms: 1,
    rivals: UNOVA_RIVALS_UNTIL_STRIATON,
    visits: [...UNOVA_VISITS_UNTIL_STRIATON, "unova-fennel"],
    money: 5000,
    potions: 4,
  },
  // Devant Aloé : N est battu, ses élèves aussi.
  "unova-aloe": {
    region: AdventureRegionId.Unova,
    asPlayed: true,
    position: "nacrene-city",
    lastCenter: "nacrene-city",
    team: [
      { species: "starter", level: 19 },
      { species: "lillipup", level: 18 },
      { species: "roggenrola", level: 17 },
      { species: "timburr", level: 18 },
    ],
    clearedPrefixes: ["unova-route-2-", "dreamyard", "unova-route-3-"],
    gyms: 1,
    rivals: UNOVA_RIVALS_UNTIL_CASTELIA,
    visits: UNOVA_VISITS_UNTIL_CASTELIA,
    sites: ["dreamyard-plasma", "wellspring-plasma"],
    money: 7000,
    potions: 5,
    gymBeforeLeader: "nacrene-city",
  },
  // Devant Artie : le Munna de Bianca est rendu, ses élèves sont battus.
  "unova-artie": {
    region: AdventureRegionId.Unova,
    asPlayed: true,
    position: "castelia-city",
    lastCenter: "castelia-city",
    team: [
      { species: "starter", level: 23 },
      { species: "herdier", level: 22 },
      { species: "roggenrola", level: 21 },
      { species: "timburr", level: 22 },
      { species: "darumaka", level: 21 },
    ],
    clearedPrefixes: UNOVA_UNTIL_CASTELIA,
    gyms: 2,
    rivals: UNOVA_RIVALS_UNTIL_CASTELIA,
    visits: UNOVA_VISITS_UNTIL_CASTELIA,
    sites: UNOVA_SITES_UNTIL_CASTELIA,
    money: 12000,
    potions: 6,
    gymBeforeLeader: "castelia-city",
  },
  // À Méanville, les sbires de la Pension devant soi : N suit, puis Inezia.
  "unova-meanville": {
    region: AdventureRegionId.Unova,
    asPlayed: true,
    position: "nimbasa-city",
    lastCenter: "nimbasa-city",
    team: [
      { species: "starter", level: 27 },
      { species: "herdier", level: 25 },
      { species: "boldore", level: 26 },
      { species: "gurdurr", level: 26 },
      { species: "sandile", level: 25 },
    ],
    clearedPrefixes: [...UNOVA_UNTIL_CASTELIA, "unova-route-4-", "nimbasa-city"],
    gyms: 3,
    rivals: [...UNOVA_RIVALS_UNTIL_CASTELIA, "unova-route-4-1", "unova-route-4-3"],
    visits: UNOVA_VISITS_UNTIL_CASTELIA,
    sites: UNOVA_SITES_UNTIL_CASTELIA,
    money: 18000,
    potions: 8,
  },
  // Devant Bardane : le Hangar Frigorifique est vidé.
  "unova-bardane": {
    region: AdventureRegionId.Unova,
    asPlayed: true,
    position: "driftveil-city",
    lastCenter: "driftveil-city",
    team: [
      { species: "starter", level: 32 },
      { species: "herdier", level: 30 },
      { species: "boldore", level: 31 },
      { species: "gurdurr", level: 31 },
      { species: "krokorok", level: 30 },
      { species: "swadloon", level: 30 },
    ],
    clearedPrefixes: UNOVA_UNTIL_DRIFTVEIL,
    gyms: 4,
    rivals: UNOVA_RIVALS_UNTIL_DRIFTVEIL,
    visits: UNOVA_VISITS_UNTIL_DRIFTVEIL,
    sites: UNOVA_SITES_UNTIL_DRIFTVEIL,
    money: 25000,
    potions: 8,
    gymBeforeLeader: "driftveil-city",
  },
  // Devant Carolina : la cloche de la Tour des Cieux a sonné.
  "unova-carolina": {
    region: AdventureRegionId.Unova,
    asPlayed: true,
    position: "mistralton-city",
    lastCenter: "mistralton-city",
    team: [
      { species: "starter", level: 36 },
      { species: "stoutland", level: 35 },
      { species: "boldore", level: 34 },
      { species: "gurdurr", level: 34 },
      { species: "krokorok", level: 34 },
      { species: "galvantula", level: 36 },
    ],
    clearedPrefixes: [
      ...UNOVA_UNTIL_DRIFTVEIL,
      "unova-route-6-",
      "chargestone-cave-",
      "unova-route-7-",
      "celestial-tower",
      "mistralton-city",
    ],
    gyms: 5,
    rivals: [...UNOVA_RIVALS_UNTIL_DRIFTVEIL, "unova-route-6-1", "chargestone-cave-north"],
    visits: [...UNOVA_VISITS_UNTIL_DRIFTVEIL, "unova-celestial-bell"],
    sites: UNOVA_SITES_UNTIL_DRIFTVEIL,
    money: 32000,
    potions: 10,
    gymBeforeLeader: "mistralton-city",
  },
  // Au pied de la Tour Dragospire, que la Team Plasma vient de percer.
  "unova-dragospire": {
    region: AdventureRegionId.Unova,
    asPlayed: true,
    position: "dragonspiral-tower",
    lastCenter: "icirrus-city",
    team: [
      { species: "starter", level: 42 },
      { species: "stoutland", level: 41 },
      { species: "boldore", level: 40 },
      { species: "gurdurr", level: 40 },
      { species: "krookodile", level: 41 },
      { species: "galvantula", level: 41 },
    ],
    clearedPrefixes: [...UNOVA_UNTIL_ICIRRUS, "dragonspiral-tower"],
    gyms: 7,
    rivals: UNOVA_RIVALS_UNTIL_ICIRRUS,
    visits: UNOVA_VISITS_UNTIL_ICIRRUS,
    sites: UNOVA_SITES_UNTIL_DRIFTVEIL,
    money: 40000,
    potions: 12,
  },
  // Devant Watson, le Galet Blanc en poche.
  "unova-watson": {
    region: AdventureRegionId.Unova,
    asPlayed: true,
    position: "opelucid-city",
    lastCenter: "opelucid-city",
    team: [
      { species: "starter", level: 47 },
      { species: "stoutland", level: 46 },
      { species: "boldore", level: 45 },
      { species: "gurdurr", level: 45 },
      { species: "krookodile", level: 46 },
      { species: "galvantula", level: 46 },
    ],
    clearedPrefixes: UNOVA_UNTIL_OPELUCID,
    gyms: 7,
    rivals: UNOVA_RIVALS_UNTIL_OPELUCID,
    visits: UNOVA_VISITS_UNTIL_OPELUCID,
    sites: UNOVA_SITES_UNTIL_OPELUCID,
    money: 48000,
    potions: 14,
    gymBeforeLeader: "opelucid-city",
  },
  // À la Ligue d'Unys, devant Ghetis : le Conseil des 4 et N sont battus.
  "unova-ghetis": {
    region: AdventureRegionId.Unova,
    asPlayed: true,
    position: "pokemon-league",
    lastCenter: "pokemon-league",
    team: [
      { species: "starter", level: 58 },
      { species: "stoutland", level: 57 },
      { species: "excadrill", level: 56 },
      { species: "scolipede", level: 56 },
      { species: "krookodile", level: 57 },
      { species: "galvantula", level: 57 },
    ],
    clearedPrefixes: [...UNOVA_UNTIL_OPELUCID, "unova-route-10-", "victory-road-"],
    gyms: 8,
    rivals: [...UNOVA_RIVALS_UNTIL_OPELUCID, "unova-route-10-1"],
    visits: UNOVA_VISITS_UNTIL_OPELUCID,
    sites: UNOVA_SITES_UNTIL_OPELUCID,
    siteBeforeLast: "unova-elite-four",
    money: 90000,
    potions: 15,
  },
  // Maître d'Unys, devant Goyah ; l'est de la région est ouvert.
  "unova-goyah": {
    region: AdventureRegionId.Unova,
    asPlayed: true,
    position: "pokemon-league",
    lastCenter: "pokemon-league",
    team: [
      { species: "starter", level: 72 },
      { species: "stoutland", level: 71 },
      { species: "excadrill", level: 70 },
      { species: "scolipede", level: 70 },
      { species: "krookodile", level: 71 },
      { species: "galvantula", level: 71 },
    ],
    clearedPrefixes: [...UNOVA_UNTIL_OPELUCID, "unova-route-10-", "victory-road-"],
    gyms: 8,
    rivals: [...UNOVA_RIVALS_UNTIL_OPELUCID, "unova-route-10-1"],
    visits: UNOVA_VISITS_UNTIL_OPELUCID,
    sites: [...UNOVA_SITES_UNTIL_OPELUCID, "unova-elite-four"],
    money: 90000,
    potions: 15,
  },
  // Bourg Croquis, le premier combat fait.
  "kalos-depart": {
    region: AdventureRegionId.Kalos,
    asPlayed: true,
    position: "vaniville-town",
    lastCenter: "vaniville-town",
    team: [{ species: "starter", level: 6 }],
    clearedPrefixes: [],
    gyms: 0,
    rivals: ["vaniville-town"],
    visits: [],
    money: 3000,
    potions: 2,
  },
  // Devant Violette, ses élèves battus.
  "kalos-violette": {
    region: AdventureRegionId.Kalos,
    asPlayed: true,
    position: "santalune-city",
    lastCenter: "santalune-city",
    team: [
      { species: "starter", level: 13 },
      { species: "fletchling", level: 11 },
      { species: "pikachu", level: 11 },
    ],
    clearedPrefixes: ["kalos-route-2-", "kalos-route-3-", "santalune-forest-"],
    gyms: 0,
    rivals: ["vaniville-town"],
    visits: ["kalos-pokedex"],
    money: 4000,
    potions: 4,
    gymBeforeLeader: "santalune-city",
  },
  // Illumis, devant le labo du Prof. Platane.
  "kalos-platane": {
    region: AdventureRegionId.Kalos,
    asPlayed: true,
    position: "lumiose-city",
    lastCenter: "lumiose-city",
    team: [
      { species: "starter", level: 17 },
      { species: "fletchinder", level: 17 },
      { species: "pikachu", level: 15 },
    ],
    clearedPrefixes: ["kalos-route-2-", "kalos-route-3-", "santalune-forest-", "kalos-route-4-"],
    gyms: 1,
    rivals: ["vaniville-town"],
    visits: ["kalos-pokedex"],
    money: 6000,
    potions: 5,
  },
  // Devant Lino, ses élèves battus.
  "kalos-lino": {
    region: AdventureRegionId.Kalos,
    asPlayed: true,
    position: "cyllage-city",
    lastCenter: "cyllage-city",
    team: [
      { species: "starter", level: 28 },
      { species: "fletchinder", level: 27 },
      { species: "pikachu", level: 26 },
      { species: "ivysaur", level: 26 },
      { species: "floette", level: 26 },
    ],
    clearedPrefixes: KALOS_UNTIL_RELIFAC,
    gyms: 1,
    rivals: KALOS_RIVALS_UNTIL_RELIFAC,
    visits: KALOS_VISITS_UNTIL_RELIFAC,
    sites: KALOS_SITES_UNTIL_RELIFAC,
    money: 18000,
    potions: 6,
    gymBeforeLeader: "cyllage-city",
  },
  // Devant Cornélia ; la Tour Maîtrise vient après.
  "kalos-cornelia": {
    region: AdventureRegionId.Kalos,
    asPlayed: true,
    position: "shalour-city",
    lastCenter: "shalour-city",
    team: [
      { species: "starter", level: 36 },
      { species: "talonflame", level: 35 },
      { species: "raichu", level: 34 },
      { species: "venusaur", level: 35 },
      { species: "floette", level: 34 },
    ],
    clearedPrefixes: KALOS_UNTIL_YANTREIZH,
    gyms: 2,
    rivals: KALOS_RIVALS_UNTIL_YANTREIZH,
    visits: KALOS_VISITS_UNTIL_YANTREIZH,
    sites: KALOS_SITES_UNTIL_YANTREIZH,
    money: 35000,
    potions: 8,
    gymBeforeLeader: "shalour-city",
  },
  // Yantreizh, trois badges : à la Tour Maîtrise, Cornélia et son Méga-Lucario, puis l'anneau et la Lucarite (plan 334).
  "kalos-mega": {
    region: AdventureRegionId.Kalos,
    asPlayed: true,
    position: "shalour-city",
    lastCenter: "shalour-city",
    team: [
      { species: "starter", level: 38 },
      { species: "lucario", level: 38 },
      { species: "raichu", level: 36 },
      { species: "venusaur", level: 37 },
      { species: "floette", level: 36 },
    ],
    clearedPrefixes: KALOS_UNTIL_YANTREIZH,
    gyms: 3,
    rivals: KALOS_RIVALS_UNTIL_YANTREIZH,
    visits: KALOS_VISITS_UNTIL_YANTREIZH,
    sites: KALOS_SITES_UNTIL_YANTREIZH,
    money: 38000,
    potions: 8,
  },
  // Devant Lem, au sommet de la Tour Prismatique.
  "kalos-lem": {
    region: AdventureRegionId.Kalos,
    asPlayed: true,
    position: "lumiose-city",
    lastCenter: "lumiose-city",
    team: [
      { species: "starter", level: 43 },
      { species: "talonflame", level: 42 },
      { species: "raichu", level: 41 },
      { species: "venusaur", level: 42 },
      { species: "floette", level: 41 },
      { species: "lucario", level: 41 },
    ],
    clearedPrefixes: KALOS_UNTIL_ILLUMIS,
    gyms: 4,
    rivals: KALOS_RIVALS_UNTIL_ILLUMIS,
    visits: KALOS_VISITS_UNTIL_ILLUMIS,
    sites: KALOS_SITES_UNTIL_ILLUMIS,
    money: 60000,
    potions: 10,
    gymBeforeLeader: "lumiose-city",
  },
  // Illumis, devant les Labos Lysandre.
  "kalos-labos": {
    region: AdventureRegionId.Kalos,
    asPlayed: true,
    position: "lumiose-city",
    lastCenter: "lumiose-city",
    team: [
      { species: "starter", level: 54 },
      { species: "talonflame", level: 53 },
      { species: "raichu", level: 52 },
      { species: "venusaur", level: 53 },
      { species: "floette", level: 52 },
      { species: "lucario", level: 52 },
    ],
    clearedPrefixes: KALOS_UNTIL_LABOS,
    gyms: 7,
    rivals: KALOS_RIVALS_UNTIL_LABOS,
    visits: KALOS_VISITS_UNTIL_LABOS,
    sites: KALOS_SITES_UNTIL_LABOS,
    money: 80000,
    potions: 12,
  },
  // Cromlac'h, devant le Repaire Team Flare.
  "kalos-repaire": {
    region: AdventureRegionId.Kalos,
    asPlayed: true,
    position: "geosenge-town",
    lastCenter: "geosenge-town",
    team: [
      { species: "starter", level: 58 },
      { species: "talonflame", level: 57 },
      { species: "raichu", level: 56 },
      { species: "venusaur", level: 57 },
      { species: "floette", level: 56 },
      { species: "lucario", level: 56 },
    ],
    clearedPrefixes: KALOS_UNTIL_LABOS,
    gyms: 7,
    rivals: KALOS_RIVALS_UNTIL_LABOS,
    visits: KALOS_VISITS_UNTIL_LABOS,
    sites: [...KALOS_SITES_UNTIL_LABOS, "lysandre-labs"],
    money: 90000,
    potions: 12,
  },
  // Huit badges, devant le Conseil des 4.
  "kalos-ligue": {
    region: AdventureRegionId.Kalos,
    asPlayed: true,
    position: "pokemon-league",
    lastCenter: "pokemon-league",
    team: [
      { species: "starter", level: 70 },
      { species: "talonflame", level: 69 },
      { species: "raichu", level: 68 },
      { species: "venusaur", level: 69 },
      { species: "floette", level: 68 },
      { species: "lucario", level: 68 },
    ],
    clearedPrefixes: KALOS_UNTIL_LIGUE,
    gyms: 8,
    rivals: KALOS_RIVALS_UNTIL_LIGUE,
    visits: KALOS_VISITS_UNTIL_LIGUE,
    sites: KALOS_SITES_UNTIL_LIGUE,
    money: 90000,
    potions: 15,
  },
  // Maître de Kalos : la parade, A.Z., les légendaires.
  "kalos-maitre": {
    region: AdventureRegionId.Kalos,
    asPlayed: true,
    position: "lumiose-city",
    lastCenter: "lumiose-city",
    team: [
      { species: "starter", level: 74 },
      { species: "talonflame", level: 73 },
      { species: "raichu", level: 72 },
      { species: "venusaur", level: 73 },
      { species: "floette", level: 72 },
      { species: "lucario", level: 72 },
    ],
    clearedPrefixes: KALOS_UNTIL_LIGUE,
    gyms: 8,
    rivals: KALOS_RIVALS_UNTIL_LIGUE,
    visits: KALOS_VISITS_UNTIL_LIGUE,
    sites: [...KALOS_SITES_UNTIL_LIGUE, "kalos-elite-four"],
    money: 150000,
    potions: 15,
  },
  // Lili'i, le premier combat fait, avant la fête.
  "alola-depart": {
    region: AdventureRegionId.Alola,
    asPlayed: true,
    position: "iki-town",
    lastCenter: "iki-town",
    team: [{ species: "starter", level: 6 }],
    clearedPrefixes: [],
    gyms: 0,
    rivals: ["iki-town"],
    visits: [],

    money: 3000,
    potions: 2,
  },
  // Devant la Grotte Verdoyante : la première épreuve.
  "alola-altheo": {
    region: AdventureRegionId.Alola,
    asPlayed: true,
    position: "verdant-cavern",
    lastCenter: "hauoli-city",
    team: [
      { species: "starter", level: 13 },
      { species: "pikipek", level: 11 },
      { species: "machop", level: 12 },
    ],
    clearedPrefixes: ["alola-route-1-", "alola-route-2-"],
    gyms: 0,
    rivals: ["iki-town", "iki-town", "hauoli-city"],
    visits: ["alola-pokedex", "alola-lab"],

    money: 2500,
    potions: 4,
  },
  // Lili'i, devant la grande épreuve de Pectorius.
  "alola-pectorius": {
    region: AdventureRegionId.Alola,
    asPlayed: true,
    position: "iki-town",
    lastCenter: "iki-town",
    team: [
      { species: "starter", level: 17 },
      { species: "pikipek", level: 15 },
      { species: "machop", level: 16 },
    ],
    clearedPrefixes: ALOLA_UNTIL_PECTORIUS,
    gyms: 0,
    rivals: ALOLA_RIVALS_UNTIL_PECTORIUS,
    visits: ALOLA_VISITS_UNTIL_PECTORIUS,
    sites: ["trial-ilima"],
    money: 5000,
    potions: 5,
  },
  // Au pied du volcan, devant l'épreuve de Kiawe ; Lokhlass porte déjà sur l'eau.
  "alola-kiawe": {
    region: AdventureRegionId.Alola,
    asPlayed: true,
    position: "wela-volcano-park",
    lastCenter: "royal-avenue",
    team: [
      { species: "starter", level: 25 },
      { species: "pikipek", level: 23 },
      { species: "machop", level: 24 },
      { species: "magnemite", level: 23 },
      { species: "mudbray", level: 24 },
    ],
    clearedPrefixes: [
      ...ALOLA_UNTIL_PECTORIUS,
      "alola-route-4-",
      "alola-route-5-",
      "alola-route-6-",
      "alola-route-7-",
    ],
    gyms: 1,
    rivals: [...ALOLA_RIVALS_UNTIL_PECTORIUS, "heahea-city", "paniola-town", "alola-route-5-1"],
    visits: ALOLA_VISITS_UNTIL_PECTORIUS,
    sites: ["trial-ilima", "trial-lana"],
    money: 18000,
    potions: 6,
  },
  // Ruines de l'Éveil, devant Alyxia : la grande épreuve du milieu.
  "alola-alyxia": {
    region: AdventureRegionId.Alola,
    asPlayed: true,
    position: "ruins-of-life",
    lastCenter: "konikoni-city",
    team: [
      { species: "starter", level: 33 },
      { species: "pikipek", level: 31 },
      { species: "machop", level: 32 },
      { species: "magnemite", level: 31 },
      { species: "mudbray", level: 32 },
      { species: "salandit", level: 31 },
    ],
    clearedPrefixes: ALOLA_UNTIL_ALYXIA,
    gyms: 1,
    rivals: ALOLA_RIVALS_UNTIL_ALYXIA,
    visits: ALOLA_VISITS_UNTIL_ALYXIA,
    sites: ALOLA_SITES_UNTIL_ALYXIA,
    money: 40000,
    potions: 8,
  },
  // Kokohio, devant le Manoir Chelou.
  "alola-guzma": {
    region: AdventureRegionId.Alola,
    asPlayed: true,
    position: "po-town",
    lastCenter: "aether-house",
    team: [
      { species: "starter", level: 45 },
      { species: "toucannon", level: 43 },
      { species: "machamp", level: 44 },
      { species: "magneton", level: 43 },
      { species: "mudsdale", level: 44 },
      { species: "salazzle", level: 43 },
      { species: "metagross", level: 44 },
    ],
    clearedPrefixes: ALOLA_UNTIL_DANH,
    gyms: 2,
    rivals: ALOLA_RIVALS_UNTIL_KOKOHIO,
    visits: ALOLA_VISITS_UNTIL_KOKOHIO,
    sites: ALOLA_SITES_UNTIL_KOKOHIO,
    money: 50000,
    potions: 10,
  },
  // Malié, devant la grande épreuve de Danh ; Lilie est partie avec la Team Skull.
  "alola-danh": {
    region: AdventureRegionId.Alola,
    asPlayed: true,
    position: "malie-city",
    lastCenter: "malie-city",
    team: [
      { species: "starter", level: 49 },
      { species: "toucannon", level: 47 },
      { species: "machamp", level: 48 },
      { species: "magneton", level: 47 },
      { species: "mudsdale", level: 48 },
      { species: "salazzle", level: 47 },
      { species: "metagross", level: 48 },
    ],
    clearedPrefixes: ALOLA_UNTIL_DANH,
    gyms: 2,
    rivals: ALOLA_RIVALS_UNTIL_DANH,
    visits: ALOLA_VISITS_UNTIL_DANH,
    sites: ALOLA_SITES_UNTIL_DANH,
    money: 70000,
    potions: 10,
  },
  // Paradis Æther, devant l'assaut pour secourir Lilie.
  "alola-paradis": {
    region: AdventureRegionId.Alola,
    asPlayed: true,
    position: "aether-paradise",
    lastCenter: "aether-paradise",
    team: [
      { species: "starter", level: 51 },
      { species: "toucannon", level: 49 },
      { species: "machamp", level: 50 },
      { species: "magneton", level: 49 },
      { species: "mudsdale", level: 50 },
      { species: "salazzle", level: 49 },
      { species: "metagross", level: 50 },
    ],
    clearedPrefixes: ALOLA_UNTIL_DANH,
    gyms: 3,
    rivals: ALOLA_RIVALS_UNTIL_DANH,
    visits: ALOLA_VISITS_UNTIL_DANH,
    sites: ALOLA_SITES_UNTIL_DANH,
    money: 80000,
    potions: 12,
  },
  // Autel du Soleil, Solgaleo vient d'ouvrir la brèche.
  "alola-autel": {
    region: AdventureRegionId.Alola,
    asPlayed: true,
    position: "altar-of-the-sunne",
    lastCenter: "seafolk-village",
    team: [
      { species: "starter", level: 60 },
      { species: "toucannon", level: 58 },
      { species: "machamp", level: 59 },
      { species: "magneton", level: 58 },
      { species: "mudsdale", level: 59 },
      { species: "salazzle", level: 58 },
      { species: "metagross", level: 59 },
    ],
    clearedPrefixes: ALOLA_UNTIL_AUTEL,
    gyms: 4,
    rivals: ALOLA_RIVALS_UNTIL_DANH,
    visits: ALOLA_VISITS_UNTIL_AUTEL,
    sites: ALOLA_SITES_UNTIL_AUTEL,
    money: 90000,
    potions: 12,
  },
  // Quatre tampons, devant le Conseil des 4.
  "alola-ligue": {
    region: AdventureRegionId.Alola,
    asPlayed: true,
    position: "pokemon-league",
    lastCenter: "pokemon-league",
    team: [
      { species: "starter", level: 64 },
      { species: "toucannon", level: 62 },
      { species: "machamp", level: 63 },
      { species: "magneton", level: 62 },
      { species: "mudsdale", level: 63 },
      { species: "salazzle", level: 62 },
      { species: "metagross", level: 63 },
    ],
    clearedPrefixes: ALOLA_UNTIL_AUTEL,
    gyms: 4,
    rivals: ALOLA_RIVALS_UNTIL_LIGUE,
    visits: ALOLA_VISITS_UNTIL_AUTEL,
    sites: ALOLA_SITES_UNTIL_LIGUE,
    money: 90000,
    potions: 15,
  },
  // Maître d'Alola, au port d'Ekaeka : l'adieu à Lilie, Guzma, puis Anabel et les Ultra-Chimères.
  "alola-maitre": {
    region: AdventureRegionId.Alola,
    asPlayed: true,
    position: "hauoli-city",
    lastCenter: "hauoli-city",
    team: [
      { species: "starter", level: 70 },
      { species: "toucannon", level: 68 },
      { species: "machamp", level: 69 },
      { species: "magneton", level: 68 },
      { species: "mudsdale", level: 69 },
      { species: "salazzle", level: 68 },
      { species: "metagross", level: 69 },
    ],
    clearedPrefixes: ALOLA_UNTIL_AUTEL,
    gyms: 4,
    rivals: ALOLA_RIVALS_UNTIL_LIGUE,
    visits: ALOLA_VISITS_UNTIL_AUTEL,
    sites: [...ALOLA_SITES_UNTIL_LIGUE, "alola-elite-four"],
    money: 150000,
    potions: 15,
  },
  // La même, avec l'anneau et des gemmes rapportés de Kalos (plan 334).
  "alola-mega": {
    region: AdventureRegionId.Alola,
    asPlayed: true,
    position: "hauoli-city",
    lastCenter: "hauoli-city",
    team: [
      { species: "lucario", level: 72 },
      { species: "charizard", level: 72 },
      { species: "starter", level: 72 },
    ],
    clearedPrefixes: ALOLA_UNTIL_AUTEL,
    gyms: 4,
    rivals: ALOLA_RIVALS_UNTIL_LIGUE,
    visits: ALOLA_VISITS_UNTIL_AUTEL,
    sites: [...ALOLA_SITES_UNTIL_LIGUE, "alola-elite-four"],
    money: 150000,
    potions: 15,
    keyItems: [MEGA_RING, "lucarionite", "charizardite-x", "charizardite-y"],
  },
  // Cuchalaga, le starter choisi : la Caverne de la Crique et Koraidon.
  "paldea-depart": {
    region: AdventureRegionId.Paldea,
    asPlayed: true,
    position: "inlet-grotto",
    lastCenter: "cabo-poco",
    team: [{ species: "starter", level: 6 }],
    clearedPrefixes: [],
    gyms: 0,
    rivals: ["cabo-poco"],
    visits: [],
    sites: [],
    money: 3000,
    potions: 2,
  },
  // Mesaledo, la Chasse aux Trésors lancée : les routes s'ouvrent.
  "paldea-chasse": {
    region: AdventureRegionId.Paldea,
    asPlayed: true,
    position: "mesagoza",
    lastCenter: "mesagoza",
    team: [
      { species: "starter", level: 14 },
      { species: "lechonk", level: 13 },
      { species: "pawmi", level: 13 },
    ],
    clearedPrefixes: ["poco-path", "south-one"],
    gyms: 0,
    rivals: ["cabo-poco", "poco-path-2", "south-one-3"],
    visits: ["paldea-koraidon", "paldea-academy"],
    sites: ["academy-gate"],
    money: 5000,
    potions: 5,
  },
  // Zone Sud n° 3, devant Crabagarre : le premier dominant.
  "paldea-dominant": {
    region: AdventureRegionId.Paldea,
    asPlayed: true,
    position: "south-three-5",
    lastCenter: "mesagoza",
    team: [
      { species: "starter", level: 18 },
      { species: "oinkologne", level: 18 },
      { species: "pawmo", level: 18 },
      { species: "nacli", level: 17 },
    ],
    clearedPrefixes: ["poco-path", "south-one"],
    gyms: 1,
    rivals: PALDEA_RIVALS_UNTIL_CHASSE,
    visits: PALDEA_VISITS_UNTIL_CHASSE,
    sites: ["academy-gate"],
    money: 8000,
    potions: 8,
  },
  // Levalendura, devant Mashynn : une Arène du milieu.
  "paldea-mashynn": {
    region: AdventureRegionId.Paldea,
    asPlayed: true,
    position: "levincia",
    lastCenter: "levincia",
    team: [
      { species: "starter", level: 26 },
      { species: "oinkologne", level: 25 },
      { species: "pawmo", level: 25 },
      { species: "naclstack", level: 25 },
      { species: "dachsbun", level: 26 },
    ],
    clearedPrefixes: [
      "poco-path",
      "south-one",
      "south-two",
      "south-three",
      "east-one",
      "east-two",
      "levincia",
    ],
    gyms: 2,
    rivals: ["cabo-poco", "poco-path-2", "south-one-3"],
    visits: [...PALDEA_VISITS_UNTIL_CHASSE, "paldea-herb-sweet", "paldea-herb-bitter"],
    sites: ["academy-gate", "titan-cliff", "titan-sky", "star-segin"],
    money: 18000,
    potions: 8,
  },
  // Zone Ouest n° 1, devant le repaire de Brome : la première base.
  "paldea-star": {
    region: AdventureRegionId.Paldea,
    asPlayed: true,
    position: "west-one-4",
    lastCenter: "mesagoza",
    team: [
      { species: "starter", level: 22 },
      { species: "oinkologne", level: 22 },
      { species: "pawmo", level: 22 },
      { species: "nacli", level: 21 },
    ],
    clearedPrefixes: ["poco-path", "south-one"],
    gyms: 2,
    rivals: PALDEA_RIVALS_UNTIL_CHASSE,
    visits: [...PALDEA_VISITS_UNTIL_CHASSE, "paldea-herb-sweet", "paldea-herb-bitter"],
    sites: ["academy-gate", "titan-cliff", "titan-sky"],
    money: 12000,
    potions: 8,
  },
  // La Ligue de Paldea, devant l'oral : les huit badges, les dominants et les bases derrière soi.
  "paldea-ligue": {
    region: AdventureRegionId.Paldea,
    asPlayed: true,
    position: "paldea-league",
    lastCenter: "mesagoza",
    team: [
      { species: "starter", level: 61 },
      { species: "garganacl", level: 60 },
      { species: "pawmot", level: 60 },
      { species: "tinkaton", level: 60 },
      { species: "dachsbun", level: 60 },
      { species: "baxcalibur", level: 60 },
    ],
    clearedPrefixes: [],
    gyms: 8,
    rivals: PALDEA_RIVALS_UNTIL_LIGUE,
    visits: PALDEA_VISITS_UNTIL_LIGUE,
    sites: PALDEA_SITES_UNTIL_LIGUE,
    money: 120000,
    potions: 15,
  },
  // Le Portail Zéro, les trois routes finies : les amis attendent.
  "paldea-zone-zero": {
    region: AdventureRegionId.Paldea,
    asPlayed: true,
    position: "zero-gate",
    lastCenter: "mesagoza",
    team: [
      { species: "starter", level: 66 },
      { species: "garganacl", level: 65 },
      { species: "pawmot", level: 65 },
      { species: "tinkaton", level: 65 },
      { species: "dachsbun", level: 65 },
      { species: "baxcalibur", level: 65 },
    ],
    clearedPrefixes: [],
    gyms: 8,
    rivals: [...PALDEA_RIVALS_UNTIL_LIGUE, "mesagoza"],
    visits: [...PALDEA_VISITS_UNTIL_LIGUE, "paldea-interview"],
    sites: PALDEA_SITES_UNTIL_ZONE_ZERO,
    money: 150000,
    potions: 15,
  },
  // L'histoire finie : Koraidon, le tournoi et les deux trésors du Fléau.
  "paldea-fin": {
    region: AdventureRegionId.Paldea,
    asPlayed: true,
    position: "mesagoza",
    lastCenter: "mesagoza",
    team: [
      { species: "starter", level: 69 },
      { species: "garganacl", level: 68 },
      { species: "pawmot", level: 68 },
      { species: "tinkaton", level: 68 },
      { species: "dachsbun", level: 68 },
      { species: "baxcalibur", level: 68 },
    ],
    clearedPrefixes: [],
    gyms: 8,
    rivals: [...PALDEA_RIVALS_UNTIL_LIGUE, "mesagoza"],
    visits: [
      ...PALDEA_VISITS_UNTIL_LIGUE,
      "paldea-interview",
      "paldea-gathering",
      "paldea-station",
      "paldea-farewell",
    ],
    sites: [...PALDEA_SITES_UNTIL_ZONE_ZERO, "area-zero-station", "zero-lab-door", "zero-lab"],
    money: 180000,
    potions: 15,
  },
  // Paddoxton, le starter choisi : Nabil et la Forêt de Sleepwood.
  "galar-depart": {
    region: AdventureRegionId.Galar,
    asPlayed: true,
    position: "slumbering-weald",
    lastCenter: "postwick",
    team: [{ species: "starter", level: 6 }],
    clearedPrefixes: [],
    gyms: 0,
    rivals: ["postwick"],
    visits: [],
    sites: [],
    money: 3000,
    potions: 2,
  },
  // Greenbury, devant Percy : la première Arène.
  "galar-percy": {
    region: AdventureRegionId.Galar,
    asPlayed: true,
    position: "turffield",
    lastCenter: "turffield",
    team: [
      { species: "starter", level: 18 },
      { species: "corvisquire", level: 18 },
      { species: "yamper", level: 17 },
      { species: "chewtle", level: 17 },
    ],
    clearedPrefixes: [...GALAR_UNTIL_PERCY, "turffield"],
    gyms: 0,
    rivals: GALAR_RIVALS_UNTIL_PERCY,
    visits: GALAR_VISITS_UNTIL_PERCY,
    sites: ["budew-inn"],
    money: 8000,
    potions: 5,
  },
  // Motorby, devant Kabu : Rosemary attend d'abord.
  "galar-kabu": {
    region: AdventureRegionId.Galar,
    asPlayed: true,
    position: "motostoke-outskirts",
    lastCenter: "motostoke",
    team: [
      { species: "starter", level: 28 },
      { species: "corvisquire", level: 27 },
      { species: "boltund", level: 27 },
      { species: "drednaw", level: 27 },
      { species: "perrserker", level: 28 },
    ],
    clearedPrefixes: GALAR_UNTIL_KABU,
    gyms: 2,
    rivals: GALAR_RIVALS_UNTIL_KABU,
    visits: GALAR_VISITS_UNTIL_KABU,
    sites: ["budew-inn"],
    money: 22000,
    potions: 8,
  },
  // Corrifey, devant Sally : l'Arène du milieu.
  "galar-sally": {
    region: AdventureRegionId.Galar,
    asPlayed: true,
    position: "ballonlea",
    lastCenter: "ballonlea",
    team: [
      { species: "starter", level: 38 },
      { species: "corviknight", level: 38 },
      { species: "boltund", level: 37 },
      { species: "perrserker", level: 38 },
      { species: "drednaw", level: 37 },
      { species: "hattrem", level: 37 },
    ],
    clearedPrefixes: [...GALAR_UNTIL_SALLY, "ballonlea"],
    gyms: 4,
    rivals: GALAR_RIVALS_UNTIL_SALLY,
    visits: GALAR_VISITS_UNTIL_SALLY,
    sites: ["budew-inn"],
    money: 45000,
    potions: 10,
  },
  // Winscor, avant les demi-finales : le début de la Ligue.
  "galar-ligue": {
    region: AdventureRegionId.Galar,
    asPlayed: true,
    position: "wyndon",
    lastCenter: "wyndon",
    team: [
      { species: "starter", level: 52 },
      { species: "corviknight", level: 51 },
      { species: "boltund", level: 51 },
      { species: "perrserker", level: 51 },
      { species: "drednaw", level: 51 },
      { species: "hatterene", level: 51 },
    ],
    clearedPrefixes: GALAR_UNTIL_LIGUE,
    gyms: 8,
    rivals: GALAR_RIVALS_UNTIL_LIGUE,
    visits: GALAR_VISITS_UNTIL_LIGUE,
    sites: ["budew-inn", "spikemuth-yell"],
    money: 90000,
    potions: 15,
  },
  // Winscor, avant Tarak : Éthernatos est rencontré.
  "galar-tarak": {
    region: AdventureRegionId.Galar,
    asPlayed: true,
    position: "wyndon",
    lastCenter: "wyndon",
    team: [
      { species: "starter", level: 66 },
      { species: "corviknight", level: 65 },
      { species: "boltund", level: 65 },
      { species: "perrserker", level: 65 },
      { species: "drednaw", level: 65 },
      { species: "hatterene", level: 65 },
    ],
    clearedPrefixes: GALAR_UNTIL_LIGUE,
    gyms: 8,
    rivals: GALAR_RIVALS_UNTIL_LIGUE,
    visits: [...GALAR_VISITS_UNTIL_LIGUE, "galar-heroes"],
    sites: GALAR_SITES_UNTIL_TARAK,
    flags: [legendFlag("eternatus")],
    money: 120000,
    potions: 20,
  },
  // Forêt de Sleepwood, Maître de Galar : Nabil, les deux frères, puis Zacian.
  "galar-maitre": {
    region: AdventureRegionId.Galar,
    asPlayed: true,
    position: "postwick",
    lastCenter: "postwick",
    team: [
      { species: "starter", level: 70 },
      { species: "corviknight", level: 69 },
      { species: "boltund", level: 69 },
      { species: "perrserker", level: 69 },
      { species: "drednaw", level: 69 },
      { species: "hatterene", level: 69 },
    ],
    clearedPrefixes: GALAR_UNTIL_LIGUE,
    gyms: 8,
    rivals: GALAR_RIVALS_UNTIL_LIGUE,
    visits: [...GALAR_VISITS_UNTIL_LIGUE, "galar-heroes"],
    sites: [...GALAR_SITES_UNTIL_TARAK, "galar-champion"],
    flags: [legendFlag("eternatus")],
    money: 150000,
    potions: 20,
  },
  // Le starter en main, René battu, avant le Lac Vérité.
  "sinnoh-depart": {
    region: AdventureRegionId.Sinnoh,
    asPlayed: true,
    position: "twinleaf-town",
    lastCenter: "twinleaf-town",
    team: [{ species: "starter", level: 6 }],
    clearedPrefixes: [],
    gyms: 0,
    rivals: ["twinleaf-town"],
    visits: [],
    money: 3000,
    potions: 2,
  },
  // Devant Pierrick, remonté de la mine.
  "sinnoh-pierrick": {
    region: AdventureRegionId.Sinnoh,
    asPlayed: true,
    position: "oreburgh-city",
    lastCenter: "oreburgh-city",
    team: [
      { species: "starter", level: 13 },
      { species: "starly", level: 11 },
      { species: "shinx", level: 11 },
      { species: "budew", level: 11 },
    ],
    clearedPrefixes: SINNOH_UNTIL_OREBURGH,
    gyms: 0,
    rivals: SINNOH_RIVALS,
    visits: ["sinnoh-lake-verity", "sinnoh-pokedex", "roark-mine"],
    money: 4000,
    potions: 4,
    gymBeforeLeader: "oreburgh-city",
  },
  // Devant Mars : les sbires du Parc Éolien sont battus.
  "sinnoh-mars": {
    region: AdventureRegionId.Sinnoh,
    asPlayed: true,
    position: "valley-windworks",
    lastCenter: "floaroma-town",
    team: [
      { species: "starter", level: 18 },
      { species: "staravia", level: 17 },
      { species: "luxio", level: 17 },
      { species: "roselia", level: 16 },
    ],
    clearedPrefixes: SINNOH_UNTIL_WINDWORKS,
    gyms: 1,
    rivals: SINNOH_RIVALS,
    visits: ["sinnoh-lake-verity", "sinnoh-pokedex", "roark-mine"],
    money: 6000,
    potions: 5,
    sites: ["jubilife-galactic", "floaroma-meadow"],
    siteBeforeLast: "valley-windworks",
  },
  // Devant Flo.
  "sinnoh-flo": {
    region: AdventureRegionId.Sinnoh,
    asPlayed: true,
    position: "eterna-city",
    lastCenter: "eterna-city",
    team: [
      { species: "starter", level: 23 },
      { species: "staravia", level: 21 },
      { species: "luxio", level: 21 },
      { species: "roselia", level: 20 },
      { species: "ponyta", level: 20 },
    ],
    clearedPrefixes: SINNOH_UNTIL_ETERNA,
    gyms: 1,
    rivals: SINNOH_RIVALS,
    visits: SINNOH_VISITS_UNTIL_ETERNA,
    money: 9000,
    potions: 6,
    sites: SINNOH_SITES_UNTIL_ETERNA,
    gymBeforeLeader: "eterna-city",
  },
  // Devant Jupiter, en haut du Centre Galaxie de Vestigion.
  "sinnoh-jupiter": {
    region: AdventureRegionId.Sinnoh,
    asPlayed: true,
    position: "eterna-city",
    lastCenter: "eterna-city",
    team: [
      { species: "starter", level: 26 },
      { species: "staravia", level: 24 },
      { species: "luxio", level: 24 },
      { species: "roselia", level: 23 },
      { species: "ponyta", level: 23 },
    ],
    clearedPrefixes: SINNOH_UNTIL_ETERNA,
    gyms: 2,
    rivals: SINNOH_RIVALS,
    visits: SINNOH_VISITS_UNTIL_ETERNA,
    money: 12000,
    potions: 8,
    sites: SINNOH_SITES_UNTIL_ETERNA,
    siteBeforeLast: "galactic-eterna-building",
  },
  // Devant Kiméra.
  "sinnoh-kimera": {
    region: AdventureRegionId.Sinnoh,
    asPlayed: true,
    position: "hearthome-city",
    lastCenter: "hearthome-city",
    team: [
      { species: "starter", level: 30 },
      { species: "staravia", level: 28 },
      { species: "luxio", level: 28 },
      { species: "roselia", level: 27 },
      { species: "ponyta", level: 27 },
    ],
    clearedPrefixes: SINNOH_UNTIL_HEARTHOME,
    gyms: 2,
    rivals: SINNOH_RIVALS,
    visits: [...SINNOH_VISITS_UNTIL_ETERNA, "cyrus-coronet"],
    money: 16000,
    potions: 8,
    sites: [...SINNOH_SITES_UNTIL_ETERNA, "galactic-eterna-building"],
    gymBeforeLeader: "hearthome-city",
  },
  // Devant Mélina : René est battu à Unionpolis.
  "sinnoh-melina": {
    region: AdventureRegionId.Sinnoh,
    asPlayed: true,
    position: "veilstone-city",
    lastCenter: "veilstone-city",
    team: [
      { species: "starter", level: 35 },
      { species: "staraptor", level: 34 },
      { species: "luxray", level: 33 },
      { species: "roselia", level: 32 },
      { species: "ponyta", level: 32 },
      { species: "gible", level: 22 },
    ],
    clearedPrefixes: SINNOH_UNTIL_VEILSTONE,
    gyms: 3,
    rivals: [...SINNOH_RIVALS, "route-209-1"],
    visits: [...SINNOH_VISITS_UNTIL_ETERNA, "cyrus-coronet"],
    money: 24000,
    potions: 10,
    sites: [...SINNOH_SITES_UNTIL_ETERNA, "galactic-eterna-building"],
    gymBeforeLeader: "veilstone-city",
  },
  // Devant Lovis.
  "sinnoh-lovis": {
    region: AdventureRegionId.Sinnoh,
    asPlayed: true,
    position: "pastoria-city",
    lastCenter: "pastoria-city",
    team: [
      { species: "starter", level: 40 },
      { species: "staraptor", level: 39 },
      { species: "luxray", level: 38 },
      { species: "roselia", level: 37 },
      { species: "rapidash", level: 40 },
      { species: "gabite", level: 30 },
    ],
    clearedPrefixes: SINNOH_UNTIL_PASTORIA,
    gyms: 4,
    rivals: [...SINNOH_RIVALS, "route-209-1"],
    visits: [...SINNOH_VISITS_UNTIL_ETERNA, "cyrus-coronet"],
    money: 34000,
    potions: 10,
    sites: [...SINNOH_SITES_UNTIL_ETERNA, "galactic-eterna-building", "veilstone-warehouse"],
    gymBeforeLeader: "pastoria-city",
  },
  // Devant Hélio, dans les Ruines de Célestia.
  "sinnoh-helio": {
    region: AdventureRegionId.Sinnoh,
    asPlayed: true,
    position: "celestic-town",
    lastCenter: "celestic-town",
    team: [
      { species: "starter", level: 42 },
      { species: "staraptor", level: 41 },
      { species: "luxray", level: 40 },
      { species: "roselia", level: 39 },
      { species: "rapidash", level: 41 },
      { species: "gabite", level: 35 },
    ],
    clearedPrefixes: SINNOH_UNTIL_CELESTIC,
    gyms: 5,
    rivals: [...SINNOH_RIVALS, "route-209-1", "route-213-1"],
    visits: [...SINNOH_VISITS_UNTIL_ETERNA, "cyrus-coronet"],
    money: 42000,
    potions: 10,
    sites: [
      ...SINNOH_SITES_UNTIL_ETERNA,
      "galactic-eterna-building",
      "veilstone-warehouse",
      "valor-lakefront",
    ],
    siteBeforeLast: "celestic-ruins",
  },
  // Devant Charles, avec Surf.
  "sinnoh-charles": {
    region: AdventureRegionId.Sinnoh,
    asPlayed: true,
    position: "canalave-city",
    lastCenter: "canalave-city",
    team: [
      { species: "starter", level: 44 },
      { species: "staraptor", level: 43 },
      { species: "luxray", level: 42 },
      { species: "roselia", level: 41 },
      { species: "rapidash", level: 43 },
      { species: "gabite", level: 40 },
    ],
    clearedPrefixes: [...SINNOH_UNTIL_CELESTIC, "route-218-"],
    gyms: 5,
    rivals: [...SINNOH_RIVALS, "route-209-1", "route-213-1", "canalave-city"],
    visits: [...SINNOH_VISITS_UNTIL_ETERNA, "cyrus-coronet"],
    money: 50000,
    potions: 10,
    sites: [
      ...SINNOH_SITES_UNTIL_ETERNA,
      "galactic-eterna-building",
      "veilstone-warehouse",
      "valor-lakefront",
      "celestic-ruins",
    ],
    gymBeforeLeader: "canalave-city",
  },
  // Devant Gladys, les deux premiers lacs passés.
  "sinnoh-gladys": {
    region: AdventureRegionId.Sinnoh,
    asPlayed: true,
    position: "snowpoint-city",
    lastCenter: "snowpoint-city",
    team: [
      { species: "starter", level: 50 },
      { species: "staraptor", level: 49 },
      { species: "luxray", level: 48 },
      { species: "roselia", level: 47 },
      { species: "rapidash", level: 49 },
      { species: "garchomp", level: 50 },
    ],
    clearedPrefixes: SINNOH_UNTIL_SNOWPOINT,
    gyms: 6,
    rivals: [...SINNOH_RIVALS, ...SINNOH_RIVALS_UNTIL_CANALAVE],
    visits: [...SINNOH_VISITS_UNTIL_ETERNA, "cyrus-coronet"],
    money: 60000,
    potions: 12,
    sites: [...SINNOH_SITES_UNTIL_ETERNA, ...SINNOH_SITES_UNTIL_LAKES],
    gymBeforeLeader: "snowpoint-city",
  },
  // Devant Hélio, au bout des Colonnes Lances.
  "sinnoh-colonnes-lances": {
    region: AdventureRegionId.Sinnoh,
    asPlayed: true,
    position: "spear-pillar",
    lastCenter: "hearthome-city",
    team: [
      { species: "starter", level: 54 },
      { species: "staraptor", level: 53 },
      { species: "luxray", level: 52 },
      { species: "roselia", level: 51 },
      { species: "rapidash", level: 53 },
      { species: "garchomp", level: 54 },
    ],
    clearedPrefixes: SINNOH_UNTIL_SNOWPOINT,
    gyms: 7,
    rivals: [...SINNOH_RIVALS, ...SINNOH_RIVALS_UNTIL_CANALAVE],
    visits: [...SINNOH_VISITS_UNTIL_ETERNA, "cyrus-coronet", "lake-acuity"],
    money: 80000,
    potions: 12,
    sites: [...SINNOH_SITES_UNTIL_ETERNA, ...SINNOH_SITES_UNTIL_LAKES, "galactic-hq"],
    siteBeforeLast: "spear-pillar",
  },
  // Devant Tanguy.
  "sinnoh-tanguy": {
    region: AdventureRegionId.Sinnoh,
    asPlayed: true,
    position: "sunyshore-city",
    lastCenter: "sunyshore-city",
    team: [
      { species: "starter", level: 58 },
      { species: "staraptor", level: 57 },
      { species: "luxray", level: 56 },
      { species: "roselia", level: 55 },
      { species: "rapidash", level: 57 },
      { species: "garchomp", level: 58 },
    ],
    clearedPrefixes: SINNOH_UNTIL_SUNYSHORE,
    gyms: 7,
    rivals: [...SINNOH_RIVALS, ...SINNOH_RIVALS_UNTIL_CANALAVE],
    visits: [...SINNOH_VISITS_UNTIL_ETERNA, "cyrus-coronet", "lake-acuity", "volkner"],
    money: 100000,
    potions: 12,
    sites: [
      ...SINNOH_SITES_UNTIL_ETERNA,
      ...SINNOH_SITES_UNTIL_LAKES,
      ...SINNOH_SITES_UNTIL_LEAGUE,
    ],
    gymBeforeLeader: "sunyshore-city",
  },
  // Devant Cynthia, au bout du Conseil 4.
  "sinnoh-cynthia": {
    region: AdventureRegionId.Sinnoh,
    asPlayed: true,
    position: "pokemon-league",
    lastCenter: "pokemon-league",
    team: [
      { species: "starter", level: 66 },
      { species: "staraptor", level: 65 },
      { species: "luxray", level: 64 },
      { species: "roselia", level: 63 },
      { species: "rapidash", level: 65 },
      { species: "garchomp", level: 66 },
    ],
    clearedPrefixes: SINNOH_UNTIL_LEAGUE,
    gyms: 8,
    rivals: [...SINNOH_RIVALS, ...SINNOH_RIVALS_UNTIL_CANALAVE, "pokemon-league"],
    visits: [...SINNOH_VISITS_UNTIL_ETERNA, "cyrus-coronet", "lake-acuity", "volkner"],
    money: 150000,
    potions: 12,
    sites: [
      ...SINNOH_SITES_UNTIL_ETERNA,
      ...SINNOH_SITES_UNTIL_LAKES,
      ...SINNOH_SITES_UNTIL_LEAGUE,
    ],
    siteBeforeLast: "sinnoh-elite-four",
  },
  // Maître de Sinnoh, devant Mars et Jupiter au Mont Abrupt.
  "sinnoh-mont-abrupt": {
    region: AdventureRegionId.Sinnoh,
    asPlayed: true,
    position: "stark-mountain",
    lastCenter: "survival-area",
    team: [
      { species: "starter", level: 70 },
      { species: "staraptor", level: 69 },
      { species: "luxray", level: 68 },
      { species: "roselia", level: 67 },
      { species: "rapidash", level: 69 },
      { species: "garchomp", level: 70 },
    ],
    clearedPrefixes: SINNOH_UNTIL_STARK_MOUNTAIN,
    gyms: 8,
    rivals: [...SINNOH_RIVALS, ...SINNOH_RIVALS_UNTIL_CANALAVE, "pokemon-league", "fight-area"],
    visits: [...SINNOH_VISITS_UNTIL_ETERNA, "cyrus-coronet", "lake-acuity", "volkner"],
    money: 200000,
    potions: 12,
    sites: [
      ...SINNOH_SITES_UNTIL_ETERNA,
      ...SINNOH_SITES_UNTIL_LAKES,
      ...SINNOH_SITES_UNTIL_LEAGUE,
      "sinnoh-elite-four",
    ],
    siteBeforeLast: "stark-mountain",
  },
  // La seconde région avec l'ancienne équipe : au départ, puis devant le premier Champion.
  "johto-apres-kanto": { ...STORY_CHECKPOINTS["johto-depart"], after: "kanto-fini" },
  "albert-apres-kanto": { ...STORY_CHECKPOINTS["johto-albert"], after: "kanto-fini" },
  "pierre-apres-johto": { ...STORY_CHECKPOINTS.argenta, after: "johto-lugia" },
  // La troisième région, Kanto puis Johto finis : au départ, puis devant le Maître.
  "johto-fini-apres-kanto": { ...STORY_CHECKPOINTS["johto-lugia"], after: "kanto-fini" },
  "hoenn-troisieme-region": {
    ...STORY_CHECKPOINTS["hoenn-depart"],
    after: "johto-fini-apres-kanto",
  },
  "marc-troisieme-region": {
    ...STORY_CHECKPOINTS["hoenn-ligue"],
    siteBeforeLast: "hoenn-elite-four",
    after: "johto-fini-apres-kanto",
  },
  // Les mêmes aux niveaux de `essai-cout-bas` ; cinq Pokémon, pour que le nouveau starter entre dans l'équipe.
  "kanto-fini-bas": {
    ...STORY_CHECKPOINTS["kanto-fini"],
    team: [
      { species: "starter", level: 40 },
      { species: "flareon", level: 41 },
      { species: "pidgey", level: 40 },
      { species: "rattata", level: 37 },
      { species: "spearow", level: 37 },
    ],
  },
  "johto-apres-kanto-bas": { ...STORY_CHECKPOINTS["johto-depart"], after: "kanto-fini-bas" },
};

/** Huit régions finies dans l'ordre des générations. */
const JOURNEY = [
  "kanto-fini-bas",
  "johto-lugia",
  "hoenn-fini",
  "sinnoh-mont-abrupt",
  "unova-goyah",
  "kalos-maitre",
  "alola-maitre",
  "galar-maitre",
] as const satisfies readonly TestSaveName[];

const LONG_GAMES: Readonly<Record<LongGameName, Checkpoint>> = {
  // Les niveaux du robot avec `essai-cout-bas-pouce`, quatre régions finies, puis huit.
  "unys-cinquieme-region-bas": {
    ...CHECKPOINTS["unova-depart"],
    journey: JOURNEY.slice(0, 4),
    veterans: [
      { species: "charizard", level: 80 },
      { species: "typhlosion", level: 80 },
      { species: "flareon", level: 79 },
      { species: "sceptile", level: 79 },
      { species: "fearow", level: 78 },
    ],
    money: 100000,
    potions: 12,
  },
  "paldea-derniere-ligue-bas": {
    ...CHECKPOINTS["paldea-ligue"],
    journey: JOURNEY,
    veterans: [
      { species: "charizard", level: 99 },
      { species: "typhlosion", level: 98 },
      { species: "sceptile", level: 98 },
      { species: "torterra", level: 98 },
      { species: "flareon", level: 97 },
    ],
    team: [{ species: "starter", level: 90 }],
  },
};

/** L'espèce à `level` : un Pokémon de test a déjà fait ses évolutions par niveau. */
function evolvedAt(species: string, level: number): string {
  let current = species;
  for (;;) {
    const evolution = LEVEL_EVOLUTIONS.find(
      (entry) => entry.from === current && level >= entry.level,
    );
    if (evolution === undefined) {
      return current;
    }
    current = evolution.to;
  }
}

/** Niveaux en plus des points d'étape : l'équipe de test domine ses combats (recette du 2026-12-11). */
const TEST_LEVEL_BONUS = 10;

/** Capacités qui piègent celui qui les lance (recharge, chargement, K.O. de soi, sommeil adverse requis). */
const AWKWARD_MOVES = new Set([
  "explosion",
  "self-destruct",
  "hyper-beam",
  "giga-impact",
  "solar-beam",
  "sky-attack",
  "skull-bash",
  "razor-wind",
  "focus-punch",
  "dream-eater",
  "thrash",
  "petal-dance",
  "outrage",
]);

/**
 * Les 4 meilleures attaques que l'espèce apprend par niveau, à tout niveau (retour de recette du
 * 2026-12-11 : une partie de test se joue vite, avec une équipe forte) : la puissance, ×1,5 dans
 * son type.
 */
function strongestMoves(species: string): string[] {
  const types = loadData().pokemon.find((entry) => entry.id === species)?.types ?? [];
  const moves = new Map(loadData().moves.map((move) => [move.id, move]));
  const score = (moveId: string): number => {
    const move = moves.get(moveId);
    if (move === undefined) {
      return 0;
    }
    return move.power * (types.includes(move.type) ? 1.5 : 1);
  };
  const candidates = [
    ...new Set(adventureSpecies(species).learnset.map((entry) => entry.moveId)),
  ].filter((moveId) => isPlayableMove(moveId) && !AWKWARD_MOVES.has(moveId) && score(moveId) > 0);
  return candidates.sort((a, b) => score(b) - score(a)).slice(0, 4);
}

/**
 * Une partie au point d'étape `name`, PV pleins, natures fixes (même graine à chaque appel). Un starter
 * absent ou d'une autre région laisse la place à celui de type Feu.
 */
export function buildTestSave(
  name: TestSaveName,
  requested: string | null = null,
  travelled?: AdventureSave,
): AdventureSave {
  const checkpoint: Checkpoint = { ...CHECKPOINTS, ...LONG_GAMES }[name];
  const { id: region, story, trainers } = REGIONS[checkpoint.region ?? AdventureRegionId.Kanto];
  const starter = story.starters.find((entry) => entry === requested) ?? story.starters[1] ?? "";
  const journey = checkpoint.journey ?? (checkpoint.after === undefined ? [] : [checkpoint.after]);
  const save =
    journey.reduce<AdventureSave | undefined>(
      (before, step) => buildTestSave(step, null, before),
      travelled,
    ) ?? newAdventureSave("Red", region);
  if (save.region !== region) {
    travelToRegion(save, region);
  }
  save.createdAt = "2026-12-08T00:00:00.000Z";
  save.flags.push(story.intro.doneFlag, starterFlag(starter));
  const fixedNature = (): number => 0.5;
  if (checkpoint.veterans !== undefined) {
    save.box.push(...save.team);
    save.team = checkpoint.veterans.map(({ species, level }) =>
      createOwnedPokemon(save, species, level, fixedNature),
    );
  }
  for (const member of checkpoint.team) {
    const species = member.species === "starter" ? starter : member.species;
    const bonus = checkpoint.asPlayed === true ? 0 : TEST_LEVEL_BONUS;
    const level = Math.min(100, member.level + bonus);
    const owned = createOwnedPokemon(save, evolvedAt(species, level), level, fixedNature);
    const best = strongestMoves(owned.species);
    if (checkpoint.asPlayed !== true && best.length > 0) {
      owned.moveIds = best;
    }
    receivePokemon(save, owned);
  }
  const visits = story.visits.filter(({ id }) => checkpoint.visits.includes(id));
  for (const visit of visits) {
    receiveGain(save, visit.gives);
  }
  save.bag[AdventureItemId.Potion] = checkpoint.potions;
  Object.assign(save.bag, checkpoint.items);
  for (const trainer of trainers) {
    const cleared =
      (trainer.kind === "route" || trainer.kind === "rocket") &&
      trainer.site === undefined &&
      checkpoint.clearedPrefixes.some((prefix) => trainer.nodeId.startsWith(prefix));
    if (cleared) {
      save.defeatedTrainers.push(trainer.id);
    }
  }
  for (const nodeId of checkpoint.rivals) {
    const rival = rivalAt(save, nodeId);
    if (rival !== null) {
      save.defeatedTrainers.push(rival.id);
    }
  }
  for (const badge of badgesOf(story).slice(0, checkpoint.gyms)) {
    const leader = trainers.find(
      (trainer) => story.badgeOfLeader[trainer.id] === badge && facesPlayer(save, trainer),
    );
    const lineup = gymLineup(save, leader?.nodeId ?? "");
    save.defeatedTrainers.push(...lineup.map((trainer) => trainer.id));
    save.badges.push(badge);
  }
  save.keyItems.push(...(checkpoint.keyItems ?? []));
  save.flags.push(...(checkpoint.flags ?? []));
  for (const siteId of checkpoint.sites ?? []) {
    const site = siteById(siteId);
    if (site === undefined) {
      continue;
    }
    save.defeatedTrainers.push(...siteLineup(save, siteId).map((trainer) => trainer.id));
    receiveSiteReward(save, site);
  }
  // Un objet gagné dans un lieu, puis remis à quelqu'un, n'est plus en poche (le Pack Devon).
  const handedOver = visits.map(({ gives }) => gives.takes);
  save.keyItems = save.keyItems.filter((item) => !handedOver.includes(item));
  if (checkpoint.siteBeforeLast !== undefined) {
    const lineup = siteLineup(save, checkpoint.siteBeforeLast);
    save.defeatedTrainers.push(...lineup.slice(0, -1).map((trainer) => trainer.id));
  }
  if (checkpoint.gymBeforeLeader !== undefined) {
    const students = gymLineup(save, checkpoint.gymBeforeLeader).slice(0, -1);
    save.defeatedTrainers.push(...students.map((trainer) => trainer.id));
  }
  save.position = checkpoint.position;
  save.lastCenter = checkpoint.lastCenter;
  save.money = checkpoint.money;
  // Sans étapes notées, comme une partie d'avant le vélo : la carte compte la zone ouverte comme parcourue.
  save.visited = undefined;
  save.keyItems = withLateKeyItems(save);
  if (checkpoint.wanderers !== undefined) {
    save.wanderers = structuredClone(checkpoint.wanderers);
  }
  return save;
}
