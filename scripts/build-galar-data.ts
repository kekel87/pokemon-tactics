/**
 * Écrit les rencontres sauvages et les dresseurs de Galar (plan 332), version Épée :
 * `packages/data/src/adventure/galar-encounters.ts` et `galar-trainers.ts`.
 *
 * Source (hors git) : le relevé de `fetch-galar-sources`. Espèces, niveaux et primes viennent des pages.
 *
 * Usage : pnpm build-galar-data --sources <dossier du relevé>
 */
import type { AdventureTrainer } from "../packages/data/src/adventure/adventure-trainer.js";
import { galarMap } from "../packages/data/src/adventure/galar-map.js";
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

const room = (name: string): string[] => roomsOf(galarMap, name);

/** Les lieux des Terres Sauvages et des abords, sous leur nom de PokeAPI. */
const WILD_PLACES = [
  "rolling-fields",
  "west-lake-axewell",
  "dappled-grove",
  "watchtower-ruins",
  "south-lake-miloch",
  "motostoke-outskirts",
  "motostoke-riverbank",
  "bridge-field",
  "stony-wilderness",
  "hammerlocke-hills",
  "dusty-bowl",
  "lake-of-outrage",
];

const ENCOUNTER_SOURCES: Readonly<Record<string, EncounterSource>> = {
  ...Object.fromEntries(WILD_PLACES.map((place) => [place, ["grass", place] as const])),
  ...each<EncounterSource>(room("galar-mine"), ["grass", "galar-mine"]),
  ...each<EncounterSource>(room("galar-mine-no-2"), ["grass", "galar-mine-no-2"]),
  ...each<EncounterSource>(room("glimwood-tangle"), ["grass", "glimwood-tangle"]),
  "slumbering-weald": ["grass", "slumbering-weald/main"],
  // L'autre rive du lac s'atteint bien plus tard.
  ...each<EncounterSource>(
    ["galar-route-2-1", "galar-route-2-2", "galar-route-2-3", "galar-route-2-4"],
    ["grass", "galar-route-2/main"],
  ),
  "galar-route-8-3": ["grass", "galar-route-8/steamdrift-way"],
  "galar-route-8-4": ["grass", "galar-route-8/steamdrift-way"],
  ...each<EncounterSource>(
    ["galar-route-9-4", "galar-route-9-5", "galar-route-9-6"],
    ["surf", "galar-route-9/circhester-bay"],
  ),
  "galar-route-9-7": ["grass", "galar-route-9/outer-spikemuth"],
};

const BAY = ["galar-route-9-4", "galar-route-9-5", "galar-route-9-6"];

/** Voir `placeTrainers`. */
const TRAINER_PLACES: Readonly<Record<string, Placement>> = {
  Galar_Mine: rooms(...room("galar-mine")),
  Turffield_Stadium: rooms("turffield"),
  Hulbury_Stadium: rooms("hulbury"),
  "Galar_Mine_No._2": rooms(...room("galar-mine-no-2")),
  Motostoke_Outskirts: rooms("motostoke-outskirts"),
  "Motostoke@yell": site("motostoke", "budew-inn"),
  Motostoke_Stadium: rooms("motostoke"),
  "Stow-on-Side_Stadium": rooms("stow-on-side"),
  Glimwood_Tangle: rooms(...room("glimwood-tangle")),
  Ballonlea_Stadium: rooms("ballonlea"),
  "Galar_Route_8#Steamdrift Way": rooms("galar-route-8-3", "galar-route-8-4"),
  Circhester_Stadium: rooms("circhester"),
  "Galar_Route_9#After upgrading": rooms(...BAY),
  "Galar_Route_9#Outer Spikemuth": rooms("galar-route-9-7"),
  Galar_Route_9: rooms("galar-route-9-1", "galar-route-9-2", "galar-route-9-3"),
  "Spikemuth@yell": site("spikemuth", "spikemuth-yell"),
  Spikemuth: site("spikemuth", "spikemuth-yell"),
  Hammerlocke_Stadium: rooms("hammerlocke"),
  "Rose_Tower@macro-cosmos": site("rose-tower", "rose-tower"),
};

/** Les pages dont les dresseurs ne sont pas repris, et pourquoi (plan 332). */
const LEFT_OUT: Readonly<Record<string, string>> = {
  Hammerlocke: "une énigme, avec un Pokémon de niveau 2",
  Ballonlea: "un combat facultatif de la ville",
  "Galar_Route_7#After reaching Spikemuth": "bien plus fort que la route à la première visite",
  Wyndon: "le jeu de piste avec Éric, et l'employé aux Motisma",
};

/**
 * Classe → la nôtre (`trainer-characters.ts`), puis son nom français au masculin et au féminin : celui d'Épée et
 * Bouclier d'après la page de chaque classe sur Bulbapedia (relevé du 2026-12-25). Randonneuses, danseuses et pêcheuses : à Galar, ce sont toutes des femmes.
 */
const CLASSES: TrainerClasses = {
  Artist: ["artist", "Artiste"],
  Backpacker: ["backpacker-galar", "Randonneuse"],
  Beauty: ["beauty", "Canon"],
  "Black Belt": ["black-belt", "Karatéka"],
  Cabbie: ["cabbie", "Chauffeur de Taxi"],
  Colleagues: ["office-worker", "Collègues de Bureau"],
  Cook: ["chef", "Cuisinier"],
  Dancer: ["dancer-galar", "Danseuse"],
  "Daring Couple": ["young-couple", "Intrépides"],
  Doctor: ["doctor", "Docteur", "Docteure"],
  Fisher: ["fisher-galar", "Pêcheuse"],
  Gentleman: ["gentleman", "Gentleman"],
  "Gym Trainer": ["gym-trainer", "Dresseur d'Arène", "Dresseuse d'Arène"],
  Hiker: ["hiker", "Montagnard"],
  Interviewers: ["interviewers", "Journalistes"],
  Lass: ["lass", "Fillette"],
  Madame: ["socialite", "Mondaine"],
  "Medical Team": ["doctor", "Médecins"],
  Model: ["model", "Top Model"],
  "Music Crew": ["musician", "Artistes de Rue"],
  Musician: ["musician", "Musicien"],
  "New Schoolboy": ["school-kid", "Élève"],
  "Office Worker": ["office-worker", "Employé", "Employée"],
  "Poké Kid": ["poke-kid", "Poké Enfant"],
  "Pokémon Breeder": ["pokemon-breeder", "Éleveur", "Éleveuse"],
  "Police Officer": ["police-officer", "Policier"],
  Postman: ["postman", "Facteur"],
  "Rail Staff": ["rail-staff", "Cheminot"],
  Schoolgirl: ["schoolgirl", "Écolière"],
  Swimmer: ["swimmer", "Nageur", "Nageuse"],
  Worker: ["worker", "Ouvrier", "Ouvrière"],
  Youngster: ["youngster", "Gamin"],
};

const { drawsOf, partyTrainer, starterTrainers, placeTrainers, reportReplaced } = openWikiRegion({
  region: "galar",
  map: galarMap,
  version: "33",
  // Hautes herbes et Pokémon visibles, à terre puis sur l'eau.
  methods: { grass: ["1", "38"], surf: ["39"] },
  otherGame: /^(?!.*game=8)/,
  otherPart: /Pokémon Shield|Rematch|Sordward and Shielbert/,
  partyGame: /\| *game *= *Sw/,
  classes: CLASSES,
  grunts: {
    names: { "Team Yell Grunt": "Sbire de la Team Yell" },
    team: "yell",
    classId: "yell-grunt",
  },
  otherGrunts: {
    names: { "Macro Cosmos's": "Employé de Macro Cosmos" },
    team: "macro-cosmos",
    classId: "macro-cosmos-grunt",
  },
  wildForms: true,
  standIns: { "mr-rime": "mr-mime-galar" },
  // Une fois Maître, toutes les Terres Sauvages passent au niveau 60 : la région garde ceux de la première visite.
  wildLevelLimit: 60,
});

const GROOKEY = ["grookey", "thwackey", "rillaboom"];
const SCORBUNNY = ["scorbunny", "raboot", "cinderace"];
const SOBBLE = ["sobble", "drizzile", "inteleon"];
/** Nabil a le starter faible contre celui du joueur, Tarak celui qui le bat. */
const HOP_STARTERS = { grookey: SOBBLE, scorbunny: GROOKEY, sobble: SCORBUNNY };
const LEON_STARTERS = { grookey: SCORBUNNY, scorbunny: SOBBLE, sobble: GROOKEY };

/** Un combat d'un rival à une étape du chemin, ou dans le lieu à étapes `site`. */
const rival = (
  person: string,
  name: string,
  page: string,
  node: string,
  more: Partial<PartyTrainer> = {},
): PartyTrainer => ({
  page,
  person,
  id: `galar-${person.toLowerCase()}-${more.site ?? node.replace(/^galar-/, "")}`,
  kind: "rival",
  classId: person.toLowerCase(),
  name,
  node,
  ...more,
});
const hop = (page: string, node: string, more: Partial<PartyTrainer> = {}): AdventureTrainer[] =>
  starterTrainers(rival("Hop", "Nabil", page, node, more), HOP_STARTERS);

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

const CUP = { page: "Wyndon_Stadium", node: "wyndon" };
/** Un adversaire du tournoi des champions. */
const finalist = (person: string, name: string): AdventureTrainer =>
  partyTrainer({
    ...CUP,
    person,
    site: "galar-finals",
    id: `galar-elite-four-${person.toLowerCase()}`,
    kind: "elite-four",
    classId: "elite-four",
    name,
  });

/** Le Président, sa vice-présidente et les frères : des adversaires de lieu à étapes. */
const villain = (
  person: string,
  name: string,
  page: string,
  node: string,
  siteId: string,
): AdventureTrainer =>
  partyTrainer({
    page,
    person,
    node,
    site: siteId,
    id: `galar-${person.toLowerCase()}-${siteId}`,
    kind: "rocket",
    classId: person.toLowerCase(),
    name,
  });

const { trainers, leftOut } = placeTrainers({
  routes: Array.from({ length: 10 }, (_, index) => `Galar_Route_${index + 1}`).filter(
    (page) => page !== "Galar_Route_1",
  ),
  routeName: /^Galar_Route_(\d+)$/,
  places: TRAINER_PLACES,
  reasons: LEFT_OUT,
});

/** Les combats de la trame, dans l'ordre du jeu. */
const STORY_TRAINERS: readonly AdventureTrainer[] = [
  ...hop("Postwick", "postwick"),
  ...hop("Galar_Route_2", "galar-route-2-4"),
  ...hop("Motostoke", "motostoke"),
  partyTrainer(rival("Bede", "Travis", "Galar_Mine", "galar-mine-north")),
  leader("Turffield_Stadium", "Milo", "Percy", "turffield"),
  ...hop("Galar_Route_5", "galar-route-5-4"),
  leader("Hulbury_Stadium", "Nessa", "Donna", "hulbury"),
  partyTrainer(rival("Bede", "Travis", "Galar_Mine_No._2", "galar-mine-no-2-south")),
  partyTrainer(rival("Marnie", "Rosemary", "Motostoke", "motostoke")),
  leader("Motostoke_Stadium", "Kabu", "Kabu", "motostoke"),
  ...hop("Stow-on-Side", "stow-on-side"),
  leader("Stow-on-Side_Stadium", "Bea", "Faïza", "stow-on-side"),
  partyTrainer(rival("Bede", "Travis", "Stow-on-Side", "stow-on-side")),
  leader("Ballonlea_Stadium", "Opal", "Sally", "ballonlea"),
  ...hop("Galar_Route_7", "galar-route-7-3"),
  leader("Circhester_Stadium", "Gordie", "Chaz", "circhester"),
  ...hop("Circhester", "circhester"),
  partyTrainer(rival("Marnie", "Rosemary", "Galar_Route_9", "galar-route-9-7")),
  leader("Spikemuth", "Piers", "Peterson", "spikemuth"),
  leader("Hammerlocke_Stadium", "Raihan", "Roy", "hammerlocke"),
  partyTrainer(rival("Marnie", "Rosemary", CUP.page, CUP.node, { site: "galar-semifinals" })),
  ...hop(CUP.page, CUP.node, { site: "galar-semifinals" }),
  villain("Oleana", "Liv", "Rose_Tower", "rose-tower", "rose-tower"),
  partyTrainer(rival("Bede", "Travis", CUP.page, CUP.node, { site: "galar-finals" })),
  finalist("Nessa", "Donna"),
  finalist("Bea", "Faïza"),
  finalist("Raihan", "Roy"),
  villain("Rose", "Shehroz", "Energy_Plant", "hammerlocke", "energy-plant"),
  ...starterTrainers(
    {
      ...CUP,
      person: "Leon",
      site: "galar-champion",
      id: "galar-champion-leon",
      kind: "champion",
      classId: "leon",
      name: "Tarak",
    },
    LEON_STARTERS,
  ),
  ...hop("Slumbering_Weald", "slumbering-weald"),
  villain("Sordward", "Jean-Fleuret", "Slumbering_Weald", "slumbering-weald", "weald-brothers"),
  villain("Sordward", "Jean-Fleuret", "Energy_Plant", "hammerlocke", "energy-plant-brothers"),
];

writeRegion({
  region: "Galar",
  encounters: buildEncounters(
    galarMap,
    ENCOUNTER_SOURCES,
    (route) => `galar-route-${route}`,
    drawsOf,
  ),
  encounterNotes: [
    "Rencontres sauvages de Galar (hautes herbes, Pokémon visibles et eau), version Épée. Source : PokeAPI (CSV), relevé du 2026-12-25.",
    "Le poids est en %.",
  ],
  trainers: [...trainers, ...STORY_TRAINERS],
  trainerNotes: [
    "Dresseurs de Galar, version Épée. Source : Bulbapedia, relevé du 2026-12-25 : équipes, niveaux et primes.",
  ],
  nameSource: "Bulbapedia",
  leftOut,
  leftOutReasons: LEFT_OUT,
});
reportReplaced();
