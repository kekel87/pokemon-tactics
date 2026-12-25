/**
 * Écrit les rencontres sauvages et les dresseurs de Kalos (plan 330), version X :
 * `packages/data/src/adventure/kalos-encounters.ts` et `kalos-trainers.ts`.
 *
 * Source (hors git) : le relevé de `fetch-kalos-sources`. Espèces, niveaux et primes viennent des pages.
 *
 * Usage : pnpm build-kalos-data --sources <dossier du relevé>
 */
import type { AdventureTrainer } from "../packages/data/src/adventure/adventure-trainer.js";
import { kalosMap } from "../packages/data/src/adventure/kalos-map.js";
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

const room = (name: string): string[] => roomsOf(kalosMap, name);

const ENCOUNTER_SOURCES: Readonly<Record<string, EncounterSource>> = {
  ...each<EncounterSource>(room("santalune-forest"), ["grass", "santalune-forest"]),
  ...each<EncounterSource>(room("connecting-cave"), ["grass", "connecting-cave"]),
  ...each<EncounterSource>(room("reflection-cave"), ["grass", "reflection-cave"]),
  ...each<EncounterSource>(room("victory-road"), ["grass", "kalos-victory-road"]),
  "glittering-cave": ["grass", "glittering-cave"],
  "azure-bay": ["surf", "azure-bay"],
  "lost-hotel": ["grass", "lost-hotel"],
  "frost-cavern": ["grass", "frost-cavern"],
  "terminus-cave": ["grass", "terminus-cave"],
  "pokemon-village": ["grass", "pokemon-village"],
  // La Route 1 n'a aucun sauvage.
  "kalos-route-1-1": ["grass"],
};

/** Voir `placeTrainers`. */
const TRAINER_PLACES: Readonly<Record<string, Placement>> = {
  Santalune_Forest: rooms(...room("santalune-forest")),
  Santalune_Gym: rooms("santalune-city"),
  Connecting_Cave: rooms("connecting-cave-2"),
  "Glittering_Cave@flare": site("glittering-cave", "glittering-flare"),
  Cyllage_Gym: rooms("cyllage-city"),
  Reflection_Cave: rooms(...room("reflection-cave")),
  Shalour_Gym: rooms("shalour-city"),
  Azure_Bay: rooms("azure-bay"),
  Coumarine_Gym: rooms("coumarine-city"),
  "Kalos_Power_Plant@flare": site("kalos-power-plant", "power-plant-flare"),
  Lumiose_Gym: rooms("lumiose-city"),
  Laverre_Gym: rooms("laverre-city"),
  "Poké_Ball_Factory@flare": site("poke-ball-factory", "ball-factory-flare"),
  Lost_Hotel: rooms("lost-hotel"),
  "Frost_Cavern@flare": site("frost-cavern", "frost-flare"),
  Frost_Cavern: rooms("frost-cavern"),
  Anistar_Gym: rooms("anistar-city"),
  "Lysandre_Café@flare": site("lumiose-city", "lysandre-labs"),
  "Lysandre_Labs@flare": site("lumiose-city", "lysandre-labs"),
  "Geosenge_Town@flare": site("geosenge-town", "flare-hq"),
  "Team_Flare_Secret_HQ@flare": site("geosenge-town", "flare-hq"),
  Terminus_Cave: rooms("terminus-cave"),
  Snowbelle_Gym: rooms("snowbelle-city"),
  "Victory_Road_(Kalos)": rooms(...room("victory-road")),
};

/** Les pages ou parties dont les dresseurs ne sont pas repris, et pourquoi (plan 330). */
const LEFT_OUT: Readonly<Record<string, string>> = {
  Santalune_City: "la leçon de rollers, que l'Aventure n'a pas",
  Lumiose_City: "les combats des restaurants et des ruelles, facultatifs",
  "Lysandre_Labs#Hidden Floor": "après la Ligue",
  Kiloude_City: "la Maison de Combat",
  "Kalos_Route_8#Requires Surf": "bien plus forts que la route, derrière l'eau",
};

/**
 * Classe → la nôtre (`trainer-characters.ts`), puis son nom français au masculin et au féminin : celui de X et Y
 * d'après la page de chaque classe sur Bulbapedia (relevé du 2026-12-25).
 */
const CLASSES: TrainerClasses = {
  "Ace Trainer": ["cooltrainer", "Topdresseur"],
  "Ace Duo": ["cooltrainer", "Topdresseurs"],
  Artist: ["artist", "Artiste"],
  "Artist Family": ["artist", "Famille d'Artistes"],
  Backpacker: ["backpacker", "Randonneur", "Randonneuse"],
  "Battle Girl": ["battle-girl", "Combattante"],
  Beauty: ["beauty", "Canon"],
  "Black Belt": ["black-belt", "Karatéka"],
  "Brains & Brawn": ["black-belt", "Cerveau et Muscles"],
  Butler: ["butler", "Majordome"],
  Chef: ["chef", "Cuisinier"],
  Driver: ["worker", "Chauffeur", "Chauffeuse"],
  "Fairy Tale Girl": ["fairy-tale-girl", "Fillette de Conte"],
  Fisherman: ["fisherman", "Pêcheur"],
  "Furisode Girl": ["furisode-girl", "Fille en Kimono"],
  Garçon: ["garcon", "Garçon de Café"],
  Gardener: ["gardener", "Jardinier"],
  "Hex Maniac": ["hex-maniac", "Mystimaniac"],
  Hiker: ["hiker", "Montagnard"],
  Honeymooners: ["young-couple", "Jeunes Tourtereaux"],
  Lass: ["lass", "Fillette"],
  Madame: ["socialite", "Mondaine"],
  Monsieur: ["gentleman", "Gentleman"],
  "New Schoolboy": ["school-kid", "Élève"],
  "Mysterious Sisters": ["hex-maniac", "Sœurs Étranges"],
  Owner: ["owner", "Propriétaire"],
  "Poké Fan": ["pokefan", "Pokéfan"],
  "Poké Fan Family": ["pokefan", "Couple de Pokéfans"],
  "Pokémon Breeder": ["pokemon-breeder", "Éleveur", "Éleveuse"],
  "Pokémon Ranger": ["pokemon-ranger", "Pokémon Ranger"],
  Preschooler: ["preschooler", "Petit", "Petite"],
  Psychic: ["psychic", "Kinésiste"],
  "Punk Couple": ["punk", "Mauvaises Graines"],
  "Punk Girl": ["punk-girl", "Vaurienne"],
  "Punk Guy": ["punk", "Vaurien"],
  Rangers: ["pokemon-ranger", "Duo de Rangers"],
  "Rising Star": ["rising-star", "Dresseur en Herbe", "Dresseuse en Herbe"],
  "Roller Skater": ["roller-skater", "Roller Skateur", "Roller Skateuse"],
  Schoolboy: ["school-kid", "Écolier"],
  Schoolgirl: ["schoolgirl", "Écolière"],
  Scientist: ["scientist", "Scientifique"],
  "Sky Trainer": ["sky-trainer", "Dresseur Aérien"],
  "Swimmer ♀": ["swimmer", "Nageuse"],
  "Swimmer ♂": ["swimmer", "Nageur"],
  Tourist: ["tourist", "Touriste"],
  Twins: ["twins", "Jumelles"],
  Veteran: ["veteran", "Vénérable"],
  Waitress: ["waitress", "Serveuse"],
  Worker: ["worker", "Ouvrier"],
  Youngster: ["youngster", "Gamin"],
};

const { drawsOf, partyTrainer, starterTrainers, placeTrainers, reportReplaced } = openWikiRegion({
  region: "kalos",
  map: kalosMap,
  version: "23",
  // Hautes herbes, fleurs jaunes, violettes et rouges, terrain accidenté ; aucune étape n'a deux champs à elle.
  methods: { grass: ["1", "14", "15", "16", "17"], surf: ["5"] },
  otherGame: /^(?!.*game=6)[^|]*(?:SM|USUM|ZA)/,
  partyGame: /\| *game *= *(?:XY|\{\{color2\|000\|Pok)/,
  classes: CLASSES,
  grunts: {
    names: { "Team Flare Grunt": "Sbire Flare", "Team Flare Admin": "Manager Flare" },
    team: "flare",
    classId: "flare-grunt",
  },
});

const CHESPIN = ["chespin", "quilladin", "chesnaught"];
const FENNEKIN = ["fennekin", "braixen", "delphox"];
const FROAKIE = ["froakie", "frogadier", "greninja"];
/** Serena a le starter fort contre celui du joueur, Sannah le plus faible. */
const RIVAL_STARTERS = { chespin: FENNEKIN, fennekin: FROAKIE, froakie: CHESPIN };
const SHAUNA_STARTERS = { chespin: FROAKIE, fennekin: CHESPIN, froakie: FENNEKIN };

/** Un combat d'un ami ou d'un rival à une étape du chemin. */
const companion = (
  person: string,
  name: string,
  page: string,
  node: string,
  more: Partial<PartyTrainer> = {},
): PartyTrainer => ({
  page,
  person,
  id: `kalos-${person.toLowerCase()}-${node.replace(/^kalos-/, "")}`,
  kind: "rival",
  classId: person.toLowerCase(),
  name,
  node,
  ...more,
});

/**
 * Les fiches du rival sont au nom de Kalem, la même équipe que Serena ; `fight`, le rang du combat sur sa page.
 * Les rangs 0, 1, 5 et 7 (sans prime) sont des combats en équipe : Serena s'y bat aux côtés du joueur, donc ils
 * ne sont pas repris.
 */
const serena = (fight: number, node: string): AdventureTrainer[] =>
  starterTrainers(
    {
      page: "Calem_(game)",
      person: "Calem",
      // La première fiche est un Passerouge sans starter, à la Route 2.
      rank: 1 + fight * 3,
      id: `kalos-serena-${node.replace(/^kalos-/, "")}`,
      kind: "rival",
      classId: "serena",
      name: "Serena",
      node,
    },
    RIVAL_STARTERS,
  );

/**
 * Trovato et Tierno se battent ensemble sur la Route 7 : une fiche pour deux, les Pokémon de Trovato d'abord, et une
 * seule prime, donnée par le dernier battu.
 */
const route7Duo = partyTrainer(companion("Trevor", "Trovato", "Kalos_Route_7", "kalos-route-7-1"));
const ROUTE_7_FRIENDS: readonly AdventureTrainer[] = [
  { ...route7Duo, team: route7Duo.team.slice(0, 2), reward: 0 },
  {
    ...route7Duo,
    id: "kalos-tierno-route-7-1",
    classId: "tierno",
    name: "Tierno",
    team: route7Duo.team.slice(2),
  },
];

const leader = (page: string, person: string, name: string, node: string): AdventureTrainer =>
  partyTrainer({
    page,
    person,
    id: `leader-${person.toLowerCase()}`,
    kind: "gym-leader",
    classId: "leader",
    name,
    node,
  });

const LEAGUE = { page: "Pokémon_League_(Kalos)", node: "pokemon-league", site: "kalos-elite-four" };
const member = (person: string, name: string): AdventureTrainer =>
  partyTrainer({
    ...LEAGUE,
    person,
    id: `kalos-elite-four-${person.toLowerCase()}`,
    kind: "elite-four",
    classId: "elite-four",
    name,
  });

const LABS = { page: "Lysandre_Labs", node: "lumiose-city", site: "lysandre-labs" };
const HEADQUARTERS = {
  page: "Team_Flare_Secret_HQ",
  node: "geosenge-town",
  site: "flare-hq",
};
/** Lysandre et les scientifiques de la Team Flare. */
const flare = (
  place: { readonly page: string; readonly node: string; readonly site: string },
  person: string,
  name: string,
  rank = 0,
): AdventureTrainer =>
  partyTrainer({
    ...place,
    person,
    rank,
    id: `kalos-${person.toLowerCase()}-${place.site}${rank === 0 ? "" : `-${rank + 1}`}`,
    kind: "rocket",
    classId: person.toLowerCase(),
    name,
  });

const { trainers, leftOut } = placeTrainers({
  routes: Array.from({ length: 22 }, (_, index) => `Kalos_Route_${index + 1}`),
  routeName: /^Kalos_Route_(\d+)$/,
  places: TRAINER_PLACES,
  reasons: LEFT_OUT,
});

/** Les combats de la trame, dans l'ordre du jeu. */
const STORY_TRAINERS: readonly AdventureTrainer[] = [
  // Dans le jeu, à Quarellis, où les amis se retrouvent.
  ...starterTrainers(
    companion("Shauna", "Sannah", "Aquacorde_Town", "vaniville-town"),
    SHAUNA_STARTERS,
  ),
  leader("Santalune_Gym", "Viola", "Violette", "santalune-city"),
  partyTrainer(companion("Sycamore", "Prof. Platane", "Professor_Sycamore", "lumiose-city")),
  partyTrainer(companion("Tierno", "Tierno", "Kalos_Route_5", "kalos-route-5-1")),
  ...ROUTE_7_FRIENDS,
  leader("Cyllage_Gym", "Grant", "Lino", "cyllage-city"),
  partyTrainer(companion("Korrina", "Cornélia", "Geosenge_Town", "geosenge-town")),
  ...serena(2, "tower-of-mastery"),
  leader("Shalour_Gym", "Korrina", "Cornélia", "shalour-city"),
  partyTrainer(companion("Korrina", "Cornélia", "Tower_of_Mastery", "tower-of-mastery")),
  ...serena(3, "coumarine-city"),
  leader("Coumarine_Gym", "Ramos", "Amaro", "coumarine-city"),
  flare(
    { page: "Kalos_Power_Plant", node: "kalos-power-plant", site: "power-plant-flare" },
    "Aliana",
    "Ancolie",
  ),
  leader("Lumiose_Gym", "Clemont", "Lem", "lumiose-city"),
  ...serena(4, "kalos-route-14-1"),
  leader("Laverre_Gym", "Valerie", "Valériane", "laverre-city"),
  flare({ page: "Frost_Cavern", node: "frost-cavern", site: "frost-flare" }, "Mable", "Myosotis"),
  ...serena(6, "anistar-city"),
  leader("Anistar_Gym", "Olympia", "Astera", "anistar-city"),
  flare(LABS, "Lysandre", "Lysandre"),
  flare(LABS, "Aliana", "Ancolie"),
  flare(LABS, "Celosia", "Cyane"),
  flare(LABS, "Bryony", "Brasénie"),
  flare(LABS, "Mable", "Myosotis"),
  flare(LABS, "Xerosic", "Xanthin"),
  flare(HEADQUARTERS, "Lysandre", "Lysandre"),
  flare(HEADQUARTERS, "Lysandre", "Lysandre", 1),
  partyTrainer(companion("Sycamore", "Prof. Platane", "Couriway_Town", "couriway-town")),
  ...starterTrainers(
    companion("Shauna", "Sannah", "Kalos_Route_19", "kalos-route-19-1"),
    SHAUNA_STARTERS,
  ),
  partyTrainer(companion("Tierno", "Tierno", "Kalos_Route_19", "kalos-route-19-1")),
  partyTrainer(companion("Trevor", "Trovato", "Kalos_Route_19", "kalos-route-19-1")),
  leader("Snowbelle_Gym", "Wulfric", "Urup", "snowbelle-city"),
  ...serena(8, "victory-road-south"),
  member("Malva", "Malva"),
  member("Siebold", "Narcisse"),
  member("Wikstrom", "Thyméo"),
  member("Drasna", "Dracéna"),
  member("Diantha", "Dianthéa"),
  partyTrainer(companion("AZ", "A.Z.", "AZ", "lumiose-city")),
  ...serena(9, "kiloude-city"),
];

writeRegion({
  region: "Kalos",
  encounters: buildEncounters(
    kalosMap,
    ENCOUNTER_SOURCES,
    (route) => `kalos-route-${route}`,
    drawsOf,
  ),
  encounterNotes: [
    "Rencontres sauvages de Kalos (herbe, fleurs, grottes et eau), version X. Source : PokeAPI (CSV), relevé du 2026-12-25.",
    "Le poids est en %.",
  ],
  trainers: [...trainers, ...STORY_TRAINERS],
  trainerNotes: [
    "Dresseurs de Kalos, version X. Source : Bulbapedia, relevé du 2026-12-25 : équipes, niveaux et primes.",
  ],
  nameSource: "Bulbapedia",
  leftOut,
  leftOutReasons: LEFT_OUT,
});
reportReplaced();
