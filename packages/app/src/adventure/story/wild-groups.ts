import { MAX_LEVEL } from "@pokemon-tactic/core";
import { levelEvolutionOf, type WildEncounterSlot } from "@pokemon-tactic/data";
import type { WildFoe } from "../campaign/adventure-combat";
import type { AdventureSave } from "../campaign/adventure-save";
import { HORDE_SIZE } from "../campaign/deployment";
import { foeLevel, risenWild } from "../campaign/level-curve";
import { wildTableAt } from "./storyline";

/**
 * Qui compose un groupe de sauvages. On en croise moins que dans les jeux : leur nombre et leur variété
 * compensent. Les premiers stades restent les plus fréquents, sans quoi le Pokédex serait incomplet.
 */

const HORDE_CHANCE = 0.15;
const HORDE_MAX = 6;
/** Une horde n'attaque qu'une équipe qui peut lui répondre. */
const MIN_STANDING_FOR_HORDE = 4;
/** Comme dans les jeux, ceux d'une horde sont plus faibles que les sauvages du lieu. */
const HORDE_LEVEL_SHARE = 0.75;
/** Chance qu'un évolué mène le groupe ; dans une horde, chaque famille a la sienne. */
const ELDER_CHANCE = 0.08;
const HORDE_ELDER_CHANCE = 0.5;
/** L'évolué a quelques niveaux de plus que les siens. */
const ELDER_LEVELS = 2;

export function rollWildFoes(
  save: AdventureSave,
  nodeId: string,
  random: () => number = Math.random,
  table: readonly WildEncounterSlot[] | undefined = wildTableAt(save, nodeId),
): WildFoe[] {
  if (table === undefined || table.length === 0) {
    return [];
  }
  const standing = save.team.filter((pokemon) => pokemon.currentHp > 0).length;
  if (random() < HORDE_CHANCE && standing >= MIN_STANDING_FOR_HORDE) {
    return rollHorde(save, table, random);
  }
  const foes = Array.from({ length: wildCount(standing, random) }, () =>
    risenWild(save, rollFoe(table, random)),
  );
  return random() < ELDER_CHANCE ? ledByElder(foes) : foes;
}

/** Nombre de sauvages selon la taille de l'équipe : 1 ; 1-2 ; 1-3 (relecture du plan 255). */
function wildCount(teamSize: number, random: () => number): number {
  const most = teamSize <= 1 ? 1 : teamSize <= 3 ? 2 : 3;
  return 1 + Math.floor(random() * most);
}

/** Deux familles du lieu quand il en a deux, chacune peut-être menée par un évolué. */
function rollHorde(
  save: AdventureSave,
  table: readonly WildEncounterSlot[],
  random: () => number,
): WildFoe[] {
  const size = HORDE_SIZE + Math.floor(random() * (HORDE_MAX - HORDE_SIZE + 1));
  const first = rollFoe(table, random);
  const others = table.filter(({ species }) => species !== first.species);
  if (others.length === 0) {
    return rollFamily(save, first, size, random);
  }
  const half = Math.ceil(size / 2);
  return [
    ...rollFamily(save, first, half, random),
    ...rollFamily(save, rollFoe(others, random), size - half, random),
  ];
}

function rollFamily(
  save: AdventureSave,
  { species, level }: WildFoe,
  size: number,
  random: () => number,
): WildFoe[] {
  const risen = foeLevel(save, level);
  const young = { species, level: Math.max(2, Math.round(risen * HORDE_LEVEL_SHARE)) };
  const elder = random() < HORDE_ELDER_CHANCE ? elderOf({ species, level: risen }) : null;
  return [elder ?? young, ...Array.from({ length: size - 1 }, () => young)];
}

function rollFoe(table: readonly WildEncounterSlot[], random: () => number): WildFoe {
  const total = table.reduce((sum, slot) => sum + slot.weight, 0);
  const roll = random() * total;
  let threshold = 0;
  const slot =
    table.find((entry) => {
      threshold += entry.weight;
      return roll < threshold;
    }) ?? table[0];
  if (slot === undefined) {
    throw new Error("rollFoe: empty table");
  }
  const level = slot.minLevel + Math.floor(random() * (slot.maxLevel - slot.minLevel + 1));
  return { species: slot.species, level };
}

/** Le même, évolué, si son niveau le permet. */
function elderOf(foe: WildFoe): WildFoe | null {
  const level = Math.min(MAX_LEVEL, foe.level + ELDER_LEVELS);
  const evolution = levelEvolutionOf(foe, level);
  return evolution === undefined ? null : { species: evolution.to, level };
}

/** Le premier qui peut évoluer passe en tête : c'est lui qu'on voit sur la carte. */
function ledByElder(foes: readonly WildFoe[]): WildFoe[] {
  const index = foes.findIndex((foe) => elderOf(foe) !== null);
  const young = foes[index];
  const elder = young === undefined ? null : elderOf(young);
  return elder === null ? [...foes] : [elder, ...foes.filter((_, other) => other !== index)];
}
