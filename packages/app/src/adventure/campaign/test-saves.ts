import { AdventureItemId } from "@pokemon-tactic/core";
import { KANTO_TRAINERS, LEVEL_EVOLUTIONS } from "@pokemon-tactic/data";
import {
  BADGE_OF_LEADER,
  Flag,
  gymLineup,
  rivalAt,
  type Starter,
  starterFlag,
} from "../story/storyline";
import { type AdventureSave, createOwnedPokemon, newAdventureSave } from "./adventure-save";

/**
 * Sauvegardes de test (retour de recette du 2026-12-08) : des points d'étape de la trame, construits
 * depuis une partie neuve, pour tester la suite de l'Aventure sans rejouer le début. Ouvertes par
 * `?aventure=1&sauvegarde=<nom>`, elles remplacent la partie en cours.
 */
export const TEST_SAVE_NAMES = ["apres-labo", "colis-livre", "argenta", "azuria"] as const;
export type TestSaveName = (typeof TEST_SAVE_NAMES)[number];

export function isTestSaveName(name: string): name is TestSaveName {
  return TEST_SAVE_NAMES.some((entry) => entry === name);
}

interface Checkpoint {
  position: string;
  lastCenter: string;
  /** Niveaux de l'équipe, le starter en tête. */
  team: readonly { species: string | "starter"; level: number }[];
  /** Étapes dont tous les dresseurs de route et de la Team Rocket sont battus. */
  clearedPrefixes: readonly string[];
  /** Villes dont l'Arène est battue (élèves et champion). */
  gyms: readonly string[];
  /** Nœuds où le rival est battu. */
  rivals: readonly string[];
  parcelDelivered: boolean;
  money: number;
  potions: number;
  /** Objets en plus des Potions et des Poké Balls. */
  items?: Partial<Record<AdventureItemId, number>>;
}

const CHECKPOINTS: Readonly<Record<TestSaveName, Checkpoint>> = {
  "apres-labo": {
    position: "pallet-town",
    lastCenter: "pallet-town",
    team: [{ species: "starter", level: 6 }],
    clearedPrefixes: [],
    gyms: [],
    rivals: ["pallet-town"],
    parcelDelivered: false,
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
    gyms: [],
    rivals: ["pallet-town"],
    parcelDelivered: true,
    money: 3175,
    potions: 3,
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
    gyms: [],
    rivals: ["pallet-town", "route-22-1"],
    parcelDelivered: true,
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
    gyms: ["pewter-city"],
    rivals: ["pallet-town", "route-22-1"],
    parcelDelivered: true,
    money: 6500,
    potions: 5,
    // De quoi voir une évolution par pierre sur le Pikachu (plan 259).
    items: { [AdventureItemId.ThunderStone]: 1 },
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

/** Une partie au point d'étape `name`, PV pleins, natures fixes (même graine à chaque appel). */
export function buildTestSave(name: TestSaveName, starter: Starter = "charmander"): AdventureSave {
  const checkpoint = CHECKPOINTS[name];
  const save = newAdventureSave("Red");
  save.createdAt = "2026-12-08T00:00:00.000Z";
  save.flags.push(Flag.IntroDone, starterFlag(starter));
  const fixedNature = (): number => 0.5;
  for (const member of checkpoint.team) {
    const species = member.species === "starter" ? starter : member.species;
    save.team.push(
      createOwnedPokemon(save, evolvedAt(species, member.level), member.level, fixedNature),
    );
    save.nextUid++;
  }
  if (checkpoint.parcelDelivered) {
    save.flags.push(Flag.ParcelReceived, Flag.ParcelDelivered);
    save.keyItems.push("pokedex");
    save.bag[AdventureItemId.PokeBall] = 5;
  }
  save.bag[AdventureItemId.Potion] = checkpoint.potions;
  Object.assign(save.bag, checkpoint.items);
  for (const trainer of KANTO_TRAINERS) {
    const cleared =
      (trainer.kind === "route" || trainer.kind === "rocket") &&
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
  for (const townId of checkpoint.gyms) {
    for (const trainer of gymLineup(townId)) {
      save.defeatedTrainers.push(trainer.id);
      const badge = BADGE_OF_LEADER[trainer.id];
      if (badge !== undefined) {
        save.badges.push(badge);
      }
    }
  }
  save.position = checkpoint.position;
  save.lastCenter = checkpoint.lastCenter;
  save.money = checkpoint.money;
  return save;
}
