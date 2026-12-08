import type { PokemonDefinition } from "@pokemon-tactic/core";
import { PokemonType } from "@pokemon-tactic/core";

/**
 * Les personnages humains de l'Aventure (plan 255) : leur sprite de grille (`trainer-<sprite>` dans
 * `sprites.bin`) et leur portrait (`trainer-portraits.png`). Une classe de dresseur de route pointe
 * vers un personnage générique.
 */
export interface TrainerCharacter {
  readonly id: string;
  /** Sprite de grille ; absent du paquet → repli sur `red` au chargement. */
  readonly sprite: string;
  readonly portrait: string;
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
  swimmer: { id: "swimmer", sprite: "gamin", portrait: "youngster" },
} as const satisfies Readonly<Record<string, TrainerCharacter>>;

const CHARACTERS_BY_ID: ReadonlyMap<string, TrainerCharacter> = new Map(
  Object.entries(TRAINER_CHARACTERS),
);

/** Personnage d'un dresseur de la campagne, par classe (`leader` et `rival` ont le leur). */
export function trainerCharacterFor(classId: string, trainerId: string): TrainerCharacter {
  if (classId === "leader") {
    return trainerId.includes("misty") ? TRAINER_CHARACTERS.misty : TRAINER_CHARACTERS.brock;
  }
  return CHARACTERS_BY_ID.get(classId) ?? TRAINER_CHARACTERS.youngster;
}

export const TRAINER_DEFINITION_PREFIX = "trainer-";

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
