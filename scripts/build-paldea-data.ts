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
  Student: ["school-kid", "Étudiant", "Étudiante"],
  Waiter: ["waiter", "Serveur"],
  Waitress: ["waitress", "Serveuse"],
  Worker: ["worker", "Ouvrier"],
  Youngster: ["youngster", "Gamin"],
};

const { pageDraws, partyTrainer, starterTrainers, placeTrainers, reportReplaced } = openWikiRegion({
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
const arven = (rank: number, node: string, id: string): AdventureTrainer =>
  partyTrainer({
    page: "Arven",
    person: "Arven",
    rank,
    id: `paldea-arven-${id}`,
    kind: "rival",
    classId: "arven",
    name: "Pepper",
    node,
  } satisfies PartyTrainer);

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
  arven(0, "poco-path-2", "lighthouse"),
  ...nemona(1, "south-one-3"),
  leader("Katy", "Éra", "cortondo"),
  leader("Brassius", "Colza", "artazon"),
  leader("Iono", "Mashynn", "levincia"),
  leader("Kofu", "Kombu", "cascarrafa"),
  leader("Larry", "Okuba", "medali"),
  leader("Ryme", "Laïm", "montenevera"),
  leader("Tulip", "Tully", "alfornada"),
  leader("Grusha", "Grusha", "glaseado-gym"),
];

writeRegion({
  region: "Paldea",
  encounters: buildEncounters(
    paldeaMap,
    ENCOUNTER_SOURCES,
    (route) => AREA_PAGES.get(route) ?? "",
    pageDraws,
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
