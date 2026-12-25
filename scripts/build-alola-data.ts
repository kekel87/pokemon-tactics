/**
 * Écrit les rencontres sauvages et les dresseurs d'Alola (plan 331), version Soleil :
 * `packages/data/src/adventure/alola-encounters.ts` et `alola-trainers.ts`.
 *
 * Source (hors git) : le relevé de `fetch-alola-sources`. Espèces, niveaux, primes et auras viennent des pages.
 *
 * Usage : pnpm build-alola-data --sources <dossier du relevé>
 */

import type { AdventureTrainer } from "../packages/data/src/adventure/adventure-trainer.js";
import { alolaMap } from "../packages/data/src/adventure/alola-map.js";
import { ALOLA_STORY } from "../packages/data/src/adventure/alola-story";
import {
  buildEncounters,
  type EncounterSource,
  type Placement,
  site,
  writeRegion,
} from "./region-data.js";
import {
  each,
  openWikiRegion,
  type PartyTrainer,
  rooms,
  roomsOf,
  type TrainerClasses,
} from "./wiki-region-data.js";

const LANAKILA = roomsOf(alolaMap, "mount-lanakila");
const DIGLETTS_TUNNEL = roomsOf(alolaMap, "alola-digletts-tunnel");

/** Les lieux où des sauvages attendent dans l'herbe ou une grotte ; leur nom est celui de PokeAPI. */
const WILD_PLACES = [
  "ten-carat-hill",
  "hauoli-cemetery",
  "verdant-cavern",
  "melemele-meadow",
  "seaward-cave",
  "paniola-ranch",
  "brooklet-hill",
  "lush-jungle",
  "wela-volcano-park",
  "memorial-hill",
  "akala-outskirts",
  "malie-garden",
  "mount-hokulani",
  "blush-mountain",
  "haina-desert",
  "thrifty-megamart",
  "ulaula-meadow",
  "exeggutor-island",
  "poni-wilds",
  "ancient-poni-path",
  "vast-poni-canyon",
  "poni-grove",
  "poni-plains",
  "poni-meadow",
  "resolution-cave",
  "poni-gauntlet",
];

const ENCOUNTER_SOURCES: Readonly<Record<string, EncounterSource>> = {
  ...Object.fromEntries(
    WILD_PLACES.map((place): [string, EncounterSource] => [place, ["grass", place]]),
  ),
  ...each<EncounterSource>(DIGLETTS_TUNNEL, ["grass", "digletts-tunnel"]),
  ...each<EncounterSource>(LANAKILA, ["grass", "mount-lanakila"]),
  "melemele-sea": ["surf", "melemele-sea"],
  "kalae-bay": ["grass", "kalae-bay"],
  "hano-beach": ["surf", "hano-beach"],
  // Les Routes 9 et 13 n'ont que la pêche.
  "alola-route-9-1": ["grass"],
  ...each<EncounterSource>(["alola-route-13-1", "alola-route-13-2", "alola-route-13-3"], ["grass"]),
  // L'eau de la Route 7 est sa seule réserve de sauvages.
  ...each<EncounterSource>(
    ["alola-route-7-1", "alola-route-7-2", "alola-route-7-3"],
    ["surf", "alola-route-7"],
  ),
};

/** Voir `placeTrainers`. */
const TRAINER_PLACES: Readonly<Record<string, Placement>> = {
  "Hau'oli_Cemetery": rooms("hauoli-cemetery"),
  Melemele_Sea: rooms("melemele-sea"),
  Paniola_Ranch: rooms("paniola-ranch"),
  Brooklet_Hill: rooms("brooklet-hill"),
  Wela_Volcano_Park: rooms("wela-volcano-park"),
  Hano_Beach: rooms("hano-beach"),
  Hano_Grand_Resort: rooms("hano-grand-resort"),
  "Diglett's_Tunnel": rooms(...DIGLETTS_TUNNEL),
  Memorial_Hill: rooms("memorial-hill"),
  Akala_Outskirts: rooms("akala-outskirts"),
  Malie_Garden: rooms("malie-garden"),
  Mount_Hokulani: rooms("mount-hokulani"),
  Blush_Mountain: rooms("blush-mountain"),
  Aether_House: rooms("aether-house"),
  "Aether_House@skull": rooms("aether-house"),
  "Ula'ula_Meadow": rooms("ulaula-meadow"),
  "Po_Town@skull": site("po-town", "shady-house"),
  "Shady_House@skull": site("po-town", "shady-house"),
  "Aether_Paradise@aether": site("aether-paradise", "aether-raid"),
  "Aether_Paradise@skull": site("aether-paradise", "aether-raid"),
  Poni_Wilds: rooms("poni-wilds"),
  Ancient_Poni_Path: rooms("ancient-poni-path"),
  Poni_Breaker_Coast: rooms("poni-breaker-coast"),
  // Traversé d'un trait avec son Dominant : Paulie, à l'entrée, se bat seule.
  Vast_Poni_Canyon: site("vast-poni-canyon", "trial-canyon"),
  Poni_Coast: rooms("poni-coast"),
  Poni_Grove: rooms("poni-grove"),
  Poni_Plains: rooms("poni-plains"),
  Resolution_Cave: rooms("resolution-cave"),
  Poni_Gauntlet: rooms("poni-gauntlet"),
};

const EEVEE_USERS = "les utilisateurs d'évolutions d'Évoli, après la Ligue";
const AFTER_LEAGUE = "après la Ligue, dans un lieu où l'on passe bien avant";

/** Les pages ou parties dont les dresseurs ne sont pas repris, et pourquoi (plan 331). */
const LEFT_OUT: Readonly<Record<string, string>> = {
  "Hau'oli_City": "un élève du port, seul",
  Malie_City: "la ville a une grande épreuve, qui prend ses dresseurs pour des élèves",
  "Ula'ula_Beach": "la plage n'est pas sur la carte",
  Iki_Town: EEVEE_USERS,
  Royal_Avenue: EEVEE_USERS,
  "Hau'oli_Cemetery#After speaking": EEVEE_USERS,
  "Hano_Beach#After speaking": EEVEE_USERS,
  "Blush_Mountain#After speaking": EEVEE_USERS,
  Seafolk_Village: AFTER_LEAGUE,
  "Poni_Breaker_Coast#After becoming": AFTER_LEAGUE,
};

/** Classe → la nôtre (`trainer-characters.ts`), puis son nom français (page de la classe sur Bulbapedia). */
const CLASSES: TrainerClasses = {
  "Ace Duo": ["cooltrainer", "Topdresseurs"],
  "Ace Trainer": ["cooltrainer", "Topdresseur", "Topdresseuse"],
  "Athletic Siblings": ["young-couple", "Sportifs en Herbe"],
  Backpacker: ["backpacker", "Randonneur", "Randonneuse"],
  Beauty: ["beauty", "Canon"],
  Bellhop: ["bellhop", "Groom"],
  "Black Belt": ["black-belt", "Karatéka"],
  Collector: ["collector", "Collectionneur"],
  Cook: ["chef", "Cuisinier"],
  Dancer: ["dancer", "Danseur"],
  Firefighter: ["firefighter", "Pompier"],
  Fisherman: ["fisherman", "Pêcheur"],
  Gentleman: ["gentleman", "Gentleman"],
  "Golf Buddies": ["golfer", "Golfeuses"],
  Golfer: ["golfer", "Golfeur", "Golfeuse"],
  Hiker: ["hiker", "Montagnard"],
  Honeymooners: ["young-couple", "Jeunes Tourtereaux"],
  Janitor: ["janitor", "Nettoyeur"],
  "Karate Family": ["black-belt", "Karatékas Sr et Jr"],
  Lass: ["lass", "Fillette"],
  Madame: ["socialite", "Mondaine"],
  "Office Worker": ["office-worker", "Employé", "Employée"],
  "Pokémon Breeder": ["pokemon-breeder", "Éleveur", "Éleveuse"],
  "Police Officer": ["police-officer", "Policier"],
  Preschooler: ["preschooler", "Petit", "Petite"],
  "Punk Girl": ["punk-girl", "Vaurienne"],
  "Punk Guy": ["punk", "Vaurien"],
  "Punk Pair": ["punk", "Vauriens"],
  "Rising Star": ["rising-star", "Dresseur en Herbe", "Dresseuse en Herbe"],
  "Rising Star Duo": ["rising-star", "Dresseurs en Herbe"],
  Scientist: ["scientist", "Scientifique"],
  Sightseer: ["tourist", "Vacancier", "Vacancière"],
  Swimmer: ["swimmer", "Nageur", "Nageuse"],
  "Swimmer Girls": ["swimmer", "Nageuses"],
  Swimmers: ["swimmer", "Couple de Nageurs"],
  "Trial Guide": ["trial-guide", "Assistant Épreuve", "Assistante Épreuve"],
  Twins: ["twins", "Jumelles"],
  Veteran: ["veteran", "Vénérable"],
  "Veteran Duo": ["veteran", "Vénérables"],
  Worker: ["worker", "Ouvrier", "Ouvrière"],
  Youngster: ["youngster", "Gamin"],
};

const {
  drawsOf,
  partyTrainer,
  starterTrainers,
  placeTrainers,
  totemFight,
  trialFight,
  reportReplaced,
} = openWikiRegion({
  region: "alola",
  map: alolaMap,
  version: "27",
  wildForms: true,
  methods: { grass: ["1"], surf: ["5"] },
  otherGame: /game=(?!7)/,
  otherPart: /Ultra Sun|Ultra Moon|Special Demo|Post-game/,
  partyGame: /\| *game *= *(?:SM|Su)/,
  classes: CLASSES,
  grunts: {
    names: { "Team Skull Grunt": "Sbire de la Team Skull" },
    team: "skull",
    classId: "skull-grunt",
  },
  otherGrunts: {
    names: { "Aether Foundation Employee": "Employé de la Fondation Æther" },
    team: "aether",
    classId: "aether-grunt",
  },
});

const ROWLET = ["rowlet", "dartrix", "decidueye"];
const LITTEN = ["litten", "torracat", "incineroar"];
const POPPLIO = ["popplio", "brionne", "primarina"];
/** Tili prend le starter que bat celui du joueur, le Prof. Euphorbe celui qui le bat. */
const HAU_STARTERS = { rowlet: POPPLIO, litten: ROWLET, popplio: LITTEN };
const KUKUI_STARTERS = { rowlet: LITTEN, litten: POPPLIO, popplio: ROWLET };

const hau = (id: string, page: string, node: string, rank = 0): AdventureTrainer[] =>
  starterTrainers(
    {
      page,
      person: "Hau",
      rank,
      id: `alola-hau-${id}`,
      kind: "rival",
      classId: "hau",
      name: "Tili",
      node,
    },
    HAU_STARTERS,
  );

/** Un combat d'un personnage de la trame à une étape du chemin. */
const companion = (
  id: string,
  person: string,
  name: string,
  page: string,
  node: string,
  more: Partial<PartyTrainer> = {},
): AdventureTrainer =>
  partyTrainer({
    page,
    person,
    id: `alola-${id}`,
    kind: "rival",
    classId: person.toLowerCase(),
    name,
    node,
    ...more,
  });

const kahuna = (page: string, person: string, name: string, node: string): AdventureTrainer =>
  partyTrainer({
    page,
    person,
    id: `leader-${person.toLowerCase()}`,
    kind: "gym-leader",
    classId: "leader",
    name,
    node,
  });

const LEAGUE = { page: "Pokémon_League_(Alola)", node: "pokemon-league", site: "alola-elite-four" };
const member = (person: string, name: string): AdventureTrainer =>
  partyTrainer({
    ...LEAGUE,
    person,
    id: `alola-elite-four-${person.toLowerCase()}`,
    kind: "elite-four",
    classId: "elite-four",
    name,
  });

/** Un chef de la Team Skull ou de la Fondation Æther ; il se bat seul. */
const boss = (
  id: string,
  person: string,
  name: string,
  page: string,
  node: string,
  more: Partial<PartyTrainer> = {},
): AdventureTrainer =>
  companion(id, person, name, page, node, {
    ...(more.site === undefined ? {} : { kind: "rocket" }),
    ...more,
  });

/** Une épreuve : ses Pokémon sauvages un par un, puis le Dominant et ses alliés. */
function trial(
  id: string,
  node: string,
  page: string,
  wilds: readonly (readonly [species: string, level: number, name: string])[],
  totem: readonly [species: string, name: string],
): readonly [wilds: AdventureTrainer[], totem: AdventureTrainer] {
  const entry = { page, node, site: `trial-${id}` };
  return [
    wilds.map(([species, level, name], index) =>
      trialFight({ ...entry, id: `alola-trial-${id}-${index + 1}`, name }, [{ species, level }]),
    ),
    totemFight(totem[0], { ...entry, id: `alola-totem-${id}`, name: `${totem[1]} Dominant` }),
  ];
}

const VERDANT_CAVERN = trial(
  "ilima",
  "verdant-cavern",
  "Verdant_Cavern",
  [
    ["rattata-alola", 11, "Rattata d'Alola"],
    ["rattata-alola", 11, "Rattata d'Alola"],
    ["raticate-alola", 11, "Rattatac d'Alola"],
  ],
  // Argouste, le Dominant de Soleil, n'est pas dans le jeu : celui de Lune le remplace.
  ["Raticate", "Rattatac d'Alola"],
);
const BROOKLET_HILL = trial(
  "lana",
  "brooklet-hill",
  "Brooklet_Hill",
  [
    ["wishiwashi", 17, "Froussardine"],
    ["wishiwashi", 18, "Froussardine"],
  ],
  ["Wishiwashi", "Froussardine"],
);
const WELA_VOLCANO = trial(
  "kiawe",
  "wela-volcano-park",
  "Wela_Volcano_Park",
  [["marowak-alola", 18, "Ossatueur d'Alola"]],
  ["Salazzle", "Malamandre"],
);
const LUSH_JUNGLE = trial(
  "mallow",
  "lush-jungle",
  "Lush_Jungle",
  [
    ["fomantis", 23, "Mimantis"],
    ["parasect", 22, "Parasect"],
  ],
  ["Lurantis", "Floramantis"],
);
const OBSERVATORY = trial(
  "sophocles",
  "mount-hokulani",
  "Hokulani_Observatory",
  [
    ["grubbin", 27, "Larvibule"],
    ["charjabug", 27, "Chrysapile"],
  ],
  ["Vikavolt", "Lucanon"],
);
const MEGAMART = trial(
  "acerola",
  "thrifty-megamart",
  "Thrifty_Megamart_(Abandoned_Site)",
  [
    ["gastly", 30, "Fantominus"],
    ["haunter", 30, "Spectrum"],
    ["gengar", 30, "Ectoplasma"],
  ],
  ["Mimikyu", "Mimiqui"],
);
const PONI_CANYON = trial(
  "canyon",
  "vast-poni-canyon",
  "Vast_Poni_Canyon",
  [
    ["jangmo-o", 40, "Bébécaille"],
    ["hakamo-o", 40, "Écaïd"],
  ],
  ["Kommo-o", "Ékaïser"],
);

const { trainers, leftOut } = placeTrainers({
  routes: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17].map(
    (number) => `Alola_Route_${number}`,
  ),
  routeName: /^Alola_Route_(\d+)$/,
  places: TRAINER_PLACES,
  reasons: LEFT_OUT,
});

const RAID = { site: "aether-raid" };

/** Les combats de la trame, dans l'ordre du jeu. */
const STORY_TRAINERS: readonly AdventureTrainer[] = [
  ...hau("first", "Iki_Town", "iki-town"),
  ...hau("festival", "Iki_Town", "iki-town", 3),
  companion("ilima-hauoli-city", "Ilima", "Althéo", "Hau'oli_City", "hauoli-city"),
  ...VERDANT_CAVERN.flat(),
  ...hau("route-3", "Alola_Route_3", "alola-route-3-2"),
  kahuna("Iki_Town", "Hala", "Pectorius", "iki-town"),
  companion("dexio-heahea-city", "Dexio", "Dexio", "Heahea_City", "heahea-city"),
  ...hau("paniola-town", "Paniola_Town", "paniola-town"),
  companion("gladion-route-5", "Gladion", "Gladio", "Alola_Route_5", "alola-route-5-1"),
  ...BROOKLET_HILL.flat(),
  ...WELA_VOLCANO[0],
  partyTrainer({
    page: "Wela_Volcano_Park",
    person: "David",
    id: "alola-hiker-david",
    kind: "route",
    classId: "hiker",
    name: "Montagnard David",
    node: "wela-volcano-park",
    site: "trial-kiawe",
  }),
  WELA_VOLCANO[1],
  companion("kiawe-royal-avenue", "Kiawe", "Kiawe", "Royal_Avenue", "royal-avenue"),
  ...LUSH_JUNGLE.flat(),
  boss("plumeria-akala", "Plumeria", "Apocyne", "Akala_Outskirts", "akala-outskirts"),
  kahuna("Ruins_of_Life", "Olivia", "Alyxia", "ruins-of-life"),
  // Son aura (+2 en Défense) est écrite sur la page dans un autre ordre que celle des Dominants.
  {
    ...trialFight(
      {
        page: "Aether_Paradise",
        id: "alola-aether-nihilego",
        name: "Zéroïd",
        node: "aether-paradise",
        site: "aether-breach",
      },
      [{ species: "nihilego", level: 27 }],
    ),
    boosts: { defense: 2 },
  },
  ...hau("malie-city", "Malie_City", "malie-city"),
  boss("guzma-malie-garden", "Guzma", "Guzma", "Malie_Garden", "malie-garden"),
  companion("molayne-hokulani", "Molayne", "Molène", "Mount_Hokulani", "mount-hokulani"),
  ...OBSERVATORY.flat(),
  ...MEGAMART.flat(),
  boss("plumeria-route-15", "Plumeria", "Apocyne", "Alola_Route_15", "alola-route-15-1"),
  boss("guzma-shady-house", "Guzma", "Guzma", "Shady_House", "po-town", { site: "shady-house" }),
  companion("gladion-aether-house", "Gladion", "Gladio", "Aether_House", "aether-house"),
  kahuna("Malie_City", "Nanu", "Danh", "malie-city"),
  boss("faba-aether-paradise", "Faba", "Saubohne", "Aether_Paradise", "aether-paradise", RAID),
  boss("guzma-aether-paradise", "Guzma", "Guzma", "Aether_Paradise", "aether-paradise", RAID),
  boss(
    "lusamine-aether-paradise",
    "Lusamine",
    "Elsa-Mina",
    "Aether_Paradise",
    "aether-paradise",
    RAID,
  ),
  kahuna("Vast_Poni_Canyon", "Hapu", "Paulie", "vast-poni-canyon"),
  ...PONI_CANYON.flat(),
  boss("lusamine-ultra-space", "Lusamine", "Elsa-Mina", "Lusamine", "altar-of-the-sunne", {
    rank: 1,
    site: "ultra-space",
  }),
  companion("gladion-lanakila", "Gladion", "Gladio", "Mount_Lanakila", "mount-lanakila-base"),
  ...hau("lanakila", "Mount_Lanakila", "mount-lanakila-summit"),
  member("Hala", "Pectorius"),
  member("Olivia", "Alyxia"),
  member("Acerola", "Margie"),
  member("Kahili", "Kahili"),
  ...starterTrainers(
    {
      ...LEAGUE,
      person: "Kukui",
      id: "alola-champion-kukui",
      kind: "champion",
      classId: "kukui",
      name: "Prof. Euphorbe",
    },
    KUKUI_STARTERS,
  ),
  companion("anabel-route-8", "Anabel", "Anabel", "Alola_Route_8", "alola-route-8-1"),
  boss("guzma-hauoli-city", "Guzma", "Guzma", "Hau'oli_City", "hauoli-city"),
  companion("mina-poni-gauntlet", "Mina", "Oléa", "Poni_Gauntlet", "poni-gauntlet"),
  companion("dexio-poni-path", "Dexio", "Dexio", "Ancient_Poni_Path", "ancient-poni-path"),
  companion("nanu-seafolk", "Nanu", "Danh", "Seafolk_Village", "seafolk-village"),
];

/** Le relevé range les Ultra-Chimères et Necrozma avec les sauvages : ici, la trame les donne une fois. */
const UNIQUE: ReadonlySet<string> = new Set(ALOLA_STORY.legends.map(({ species }) => species));

writeRegion({
  region: "Alola",
  encounters: buildEncounters(
    alolaMap,
    ENCOUNTER_SOURCES,
    (route) => `alola-route-${route}`,
    (map, medium) => drawsOf(map, medium).filter(({ species }) => !UNIQUE.has(species)),
  ),
  encounterNotes: [
    "Rencontres sauvages d'Alola (herbe, grottes et eau), version Soleil. Source : PokeAPI (CSV), relevé du 2026-12-25.",
    "Le poids est en %.",
  ],
  trainers: [...trainers, ...STORY_TRAINERS],
  trainerNotes: [
    "Dresseurs d'Alola, version Soleil. Source : Bulbapedia, relevé du 2026-12-25 : équipes, niveaux, primes, auras.",
  ],
  nameSource: "Bulbapedia",
  leftOut,
  leftOutReasons: LEFT_OUT,
});
reportReplaced();
