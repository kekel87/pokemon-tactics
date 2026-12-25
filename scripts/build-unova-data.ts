/**
 * Écrit les rencontres sauvages et les dresseurs d'Unys (plan 329), version Noir :
 * `packages/data/src/adventure/unova-encounters.ts` et `unova-trainers.ts`.
 *
 * Source (hors git) : le relevé de `fetch-unova-sources`. Espèces, niveaux et primes viennent des pages ; un lieu
 * range ses dresseurs dans l'ordre où sa page les donne, faute de leur position dans le jeu.
 *
 * Usage : pnpm build-unova-data --sources <dossier du relevé>
 */
import type { AdventureTrainer } from "../packages/data/src/adventure/adventure-trainer.js";
import { unovaMap } from "../packages/data/src/adventure/unova-map.js";
import {
  buildEncounters,
  type EncounterSource,
  type Placement,
  site,
  writeRegion,
} from "./region-data.js";
import { each, openWikiRegion, rooms, roomsOf, type TrainerClasses } from "./wiki-region-data.js";

const ENCOUNTER_SOURCES: Readonly<Record<string, EncounterSource>> = {
  dreamyard: ["grass", "dreamyard"],
  "wellspring-cave": ["grass", "wellspring-cave"],
  "pinwheel-forest-east": ["grass", "pinwheel-forest/outside"],
  "pinwheel-forest-2": ["grass", "pinwheel-forest/inside"],
  "pinwheel-forest-west": ["grass", "pinwheel-forest/inside"],
  "desert-resort": ["grass", "desert-resort"],
  "relic-castle": ["grass", "relic-castle"],
  "lostlorn-forest": ["grass", "lostlorn-forest"],
  "cold-storage": ["grass", "cold-storage"],
  ...each<EncounterSource>(roomsOf(unovaMap, "chargestone-cave"), ["grass", "chargestone-cave"]),
  "mistralton-cave": ["grass", "mistralton-cave"],
  "celestial-tower": ["grass", "celestial-tower"],
  ...each<EncounterSource>(roomsOf(unovaMap, "twist-mountain"), ["grass", "twist-mountain"]),
  "dragonspiral-tower": ["grass", "dragonspiral-tower"],
  "moor-of-icirrus": ["grass", "moor-of-icirrus"],
  "challengers-cave": ["grass", "challengers-cave"],
  ...each<EncounterSource>(roomsOf(unovaMap, "victory-road"), ["grass", "unova-victory-road"]),
  "giant-chasm": ["grass", "giant-chasm"],
  "abundant-shrine": ["grass", "abundant-shrine"],
  "undella-bay": ["surf", "undella-bay"],
};

/**
 * Page de Bulbapedia → étapes qui se partagent ses dresseurs. `page#partie` : ceux d'un de ses intertitres ;
 * `page@plasma` : les sbires de la Team Plasma. Les autres routes suivent leur numéro.
 */
const TRAINER_PLACES: Readonly<Record<string, Placement>> = {
  Unova_Route_1: rooms("unova-route-17-1"),
  "Dreamyard@plasma": site("dreamyard", "dreamyard-plasma"),
  Dreamyard: rooms("dreamyard"),
  Striaton_Gym: rooms("striaton-city"),
  "Wellspring_Cave@plasma": site("wellspring-cave", "wellspring-plasma"),
  Nacrene_Gym: rooms("nacrene-city"),
  "Pinwheel_Forest#Outer area": rooms("pinwheel-forest-east"),
  "Pinwheel_Forest@plasma": site("pinwheel-forest-west", "pinwheel-plasma"),
  Pinwheel_Forest: rooms("pinwheel-forest-2", "pinwheel-forest-west"),
  "Castelia_City@plasma": site("castelia-city", "castelia-plasma"),
  "Castelia_City#47F": site("castelia-city", "battle-company"),
  "Castelia_City#55F": site("castelia-city", "battle-company"),
  Castelia_City: site("castelia-city", "castelia-dancers"),
  Castelia_Gym: rooms("castelia-city"),
  "Liberty_Garden@plasma": site("liberty-garden", "liberty-plasma"),
  Desert_Resort: rooms("desert-resort"),
  "Relic_Castle@plasma": site("relic-castle", "relic-plasma"),
  Relic_Castle: rooms("relic-castle"),
  "Nimbasa_City@plasma": site("nimbasa-city", "nimbasa-plasma"),
  Nimbasa_Gym: rooms("nimbasa-city"),
  "Cold_Storage@plasma": site("cold-storage", "cold-storage-plasma"),
  Cold_Storage: rooms("cold-storage"),
  Driftveil_Gym: rooms("driftveil-city"),
  "Chargestone_Cave#1F": rooms("chargestone-cave-south"),
  Chargestone_Cave: rooms("chargestone-cave-2", "chargestone-cave-3", "chargestone-cave-north"),
  Mistralton_Cave: rooms("mistralton-cave"),
  Mistralton_Gym: rooms("mistralton-city"),
  Celestial_Tower: rooms("celestial-tower"),
  Twist_Mountain: rooms(...roomsOf(unovaMap, "twist-mountain")),
  "Dragonspiral_Tower@plasma": site("dragonspiral-tower", "dragonspiral-plasma"),
  Dragonspiral_Tower: rooms("dragonspiral-tower"),
  Moor_of_Icirrus: rooms("moor-of-icirrus"),
  Icirrus_Gym: rooms("icirrus-city"),
  Tubeline_Bridge: rooms("unova-route-9-1"),
  "Challenger's_Cave": rooms("challengers-cave"),
  Opelucid_Gym: rooms("opelucid-city"),
  Village_Bridge: rooms("unova-route-11-3"),
  Undella_Bay: rooms("undella-bay"),
  Abundant_Shrine: rooms("abundant-shrine"),
  Marvelous_Bridge: rooms("unova-route-15-2"),
  P2_Laboratory: rooms("p2-laboratory"),
};

const DAILY = "des dresseurs qui changent chaque jour";
const TRADE = "un combat après un échange";
/** Les pages ou parties dont les dresseurs ne sont pas repris, et pourquoi (plan 329). */
const LEFT_OUT: Readonly<Record<string, string>> = {
  "Unova_Route_3#Requires Surf": "bien plus fort que la route, derrière l'eau",
  "Dreamyard#Basement": "niveaux 63 à 65, après la Ligue",
  "Wellspring_Cave#B1F": "niveau 35, derrière l'eau",
  "Relic_Castle#Lowest floor": "niveau 64, après la Ligue",
  Black_City: "des dresseurs qui changent avec les habitants",
  Nimbasa_City: DAILY,
  Undella_Town: DAILY,
  Opelucid_City: "la Maison des Combats, facultative",
  Nacrene_City: TRADE,
  Driftveil_City: TRADE,
  "Chargestone_Cave#After defeating Ghetsis": "après la Ligue",
};

/**
 * Classe → la nôtre (`trainer-characters.ts`), puis son nom français au masculin et au féminin : celui de Noir et Blanc
 * d'après la page de chaque classe sur Poképédia (relevé du 2026-12-25). Une Topdresseuse n'y a pas encore de nom à elle.
 */
const CLASSES: TrainerClasses = {
  "Ace Trainer": ["cooltrainer", "Topdresseur"],
  Artist: ["artist", "Peintre"],
  Backers: ["young-couple", "Supporters"],
  Backpacker: ["backpacker", "Randonneur", "Randonneuse"],
  Baker: ["waitress", "Boulangère"],
  "Battle Girl": ["battle-girl", "Combattante"],
  Biker: ["biker", "Motard"],
  "Black Belt": ["black-belt", "Karatéka"],
  "Clerk ♂": ["unova-clerk", "Employé"],
  "Clerk ♀": ["unova-clerk", "Employée"],
  Cyclist: ["cyclist", "Cycliste"],
  Dancer: ["dancer", "Danseur"],
  Doctor: ["scientist", "Infirmier"],
  Fisherman: ["fisherman", "Pêcheur"],
  Gentleman: ["gentleman", "Gentleman"],
  Harlequin: ["harlequin", "Arlequin"],
  Hiker: ["hiker", "Montagnard"],
  Hooligans: ["roughneck", "Loubards"],
  Janitor: ["worker", "Nettoyeur"],
  Lady: ["lady", "Mademoiselle"],
  Lass: ["lass", "Fillette"],
  Musician: ["guitarist", "Musicien"],
  Nurse: ["nurse-trainer", "Infirmière"],
  "Nursery Aide": ["nursery-aide", "Maîtresse"],
  "Parasol Lady": ["parasol-lady", "Sœur Parasol"],
  Pilot: ["pilot", "Pilote"],
  Pokéfan: ["pokefan", "Pokéfan"],
  "Pokémon Breeder": ["pokemon-breeder", "Éleveur", "Éleveuse"],
  "Pokémon Ranger": ["pokemon-ranger", "Pokémon Ranger"],
  Policeman: ["policeman", "Agent"],
  Preschooler: ["preschooler", "Petit", "Petite"],
  Psychic: ["psychic", "Kinésiste"],
  "Rich Boy": ["rich-boy", "Richard"],
  Roughneck: ["roughneck", "Loubard"],
  "School Kid": ["school-kid", "Élève"],
  Scientist: ["scientist", "Scientifique"],
  Socialite: ["socialite", "Mondaine"],
  Swimmer: ["swimmer", "Nageur", "Nageuse"],
  Twins: ["twins", "Jumelles"],
  Veteran: ["veteran", "Vénérable"],
  Waiter: ["waiter", "Serveur"],
  Waitress: ["waitress", "Serveuse"],
  Worker: ["worker", "Ouvrier"],
  Youngster: ["youngster", "Gamin"],
};

const { drawsOf, partyTrainer, starterTrainers, placeTrainers, reportReplaced } = openWikiRegion({
  region: "unova",
  map: unovaMap,
  version: "17",
  methods: { grass: ["1"], surf: ["5"] },
  otherGame: /^[^|]*(?:B2W2|Black 2|White 2)/,
  partyGame: /\| *game *= *(?:BW|Bl)\s/,
  classes: CLASSES,
  grunts: {
    className: "Team Plasma Grunt",
    team: "plasma",
    classId: "plasma-grunt",
    name: "Sbire Plasma",
  },
});

const SNIVY = ["snivy", "servine", "serperior"];
const TEPIG = ["tepig", "pignite", "emboar"];
const OSHAWOTT = ["oshawott", "dewott", "samurott"];
/** Bianca a le starter faible contre celui du joueur, Tcheren le plus fort. */
const FRIEND_STARTERS = {
  Bianca: { snivy: OSHAWOTT, tepig: SNIVY, oshawott: TEPIG },
  Cheren: { snivy: TEPIG, tepig: OSHAWOTT, oshawott: SNIVY },
} as const;

/** Un combat de Bianca ou Tcheren ; `rank`, la première de ses trois fiches. */
function friend(
  person: keyof typeof FRIEND_STARTERS,
  page: string,
  place: string,
  node: string,
  rank = 0,
): AdventureTrainer[] {
  const classId = person.toLowerCase();
  return starterTrainers(
    {
      page,
      person,
      rank,
      id: `unova-${classId}-${place}`,
      kind: "rival",
      classId,
      name: person === "Bianca" ? "Bianca" : "Tcheren",
      node,
    },
    FRIEND_STARTERS[person],
  );
}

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

const LEAGUE = { node: "pokemon-league", site: "unova-elite-four" } as const;
const member = (
  page: string,
  person: string,
  name: string,
  place: { readonly node: string; readonly site: string } = LEAGUE,
): AdventureTrainer =>
  partyTrainer({
    ...place,
    page,
    person,
    id: `unova-elite-four-${person.toLowerCase()}`,
    kind: "elite-four",
    classId: "elite-four",
    name,
  });

const teamPlasmaN = (page: string, node: string): AdventureTrainer =>
  partyTrainer({
    page,
    person: "N",
    id: `unova-n-${node}`,
    kind: "rival",
    classId: "n",
    name: "N",
    node,
  });

/** Les combats de la trame, dans l'ordre du jeu. */
const STORY_TRAINERS: readonly AdventureTrainer[] = [
  ...friend("Bianca", "Nuvema_Town", "nuvema", "nuvema-town"),
  ...friend("Cheren", "Nuvema_Town", "nuvema", "nuvema-town"),
  teamPlasmaN("Accumula_Town", "accumula-town"),
  ...friend("Bianca", "Unova_Route_2", "route-2", "unova-route-2-3"),
  ...friend("Cheren", "Striaton_City", "striaton", "striaton-city"),
  leader("Striaton_Gym", "Cilan", "Rachid", "striaton-city"),
  leader("Striaton_Gym", "Chili", "Armando", "striaton-city"),
  leader("Striaton_Gym", "Cress", "Noa", "striaton-city"),
  ...friend("Cheren", "Unova_Route_3", "route-3", "unova-route-3-2"),
  teamPlasmaN("Nacrene_City", "nacrene-city"),
  leader("Nacrene_Gym", "Lenora", "Aloé", "nacrene-city"),
  ...friend("Bianca", "Castelia_City", "route-4", "unova-route-4-1"),
  leader("Castelia_Gym", "Burgh", "Artie", "castelia-city"),
  ...friend("Cheren", "Unova_Route_4", "route-4", "unova-route-4-3"),
  teamPlasmaN("Nimbasa_City", "nimbasa-city"),
  leader("Nimbasa_Gym", "Elesa", "Inezia", "nimbasa-city"),
  ...friend("Cheren", "Unova_Route_5", "route-5", "unova-route-5-1"),
  leader("Driftveil_Gym", "Clay", "Bardane", "driftveil-city"),
  ...friend("Bianca", "Driftveil_City", "route-6", "unova-route-6-1"),
  teamPlasmaN("Chargestone_Cave", "chargestone-cave-north"),
  leader("Mistralton_Gym", "Skyla", "Carolina", "mistralton-city"),
  ...friend("Cheren", "Twist_Mountain", "twist-mountain", "twist-mountain-west"),
  leader("Icirrus_Gym", "Brycen", "Zhu", "icirrus-city"),
  ...friend("Bianca", "Unova_Route_8", "route-8", "unova-route-8-3"),
  leader("Opelucid_Gym", "Drayden", "Watson", "opelucid-city"),
  ...friend("Cheren", "Unova_Route_10", "route-10", "unova-route-10-1"),
  member("Pokémon_League_(Unova)", "Shauntal", "Anis"),
  member("Pokémon_League_(Unova)", "Marshal", "Kunz"),
  member("Pokémon_League_(Unova)", "Grimsley", "Pieris"),
  member("Pokémon_League_(Unova)", "Caitlin", "Percila"),
  member("N's_Castle", "N", "N"),
  member("N's_Castle", "Ghetsis", "Ghetis"),
  member("Alder", "Alder", "Goyah", { node: "pokemon-league", site: "unova-alder-rematch" }),
  member("Undella_Town", "Cynthia", "Cynthia", {
    node: "undella-town",
    site: "unova-cynthia-villa",
  }),
  ...friend("Bianca", "Nuvema_Town", "hall-of-fame", "nuvema-town", 3),
];

const { trainers, leftOut } = placeTrainers({
  routes: Array.from({ length: 18 }, (_, index) => `Unova_Route_${index + 1}`),
  routeName: /^Unova_Route_(\d+)$/,
  places: TRAINER_PLACES,
  reasons: LEFT_OUT,
});

writeRegion({
  region: "Unova",
  encounters: buildEncounters(
    unovaMap,
    ENCOUNTER_SOURCES,
    (route) => `unova-route-${route}`,
    drawsOf,
  ),
  encounterNotes: [
    "Rencontres sauvages d'Unys (herbe, grottes et eau), version Noir. Source : PokeAPI (CSV), relevé du 2026-12-25.",
    "Le poids est en %.",
  ],
  trainers: [...trainers, ...STORY_TRAINERS],
  trainerNotes: [
    "Dresseurs d'Unys, version Noir. Source : Bulbapedia, relevé du 2026-12-25 : équipes, niveaux et primes.",
  ],
  nameSource: "Bulbapedia",
  leftOut,
  leftOutReasons: LEFT_OUT,
});
reportReplaced();
