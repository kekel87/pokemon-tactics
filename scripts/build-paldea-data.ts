/**
 * Écrit les rencontres sauvages et les dresseurs de Paldea (plan 333), version Écarlate :
 * `packages/data/src/adventure/paldea-encounters.ts` et `paldea-trainers.ts`.
 *
 * Source (hors git) : le relevé de `fetch-paldea-sources`. PokeAPI n'a pas les rencontres de Paldea : elles viennent
 * des pages de Bulbapedia, comme les équipes, les niveaux et les primes.
 *
 * Usage : pnpm build-paldea-data --sources <dossier du relevé>
 */
import type { AdventureTrainer } from "../packages/data/src/adventure/adventure-trainer.js";
import { paldeaMap } from "../packages/data/src/adventure/paldea-map.js";
import {
  buildEncounters,
  type Draw,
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
import { PALDEA_AREAS } from "./world-map-paldea.js";

const room = (name: string): string[] => roomsOf(paldeaMap, name);

/** Le nom d'une zone (`south-one`, `asado-desert`) → sa page de Bulbapedia. */
function pageOf(area: string): string {
  const words = area.split("-").map((word) => `${word[0]?.toUpperCase()}${word.slice(1)}`);
  const [side = "", number = ""] = words;
  return /^(?:south|west|east|north)-/.test(area)
    ? `${side}_Province_(Area_${number})`
    : words.join("_");
}
const AREA_PAGES = new Map(
  Object.entries(PALDEA_AREAS).map(([area, route]) => [route, pageOf(area)]),
);

const ENCOUNTER_SOURCES: Readonly<Record<string, EncounterSource>> = {
  ...each<EncounterSource>(room("alfornada-cavern"), ["grass", "Alfornada_Cavern"]),
  ...each<EncounterSource>(room("tagtree-thicket"), ["grass", "Tagtree_Thicket"]),
  "inlet-grotto": ["grass", "Inlet_Grotto"],
};

/** Les pages des zones, dont les étapes portent le numéro de `PALDEA_AREAS`. */
const areaRooms = (area: keyof typeof PALDEA_AREAS): Placement =>
  rooms(
    ...paldeaMap.nodes
      .filter((node) => "area" in node && node.area === area)
      .map((node) => node.id),
  );

/** Voir `placeTrainers`. */
const TRAINER_PLACES: Readonly<Record<string, Placement>> = {
  ...Object.fromEntries(
    (Object.keys(PALDEA_AREAS) as (keyof typeof PALDEA_AREAS)[])
      .filter((area) => area !== "area-zero" && area !== "poco-path")
      .map((area) => [pageOf(area), areaRooms(area)]),
  ),
  Alfornada_Cavern: rooms(...room("alfornada-cavern")),
  Tagtree_Thicket: rooms(...room("tagtree-thicket")),
  Cortondo_Gym: rooms("cortondo"),
  Levincia_Gym: rooms("levincia"),
  Cascarrafa_Gym: rooms("porto-marinada"),
  Mesagoza: site("mesagoza", "academy-gate"),
  Medali_Gym: rooms("medali"),
  Montenevera_Gym: rooms("montenevera"),
  Alfornada_Gym: rooms("alfornada"),
};

/** Les pages dont les dresseurs ne sont pas repris, et pourquoi (plan 333). */
const LEFT_OUT: Readonly<Record<string, string>> = {
  "Pokémon_League_(Paldea)": "des combats du parvis, après l'histoire",
};

/**
 * Classe → la nôtre (`trainer-characters.ts`), puis son nom français au masculin et au féminin, d'après la page de
 * chaque classe sur Bulbapedia (relevé du 2026-12-25). À Paldea, montagnardes, artistes, cuisinières et musiciennes sont
 * toutes des femmes.
 */
const CLASSES: TrainerClasses = {
  Artist: ["artist", "Peintre"],
  Backpacker: ["backpacker", "Randonneur"],
  "Black Belt": ["black-belt", "Karatéka"],
  Cabbie: ["cabbie", "Chauffeur de Taxi"],
  Cook: ["chef", "Cuisinière"],
  Courier: ["postman", "Livreur"],
  "Dragon Tamer": ["dragon-tamer", "Dracologue"],
  "Gym Trainer": ["gym-trainer", "Dresseur d'Arène", "Dresseuse d'Arène"],
  Hiker: ["backpacker-galar", "Montagnarde"],
  Janitor: ["janitor", "Nettoyeur"],
  Model: ["model", "Top Model"],
  Musician: ["musician", "Musicienne"],
  "Office Worker": ["office-worker", "Employé", "Employée"],
  "Poké Maniac": ["pokemaniac", "Pokémaniac"],
  Scientist: ["scientist", "Scientifique"],
  Student: ["school-kid", "Étudiant", "Étudiante", "schoolgirl"],
  Waiter: ["waiter", "Serveur"],
  Waitress: ["waitress", "Serveuse"],
  Worker: ["worker", "Ouvrier"],
  Youngster: ["youngster", "Gamin"],
};

const { pageDraws, partyTrainer, starterTrainers, placeTrainers, trialFight, reportReplaced } =
  openWikiRegion({
    region: "paldea",
    map: paldeaMap,
    version: "40",
    methods: { grass: [], surf: [] },
    otherGame: /^(?!.*game=9)/,
    partyGame: /\| *game *= *S[cV]/,
    classes: CLASSES,
    grunts: {
      names: { "Team Star Grunt": "Sbire de la Team Star" },
      team: "star",
      classId: "star-grunt",
    },
  });

/** Menzi a le starter faible contre celui du joueur. */
const NEMONA_STARTERS = {
  sprigatito: ["quaxly", "quaxwell", "quaquaval"],
  fuecoco: ["sprigatito", "floragato", "meowscarada"],
  quaxly: ["fuecoco", "crocalor", "skeledirge"],
};
/** Le `rank`-ième groupe de trois fiches de sa page : une par starter. */
const nemona = (battle: number, node: string): AdventureTrainer[] =>
  starterTrainers(
    {
      page: "Nemona",
      person: "Nemona",
      rank: battle * 3,
      id: `paldea-nemona-${battle + 1}`,
      kind: "rival",
      classId: "nemona",
      name: "Menzi",
      node,
    },
    NEMONA_STARTERS,
  );
/** Clavel a le starter qui reste. */
const CLAVELL_STARTERS = {
  sprigatito: ["fuecoco", "crocalor", "skeledirge"],
  fuecoco: ["quaxly", "quaxwell", "quaquaval"],
  quaxly: ["sprigatito", "floragato", "meowscarada"],
};

/** Quelqu'un qui se bat seul, avec ses propres répliques (`leader.<id>`). */
const person = (
  id: string,
  classId: string,
  name: string,
  card: Pick<PartyTrainer, "page" | "person" | "rank">,
  node: string,
  site: string,
): AdventureTrainer =>
  partyTrainer({ ...card, id: `paldea-${id}`, kind: "elite-four", classId, name, node, site });
const card = (name: string, rank = 0) => ({ page: name, person: name, rank });

/** Le Conseil 4 et la Maître, dans l'ordre du jeu ; Okuba y revient avec son équipe de type Vol. */
const league = (name: string, french: string, rank = 0): AdventureTrainer =>
  person(
    `elite-four-${name.toLowerCase()}`,
    "elite-four",
    french,
    card(name, rank),
    "paldea-league",
    "paldea-elite-four",
  );

type Team = AdventureTrainer["team"];
const pokemon = (...team: readonly (readonly [species: string, level: number])[]): Team =>
  team.map(([species, level]) => ({ species, level }));

/** Des Pokémon sans dresseur, dans un lieu de la trame. */
const wildFight = (id: string, name: string, node: string, site: string, team: Team) =>
  trialFight({ page: "", id: `paldea-${id}`, name, node, site }, team);

/**
 * Un Pokémon dominant (Bulbapedia, « Titan Pokémon ») se bat deux fois : tel quel, puis avec deux fois plus de PV
 * une fois l'épice mangée. Deux crans dans chaque défense font le même effet.
 */
function titan(
  id: string,
  node: string,
  [first, second = first]: readonly (readonly [species: string, name: string, level: number])[],
): AdventureTrainer[] {
  if (first === undefined || second === undefined) {
    throw new Error(`dominant sans Pokémon : ${id}`);
  }
  const site = `titan-${id}`;
  return [
    wildFight(`${site}-1`, first[1], node, site, pokemon([first[0], first[2]])),
    {
      ...wildFight(`${site}-2`, second[1], node, site, pokemon([second[0], second[2]])),
      classId: "titan",
      boosts: { defense: 2, spDefense: 2 },
    },
  ];
}

/** Ce que rapporte un sbire de la Team Star, par niveau : 988 pour le niveau 19, 1300 pour le 25. */
const GRUNT_PRIZE_PER_LEVEL = 52;
/** Une base de la Team Star : deux sbires, puis le boss, sans sa Starmobile. */
const starBase = (
  squad: string,
  node: string,
  grunts: readonly Team[],
  boss: string,
  name: string,
): AdventureTrainer[] => {
  const site = `star-${squad}`;
  return [
    ...grunts.map((team, index): AdventureTrainer => {
      const id = `${site}-grunt-${index + 1}`;
      return {
        ...wildFight(id, "Sbire de la Team Star", node, site, team),
        kind: "rocket",
        classId: "star-grunt",
        reward: Math.max(...team.map(({ level }) => level)) * GRUNT_PRIZE_PER_LEVEL,
      };
    }),
    withoutStarmobile({
      ...person(`star-${boss.toLowerCase()}`, boss.toLowerCase(), name, card(boss), node, site),
      kind: "rocket",
    }),
  ];
};
/** Le dernier Vrombotor de chaque boss est la Starmobile, un véhicule : il n'est pas repris. */
const withoutStarmobile = (trainer: AdventureTrainer): AdventureTrainer => {
  const last = trainer.team.at(-1);
  if (last?.species !== "revavroom") {
    throw new Error(`Starmobile introuvable : ${trainer.name}`);
  }
  return { ...trainer, team: trainer.team.slice(0, -1) };
};

const leader = (person: string, name: string, node: string): AdventureTrainer =>
  partyTrainer({
    page: person,
    person,
    id: `leader-${person.toLowerCase()}`,
    kind: "gym-leader",
    classId: "leader",
    name,
    node,
  });

const { trainers, leftOut } = placeTrainers({
  routes: [],
  routeName: /^$/,
  places: TRAINER_PLACES,
  reasons: LEFT_OUT,
});

/** Les combats de la trame, dans l'ordre du jeu. */
const STORY_TRAINERS: readonly AdventureTrainer[] = [
  ...nemona(0, "cabo-poco"),
  partyTrainer({
    ...card("Arven"),
    id: "paldea-arven-lighthouse",
    kind: "rival",
    classId: "arven",
    name: "Pepper",
    node: "poco-path-2",
  }),
  ...nemona(1, "south-one-3"),
  leader("Katy", "Éra", "cortondo"),
  leader("Brassius", "Colza", "artazon"),
  leader("Iono", "Mashynn", "levincia"),
  leader("Kofu", "Kombu", "cascarrafa"),
  leader("Larry", "Okuba", "medali"),
  leader("Ryme", "Laïm", "montenevera"),
  leader("Tulip", "Tully", "alfornada"),
  leader("Grusha", "Grusha", "glaseado-gym"),
  ...nemona(2, "mesagoza"),
  ...nemona(3, "medali"),
  ...nemona(4, "alfornada"),
  // Craparoi n'est pas dans le jeu : Crabagarre, un crabe de la même zone, prend sa place.
  ...titan("cliff", "south-three-5", [["crabrawler", "Crabagarre", 16]]),
  ...titan("sky", "west-one-2", [["bombirdier", "Lestombaile", 20]]),
  ...titan("steel", "east-three-3", [["orthworm", "Ferdeter", 29]]),
  ...titan("quake", "asado-desert-3", [["great-tusk", "Fort-Ivoire", 45]]),
  ...titan("dragon", "casseroya-lake-6", [
    ["dondozo", "Oyacata", 56],
    ["tatsugiri", "Nigirigon", 57],
  ]),
  person("arven-herbs", "arven", "Pepper", card("Arven", 6), "poco-path-2", "titan-finale"),
  // Le premier sbire de chaque base est celui qui en garde l'entrée dans le jeu, le second vient de la zone.
  ...starBase(
    "segin",
    "west-one-4",
    [pokemon(["murkrow", 19]), pokemon(["sableye", 18], ["pawniard", 19])],
    "Giacomo",
    "Brome",
  ),
  ...starBase(
    "schedar",
    "east-one-2",
    [pokemon(["houndour", 25]), pokemon(["oricorio", 24], ["litleo", 25])],
    "Mela",
    "Meloco",
  ),
  ...starBase(
    "tsih",
    "tagtree-thicket-2",
    [pokemon(["gulpin", 30], ["shroodle", 31]), pokemon(["foongus", 30], ["clodsire", 31])],
    "Atticus",
    "Erio",
  ),
  ...starBase(
    "ruchbah",
    "north-three-3",
    [pokemon(["morgrem", 48], ["hattrem", 49]), pokemon(["dedenne", 48], ["floette", 49])],
    "Ortega",
    "Ortiga",
  ),
  ...starBase(
    "caph",
    "north-two-2",
    [pokemon(["croagunk", 54], ["primeape", 55]), pokemon(["hawlucha", 54], ["heracross", 54])],
    "Eri",
    "Nèflie",
  ),
  ...starterTrainers(
    {
      ...card("Clavell"),
      id: "paldea-clavell",
      kind: "rival",
      classId: "clavell",
      name: "Clavel",
      node: "mesagoza",
      site: "star-finale",
    },
    CLAVELL_STARTERS,
  ),
  person("penny", "penny", "Pania", card("Penny"), "mesagoza", "star-finale"),
  league("Rika", "Cayenn"),
  league("Poppy", "Popi"),
  league("Larry", "Okuba", 1),
  league("Hassel", "Hassa"),
  league("Geeta", "Alisma"),
  ...nemona(5, "mesagoza"),
  // Les Pokémon du passé que le jeu a, aux niveaux de la zone.
  wildFight(
    "area-zero-station",
    "Hurle-Queue",
    "area-zero-2",
    "area-zero-station",
    pokemon(["scream-tail", 58], ["great-tusk", 58]),
  ),
  wildFight(
    "zero-lab-door",
    "Flotte-Mèche",
    "area-zero-3",
    "zero-lab-door",
    pokemon(["flutter-mane", 60], ["slither-wing", 60], ["sandy-shocks", 60]),
  ),
  person(
    "olim",
    "sada-ai",
    "Prof. Olim",
    { page: "Professor_Sada", person: "AI Sada" },
    "area-zero-3",
    "zero-lab",
  ),
  // Les adversaires du premier tournoi, dans l'ordre du jeu  ; Élige, sans portrait, est écartée.
  ...[
    person("tournament-arven", "arven", "Pepper", card("Arven", 8), "mesagoza", "academy-ace"),
    person(
      "tournament-jacq",
      "jacq",
      "Prof. Jacq",
      { page: "Academy_Ace_Tournament", person: "Jacq" },
      "mesagoza",
      "academy-ace",
    ),
    person(
      "tournament-geeta",
      "geeta",
      "Alisma",
      { page: "Academy_Ace_Tournament", person: "Geeta" },
      "mesagoza",
      "academy-ace",
    ),
  ],
];

/** Charbambin est partout à moins de 1 %, sous le seuil des tables : il y garde 1 %, ou il ne s'attraperait jamais. */
function keepCharcadet(draws: readonly Draw[]): Draw[] {
  const total = draws.reduce((sum, draw) => sum + draw.weight, 0);
  return draws.map((draw) =>
    draw.species === "charcadet" ? { ...draw, weight: Math.max(draw.weight, total / 100) } : draw,
  );
}

writeRegion({
  region: "Paldea",
  encounters: buildEncounters(
    paldeaMap,
    ENCOUNTER_SOURCES,
    (route) => AREA_PAGES.get(route) ?? "",
    (page, medium) => keepCharcadet(pageDraws(page, medium)),
  ),
  encounterNotes: [
    "Rencontres sauvages de Paldea (à terre et sur l'eau), version Écarlate. Source : Bulbapedia, relevé du 2026-12-25.",
    "Le poids est en %.",
  ],
  trainers: [...trainers, ...STORY_TRAINERS],
  trainerNotes: [
    "Dresseurs de Paldea, version Écarlate. Source : Bulbapedia, relevé du 2026-12-25 : équipes, niveaux et primes.",
  ],
  nameSource: "Bulbapedia",
  leftOut,
  leftOutReasons: LEFT_OUT,
});
reportReplaced();
