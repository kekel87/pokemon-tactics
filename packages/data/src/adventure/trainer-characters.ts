import type { PokemonDefinition } from "@pokemon-tactic/core";
import { PokemonType } from "@pokemon-tactic/core";

/**
 * Les personnages humains de l'Aventure (plan 255) : leur sprite de grille (`trainer-<sprite>` dans
 * `sprites-base.bin`) et leur portrait (`trainer-portraits.png`). Une classe de dresseur de route pointe
 * vers un personnage générique.
 */
export interface TrainerCharacter {
  readonly id: string;
  /** Sprite de grille ; absent du paquet → repli sur `red` au chargement. */
  readonly sprite: string;
  readonly portrait: string;
  /** Deux personnes sous un même nom (les Jumelles) : le verbe s'accorde. */
  readonly plural?: true;
}

export const TRAINER_CHARACTERS = {
  player: { id: "player", sprite: "red", portrait: "red" },
  oak: { id: "oak", sprite: "red", portrait: "oak" },
  mom: { id: "mom", sprite: "red", portrait: "mom" },
  nurse: { id: "nurse", sprite: "red", portrait: "nurse" },
  clerk: { id: "clerk", sprite: "red", portrait: "clerk" },
  rival: { id: "rival", sprite: "blue", portrait: "blue" },
  brock: { id: "brock", sprite: "pierre", portrait: "brock" },
  misty: { id: "misty", sprite: "ondine", portrait: "misty" },
  giovanni: { id: "giovanni", sprite: "sbire-rocket", portrait: "giovanni" },
  "rocket-grunt": { id: "rocket-grunt", sprite: "sbire-rocket", portrait: "rocket-grunt" },
  youngster: { id: "youngster", sprite: "gamin", portrait: "youngster" },
  lass: { id: "lass", sprite: "fillette", portrait: "lass" },
  "bug-catcher": { id: "bug-catcher", sprite: "scout", portrait: "bug-catcher" },
  hiker: { id: "hiker", sprite: "montagnard", portrait: "hiker" },
  camper: { id: "camper", sprite: "campeur", portrait: "camper" },
  picnicker: { id: "picnicker", sprite: "fillette", portrait: "picnicker" },
  "super-nerd": { id: "super-nerd", sprite: "gamin", portrait: "super-nerd" },
  swimmer: { id: "swimmer", sprite: "gamin", portrait: "swimmer" },
  // Champions, Conseil et personnages de la suite de Kanto (plan 259). Sans sprite de grille à eux,
  // ils empruntent celui d'un personnage proche (à faire par `/dresseur`, voir le plan).
  "lt-surge": { id: "lt-surge", sprite: "major-bob", portrait: "lt-surge" },
  erika: { id: "erika", sprite: "erika", portrait: "erika" },
  koga: { id: "koga", sprite: "gamin", portrait: "koga" },
  sabrina: { id: "sabrina", sprite: "morgane", portrait: "sabrina" },
  blaine: { id: "blaine", sprite: "montagnard", portrait: "blaine" },
  lorelei: { id: "lorelei", sprite: "fillette", portrait: "lorelei" },
  bruno: { id: "bruno", sprite: "montagnard", portrait: "bruno" },
  agatha: { id: "agatha", sprite: "fillette", portrait: "agatha" },
  lance: { id: "lance", sprite: "gamin", portrait: "lance" },
  bill: { id: "bill", sprite: "gamin", portrait: "bill" },
  "mr-fuji": { id: "mr-fuji", sprite: "gamin", portrait: "mr-fuji" },
  captain: { id: "captain", sprite: "montagnard", portrait: "captain" },
  channeler: { id: "channeler", sprite: "fillette", portrait: "channeler" },
  biker: { id: "biker", sprite: "gamin", portrait: "biker" },
  "bird-keeper": { id: "bird-keeper", sprite: "gamin", portrait: "bird-keeper" },
  fisherman: { id: "fisherman", sprite: "montagnard", portrait: "fisherman" },
  "cue-ball": { id: "cue-ball", sprite: "montagnard", portrait: "cue-ball" },
  cooltrainer: { id: "cooltrainer", sprite: "gamin", portrait: "cooltrainer" },
  gamer: { id: "gamer", sprite: "montagnard", portrait: "gamer" },
  juggler: { id: "juggler", sprite: "gamin", portrait: "juggler" },
  beauty: { id: "beauty", sprite: "fillette", portrait: "beauty" },
  tamer: { id: "tamer", sprite: "montagnard", portrait: "tamer" },
  burglar: { id: "burglar", sprite: "gamin", portrait: "burglar" },
  sailor: { id: "sailor", sprite: "montagnard", portrait: "sailor" },
  psychic: { id: "psychic", sprite: "gamin", portrait: "psychic" },
  pokemaniac: { id: "pokemaniac", sprite: "gamin", portrait: "pokemaniac" },
  engineer: { id: "engineer", sprite: "montagnard", portrait: "engineer" },
  "black-belt": { id: "black-belt", sprite: "montagnard", portrait: "black-belt" },
  scientist: { id: "scientist", sprite: "gamin", portrait: "scientist" },
  rocker: { id: "rocker", sprite: "gamin", portrait: "rocker" },
  gentleman: { id: "gentleman", sprite: "gamin", portrait: "gentleman" },
  // Johto (plan 322) : sprites empruntés à un personnage proche, en attendant les leurs.
  silver: { id: "silver", sprite: "blue", portrait: "silver" },
  falkner: { id: "falkner", sprite: "gamin", portrait: "falkner" },
  bugsy: { id: "bugsy", sprite: "scout", portrait: "bugsy" },
  whitney: { id: "whitney", sprite: "fillette", portrait: "whitney" },
  morty: { id: "morty", sprite: "gamin", portrait: "morty" },
  chuck: { id: "chuck", sprite: "montagnard", portrait: "chuck" },
  jasmine: { id: "jasmine", sprite: "fillette", portrait: "jasmine" },
  pryce: { id: "pryce", sprite: "montagnard", portrait: "pryce" },
  clair: { id: "clair", sprite: "fillette", portrait: "clair" },
  will: { id: "will", sprite: "gamin", portrait: "will" },
  karen: { id: "karen", sprite: "fillette", portrait: "karen" },
  proton: { id: "proton", sprite: "sbire-rocket", portrait: "proton" },
  petrel: { id: "petrel", sprite: "sbire-rocket", portrait: "petrel" },
  ariana: { id: "ariana", sprite: "sbire-rocket", portrait: "ariana" },
  archer: { id: "archer", sprite: "sbire-rocket", portrait: "archer" },
  sage: { id: "sage", sprite: "montagnard", portrait: "sage" },
  "kimono-girl": { id: "kimono-girl", sprite: "fillette", portrait: "kimono-girl" },
  firebreather: { id: "firebreather", sprite: "montagnard", portrait: "firebreather" },
  "school-kid": { id: "school-kid", sprite: "gamin", portrait: "school-kid" },
  pokefan: { id: "pokefan", sprite: "montagnard", portrait: "pokefan" },
  twins: { id: "twins", sprite: "fillette", portrait: "twins", plural: true },
  boarder: { id: "boarder", sprite: "gamin", portrait: "boarder" },
  skier: { id: "skier", sprite: "fillette", portrait: "skier" },
  policeman: { id: "policeman", sprite: "montagnard", portrait: "policeman" },
  // Hoenn (plan 326) : mêmes emprunts.
  may: { id: "may", sprite: "fillette", portrait: "may" },
  wally: { id: "wally", sprite: "gamin", portrait: "wally" },
  roxanne: { id: "roxanne", sprite: "fillette", portrait: "roxanne" },
  brawly: { id: "brawly", sprite: "gamin", portrait: "brawly" },
  wattson: { id: "wattson", sprite: "montagnard", portrait: "wattson" },
  flannery: { id: "flannery", sprite: "fillette", portrait: "flannery" },
  norman: { id: "norman", sprite: "gamin", portrait: "norman" },
  winona: { id: "winona", sprite: "fillette", portrait: "winona" },
  "tate-and-liza": {
    id: "tate-and-liza",
    sprite: "fillette",
    portrait: "tate-and-liza",
    plural: true,
  },
  juan: { id: "juan", sprite: "gamin", portrait: "juan" },
  sidney: { id: "sidney", sprite: "gamin", portrait: "sidney" },
  phoebe: { id: "phoebe", sprite: "fillette", portrait: "phoebe" },
  glacia: { id: "glacia", sprite: "fillette", portrait: "glacia" },
  drake: { id: "drake", sprite: "montagnard", portrait: "drake" },
  steven: { id: "steven", sprite: "gamin", portrait: "steven" },
  wallace: { id: "wallace", sprite: "gamin", portrait: "wallace" },
  "aqua-grunt": { id: "aqua-grunt", sprite: "sbire-rocket", portrait: "aqua-grunt" },
  "magma-grunt": { id: "magma-grunt", sprite: "sbire-rocket", portrait: "magma-grunt" },
  matt: { id: "matt", sprite: "sbire-rocket", portrait: "matt" },
  shelly: { id: "shelly", sprite: "sbire-rocket", portrait: "shelly" },
  archie: { id: "archie", sprite: "sbire-rocket", portrait: "archie" },
  tabitha: { id: "tabitha", sprite: "sbire-rocket", portrait: "tabitha" },
  courtney: { id: "courtney", sprite: "sbire-rocket", portrait: "courtney" },
  maxie: { id: "maxie", sprite: "sbire-rocket", portrait: "maxie" },
  "aroma-lady": { id: "aroma-lady", sprite: "fillette", portrait: "aroma-lady" },
  "battle-girl": { id: "battle-girl", sprite: "fillette", portrait: "battle-girl" },
  "bug-maniac": { id: "bug-maniac", sprite: "scout", portrait: "bug-maniac" },
  collector: { id: "collector", sprite: "gamin", portrait: "collector" },
  "dragon-tamer": { id: "dragon-tamer", sprite: "gamin", portrait: "dragon-tamer" },
  expert: { id: "expert", sprite: "montagnard", portrait: "expert" },
  guitarist: { id: "guitarist", sprite: "gamin", portrait: "guitarist" },
  "hex-maniac": { id: "hex-maniac", sprite: "fillette", portrait: "hex-maniac" },
  interviewers: { id: "interviewers", sprite: "gamin", portrait: "interviewers", plural: true },
  kindler: { id: "kindler", sprite: "montagnard", portrait: "kindler" },
  lady: { id: "lady", sprite: "fillette", portrait: "lady" },
  "ninja-boy": { id: "ninja-boy", sprite: "scout", portrait: "ninja-boy" },
  "old-couple": { id: "old-couple", sprite: "montagnard", portrait: "old-couple", plural: true },
  "parasol-lady": { id: "parasol-lady", sprite: "fillette", portrait: "parasol-lady" },
  "pokemon-breeder": { id: "pokemon-breeder", sprite: "fillette", portrait: "pokemon-breeder" },
  "pokemon-ranger": { id: "pokemon-ranger", sprite: "campeur", portrait: "pokemon-ranger" },
  "rich-boy": { id: "rich-boy", sprite: "gamin", portrait: "rich-boy" },
  "ruin-maniac": { id: "ruin-maniac", sprite: "montagnard", portrait: "ruin-maniac" },
  "sis-and-bro": { id: "sis-and-bro", sprite: "fillette", portrait: "sis-and-bro", plural: true },
  "sr-and-jr": { id: "sr-and-jr", sprite: "fillette", portrait: "sr-and-jr", plural: true },
  triathlete: { id: "triathlete", sprite: "gamin", portrait: "triathlete" },
  tuber: { id: "tuber", sprite: "gamin", portrait: "tuber" },
  winstrate: { id: "winstrate", sprite: "fillette", portrait: "winstrate" },
  "young-couple": { id: "young-couple", sprite: "gamin", portrait: "young-couple", plural: true },
  // Sinnoh (plan 328) : mêmes emprunts.
  barry: { id: "barry", sprite: "blue", portrait: "barry" },
  roark: { id: "roark", sprite: "gamin", portrait: "roark" },
  gardenia: { id: "gardenia", sprite: "fillette", portrait: "gardenia" },
  fantina: { id: "fantina", sprite: "fillette", portrait: "fantina" },
  maylene: { id: "maylene", sprite: "fillette", portrait: "maylene" },
  wake: { id: "wake", sprite: "montagnard", portrait: "wake" },
  byron: { id: "byron", sprite: "montagnard", portrait: "byron" },
  candice: { id: "candice", sprite: "fillette", portrait: "candice" },
  volkner: { id: "volkner", sprite: "gamin", portrait: "volkner" },
  aaron: { id: "aaron", sprite: "gamin", portrait: "aaron" },
  bertha: { id: "bertha", sprite: "fillette", portrait: "bertha" },
  flint: { id: "flint", sprite: "montagnard", portrait: "flint" },
  lucian: { id: "lucian", sprite: "gamin", portrait: "lucian" },
  cynthia: { id: "cynthia", sprite: "fillette", portrait: "cynthia" },
  "galactic-grunt": { id: "galactic-grunt", sprite: "sbire-rocket", portrait: "galactic-grunt" },
  mars: { id: "mars", sprite: "sbire-rocket", portrait: "mars" },
  jupiter: { id: "jupiter", sprite: "sbire-rocket", portrait: "jupiter" },
  saturn: { id: "saturn", sprite: "sbire-rocket", portrait: "saturn" },
  cyrus: { id: "cyrus", sprite: "sbire-rocket", portrait: "cyrus" },
  artist: { id: "artist", sprite: "montagnard", portrait: "artist" },
  "belle-and-pa": {
    id: "belle-and-pa",
    sprite: "montagnard",
    portrait: "belle-and-pa",
    plural: true,
  },
  cowgirl: { id: "cowgirl", sprite: "fillette", portrait: "cowgirl" },
  cyclist: { id: "cyclist", sprite: "gamin", portrait: "cyclist" },
  "double-team": { id: "double-team", sprite: "gamin", portrait: "double-team", plural: true },
  jogger: { id: "jogger", sprite: "gamin", portrait: "jogger" },
  maid: { id: "maid", sprite: "fillette", portrait: "maid" },
  "poke-kid": { id: "poke-kid", sprite: "fillette", portrait: "poke-kid" },
  rancher: { id: "rancher", sprite: "montagnard", portrait: "rancher" },
  roughneck: { id: "roughneck", sprite: "montagnard", portrait: "roughneck" },
  socialite: { id: "socialite", sprite: "fillette", portrait: "socialite" },
  veteran: { id: "veteran", sprite: "montagnard", portrait: "veteran" },
  waitress: { id: "waitress", sprite: "fillette", portrait: "waitress" },
  worker: { id: "worker", sprite: "montagnard", portrait: "worker" },
  // Unys (plan 329) : mêmes emprunts.
  bianca: { id: "bianca", sprite: "fillette", portrait: "bianca" },
  cheren: { id: "cheren", sprite: "blue", portrait: "cheren" },
  n: { id: "n", sprite: "gamin", portrait: "n" },
  ghetsis: { id: "ghetsis", sprite: "montagnard", portrait: "ghetsis" },
  cilan: { id: "cilan", sprite: "gamin", portrait: "cilan" },
  chili: { id: "chili", sprite: "gamin", portrait: "chili" },
  cress: { id: "cress", sprite: "gamin", portrait: "cress" },
  lenora: { id: "lenora", sprite: "fillette", portrait: "lenora" },
  burgh: { id: "burgh", sprite: "gamin", portrait: "burgh" },
  elesa: { id: "elesa", sprite: "fillette", portrait: "elesa" },
  clay: { id: "clay", sprite: "montagnard", portrait: "clay" },
  skyla: { id: "skyla", sprite: "fillette", portrait: "skyla" },
  brycen: { id: "brycen", sprite: "montagnard", portrait: "brycen" },
  drayden: { id: "drayden", sprite: "montagnard", portrait: "drayden" },
  alder: { id: "alder", sprite: "montagnard", portrait: "alder" },
  shauntal: { id: "shauntal", sprite: "fillette", portrait: "shauntal" },
  marshal: { id: "marshal", sprite: "montagnard", portrait: "marshal" },
  grimsley: { id: "grimsley", sprite: "gamin", portrait: "grimsley" },
  caitlin: { id: "caitlin", sprite: "fillette", portrait: "caitlin" },
  "plasma-grunt": { id: "plasma-grunt", sprite: "sbire-rocket", portrait: "plasma-grunt" },
  backpacker: { id: "backpacker", sprite: "campeur", portrait: "backpacker" },
  dancer: { id: "dancer", sprite: "gamin", portrait: "dancer" },
  harlequin: { id: "harlequin", sprite: "gamin", portrait: "harlequin" },
  "nurse-trainer": { id: "nurse-trainer", sprite: "fillette", portrait: "nurse-trainer" },
  "nursery-aide": { id: "nursery-aide", sprite: "fillette", portrait: "nursery-aide" },
  pilot: { id: "pilot", sprite: "montagnard", portrait: "pilot" },
  preschooler: { id: "preschooler", sprite: "scout", portrait: "preschooler" },
  "unova-clerk": { id: "unova-clerk", sprite: "gamin", portrait: "unova-clerk" },
  waiter: { id: "waiter", sprite: "gamin", portrait: "waiter" },
  sycamore: { id: "sycamore", sprite: "gamin", portrait: "sycamore" },
  serena: { id: "serena", sprite: "fillette", portrait: "serena" },
  shauna: { id: "shauna", sprite: "fillette", portrait: "shauna" },
  tierno: { id: "tierno", sprite: "gamin", portrait: "tierno" },
  trevor: { id: "trevor", sprite: "gamin", portrait: "trevor" },
  lysandre: { id: "lysandre", sprite: "sbire-rocket", portrait: "lysandre" },
  korrina: { id: "korrina", sprite: "fillette", portrait: "korrina" },
  viola: { id: "viola", sprite: "fillette", portrait: "viola" },
  grant: { id: "grant", sprite: "gamin", portrait: "grant" },
  ramos: { id: "ramos", sprite: "montagnard", portrait: "ramos" },
  clemont: { id: "clemont", sprite: "gamin", portrait: "clemont" },
  valerie: { id: "valerie", sprite: "fillette", portrait: "valerie" },
  olympia: { id: "olympia", sprite: "fillette", portrait: "olympia" },
  wulfric: { id: "wulfric", sprite: "montagnard", portrait: "wulfric" },
  malva: { id: "malva", sprite: "fillette", portrait: "malva" },
  siebold: { id: "siebold", sprite: "gamin", portrait: "siebold" },
  wikstrom: { id: "wikstrom", sprite: "montagnard", portrait: "wikstrom" },
  drasna: { id: "drasna", sprite: "fillette", portrait: "drasna" },
  diantha: { id: "diantha", sprite: "fillette", portrait: "diantha" },
  az: { id: "az", sprite: "montagnard", portrait: "az" },
  bryony: { id: "bryony", sprite: "sbire-rocket", portrait: "bryony" },
  mable: { id: "mable", sprite: "sbire-rocket", portrait: "mable" },
  xerosic: { id: "xerosic", sprite: "sbire-rocket", portrait: "xerosic" },
  butler: { id: "butler", sprite: "gamin", portrait: "butler" },
  chef: { id: "chef", sprite: "gamin", portrait: "chef" },
  "fairy-tale-girl": { id: "fairy-tale-girl", sprite: "fillette", portrait: "fairy-tale-girl" },
  "furisode-girl": { id: "furisode-girl", sprite: "fillette", portrait: "furisode-girl" },
  garcon: { id: "garcon", sprite: "gamin", portrait: "garcon" },
  gardener: { id: "gardener", sprite: "montagnard", portrait: "gardener" },
  owner: { id: "owner", sprite: "montagnard", portrait: "owner" },
  punk: { id: "punk", sprite: "gamin", portrait: "punk" },
  "punk-girl": { id: "punk-girl", sprite: "fillette", portrait: "punk-girl" },
  "rising-star": { id: "rising-star", sprite: "scout", portrait: "rising-star" },
  "roller-skater": { id: "roller-skater", sprite: "gamin", portrait: "roller-skater" },
  schoolgirl: { id: "schoolgirl", sprite: "fillette", portrait: "schoolgirl" },
  "sky-trainer": { id: "sky-trainer", sprite: "gamin", portrait: "sky-trainer" },
  tourist: { id: "tourist", sprite: "gamin", portrait: "tourist" },
  "flare-grunt": { id: "flare-grunt", sprite: "sbire-rocket", portrait: "flare-grunt" },
  // Showdown n'a ni Ancolie ni Cyane : la tenue de la Team Flare.
  aliana: { id: "aliana", sprite: "sbire-rocket", portrait: "flare-grunt" },
  celosia: { id: "celosia", sprite: "sbire-rocket", portrait: "flare-grunt" },
  // Showdown n'a pas de Détective : le portrait du gentleman.
  detective: { id: "detective", sprite: "gamin", portrait: "gentleman" },
} as const satisfies Readonly<Record<string, TrainerCharacter>>;

const CHARACTERS_BY_ID: ReadonlyMap<string, TrainerCharacter> = new Map(
  Object.entries(TRAINER_CHARACTERS),
);

/** Champions et Conseil des 4 : le personnage se lit dans l'id (`leader-misty`, `elite-four-lance`). */
const PERSON_PREFIXES = [
  "leader-",
  "elite-four-",
  "johto-elite-four-",
  "hoenn-elite-four-",
  "sinnoh-elite-four-",
  "unova-elite-four-",
  "kalos-elite-four-",
] as const;

/** La personne derrière un champion ou un membre du Conseil (`leader-misty` → `misty`), sinon `null`. */
export function personIdOf(trainerId: string): string | null {
  const prefix = PERSON_PREFIXES.find((entry) => trainerId.startsWith(entry));
  return prefix === undefined ? null : trainerId.slice(prefix.length);
}

/** Personnage d'un dresseur de la campagne, par classe ; champions et Conseil par leur id. */
export function trainerCharacterFor(classId: string, trainerId: string): TrainerCharacter {
  const person = CHARACTERS_BY_ID.get(personIdOf(trainerId) ?? "");
  return person ?? CHARACTERS_BY_ID.get(classId) ?? TRAINER_CHARACTERS.youngster;
}

export const TRAINER_DEFINITION_PREFIX = "trainer-";
/** Le portrait propre d'un dresseur engagé (`portrait:koga`), quand son sprite est emprunté. */
export const TRAINER_PORTRAIT_PREFIX = "portrait:";

/**
 * Le dresseur sur la grille est un `PokemonInstance` (voie (b) de `idee-dresseur-unite-sur-le-terrain`),
 * donc il lui faut une définition : type Normal, sans talent ni capacité, bases de la relecture
 * game-designer du plan 255 (PV 60, Déf 50, Déf. Spé 50, Vit 60).
 */
export function trainerDefinition(sprite: string): PokemonDefinition {
  return {
    id: `${TRAINER_DEFINITION_PREFIX}${sprite}`,
    name: sprite,
    types: [PokemonType.Normal],
    baseStats: { hp: 60, attack: 30, defense: 50, spAttack: 30, spDefense: 50, speed: 60 },
    weight: 60,
    movepool: [],
    // Pas de symbole ♂/♀ à côté du nom du dresseur.
    genderRatio: "genderless",
  };
}

/** Une définition par sprite de personnage connu, pour le registre du combat. */
export function allTrainerDefinitions(): PokemonDefinition[] {
  const sprites = new Set(Object.values(TRAINER_CHARACTERS).map((character) => character.sprite));
  return [...sprites].map(trainerDefinition);
}
