import { type AdventureTrainer, KANTO_ENCOUNTERS, KANTO_TRAINERS } from "@pokemon-tactic/data";
import type { WildFoe } from "../campaign/adventure-combat";
import type { AdventureSave } from "../campaign/adventure-save";
import { hasFlag } from "../campaign/adventure-store";
import type { StoryKey } from "./story-text";

/**
 * La trame de la première tranche jouable (plan 255), de Bourg Palette à Azuria : drapeaux, verrous,
 * rivaux, Arènes et rencontres. Pur : lit la sauvegarde, ne l'écrit jamais.
 */

export const STARTERS = ["bulbasaur", "charmander", "squirtle"] as const;
export type Starter = (typeof STARTERS)[number];

export const Flag = {
  IntroDone: "intro-done",
  ParcelReceived: "parcel-received",
  ParcelDelivered: "parcel-delivered",
} as const;

const STARTER_FLAG = "starter:";

/** Le starter qui bat celui du joueur : celui que Blue prend. */
const RIVAL_STARTER: Readonly<Record<Starter, readonly string[]>> = {
  bulbasaur: ["charmander", "charmeleon"],
  charmander: ["squirtle", "wartortle"],
  squirtle: ["bulbasaur", "ivysaur"],
};

export const BADGE_OF_LEADER: Readonly<Record<string, string>> = {
  "leader-brock": "boulder-badge",
  "leader-misty": "cascade-badge",
};

/** Les nœuds ouverts dans cette tranche ; au-delà, « la suite n'est pas prête ». */
const SLICE_PREFIXES = [
  "pallet-town",
  "route-1-",
  "viridian-city",
  "route-22-",
  "route-2-",
  "viridian-forest-",
  "pewter-city",
  "route-3-",
  "route-4-",
  "mt-moon-",
  "cerulean-city",
  "route-24-",
  "route-25-",
];

/** Chance d'une rencontre sauvage en arrivant sur une étape qui a une table. */
const ENCOUNTER_CHANCE = 0.1;
/** Au-delà de ce nombre de niveaux au-dessus du maximum de la route, plus de rencontre en chemin. */
const OVERLEVEL_MARGIN = 5;

export function starterOf(save: AdventureSave): Starter | null {
  const flag = save.flags.find((entry) => entry.startsWith(STARTER_FLAG));
  const id = flag?.slice(STARTER_FLAG.length);
  return STARTERS.find((starter) => starter === id) ?? null;
}

export function starterFlag(starter: Starter): string {
  return `${STARTER_FLAG}${starter}`;
}

/** Le rival qu'on affronte à ce nœud, selon le starter du joueur. */
export function rivalAt(save: AdventureSave, nodeId: string): AdventureTrainer | null {
  const starter = starterOf(save);
  if (starter === null) {
    return null;
  }
  const counters = RIVAL_STARTER[starter];
  return (
    KANTO_TRAINERS.find(
      (trainer) =>
        trainer.kind === "rival" &&
        trainer.nodeId === nodeId &&
        trainer.team.some((member) => counters.includes(member.species)),
    ) ?? null
  );
}

function defeated(save: AdventureSave, trainerId: string): boolean {
  return save.defeatedTrainers.includes(trainerId);
}

/** Les élèves de l'Arène de cette ville, puis son champion ; vide sans Arène. */
export function gymLineup(townId: string): AdventureTrainer[] {
  const leader = KANTO_TRAINERS.find(
    (trainer) => trainer.kind === "gym-leader" && trainer.nodeId === townId,
  );
  if (leader === undefined) {
    return [];
  }
  const pupils = KANTO_TRAINERS.filter(
    (trainer) => trainer.kind === "route" && trainer.nodeId === townId,
  );
  return [...pupils, leader];
}

/** Le prochain adversaire de l'Arène ; `null` si le champion est battu ou s'il n'y a pas d'Arène. */
export function nextGymOpponent(save: AdventureSave, townId: string): AdventureTrainer | null {
  const lineup = gymLineup(townId);
  const leader = lineup.at(-1);
  if (leader === undefined || defeated(save, leader.id)) {
    return null;
  }
  return lineup.find((trainer) => !defeated(save, trainer.id)) ?? null;
}

/** Dresseurs de route ou de la Team Rocket postés sur ce nœud et pas encore battus. */
export function pendingTrainers(save: AdventureSave, nodeId: string): AdventureTrainer[] {
  // Les élèves d'une Arène se défient par l'action « Arène », pas en arrivant en ville.
  if (gymLineup(nodeId).length > 0) {
    return [];
  }
  return KANTO_TRAINERS.filter(
    (trainer) =>
      trainer.nodeId === nodeId &&
      (trainer.kind === "route" || trainer.kind === "rocket") &&
      !defeated(save, trainer.id),
  );
}

/** La raison qui empêche d'aller de `from` à `to`, ou `null` si la voie est libre. */
export function lockBetween(save: AdventureSave, from: string, to: string): StoryKey | null {
  if (!SLICE_PREFIXES.some((prefix) => to.startsWith(prefix))) {
    return "lock.later";
  }
  if (!hasFlag(save, Flag.ParcelDelivered)) {
    if (from === "viridian-city" && to === "route-2-1") {
      return "lock.north";
    }
    if (from === "viridian-city" && to === "route-22-1") {
      return "lock.parcel";
    }
  }
  if (from === "pewter-city" && to === "route-3-1" && !save.badges.includes("boulder-badge")) {
    return "lock.badge";
  }
  return null;
}

/**
 * L'étape de quête qui attend sur ce nœud (retour de recette du 2026-12-08) : le colis se reçoit en
 * ouvrant la Boutique de Jadielle, se remet au Labo du Prof. Chen ; jamais en arrivant.
 */
export function questAt(save: AdventureSave, nodeId: string): "parcel" | "deliver" | null {
  if (nodeId === "viridian-city" && !hasFlag(save, Flag.ParcelReceived)) {
    return "parcel";
  }
  if (
    nodeId === "pallet-town" &&
    hasFlag(save, Flag.ParcelReceived) &&
    !hasFlag(save, Flag.ParcelDelivered)
  ) {
    return "deliver";
  }
  return null;
}

/** Le lieu de la prochaine étape de la trame, marqué d'un « ! » sur la carte ; `null` en fin de tranche. */
export function nextQuestNode(save: AdventureSave): string | null {
  if (!hasFlag(save, Flag.ParcelReceived)) {
    return "viridian-city";
  }
  if (!hasFlag(save, Flag.ParcelDelivered)) {
    return "pallet-town";
  }
  for (const [leaderId, badge] of Object.entries(BADGE_OF_LEADER)) {
    if (!save.badges.includes(badge)) {
      return KANTO_TRAINERS.find((trainer) => trainer.id === leaderId)?.nodeId ?? null;
    }
  }
  return null;
}

/**
 * Les nœuds que Red ne peut pas encore atteindre depuis sa position, les verrous de la trame suivis
 * dans les deux sens (retour de recette du 2026-12-08) : la carte les assombrit. Les dresseurs ne
 * comptent pas : ils se combattent, ils ne ferment rien.
 */
export function lockedNodes(
  save: AdventureSave,
  edges: readonly { readonly from: string; readonly to: string }[],
): Set<string> {
  const neighbours = new Map<string, string[]>();
  const all = new Set<string>();
  for (const edge of edges) {
    all.add(edge.from).add(edge.to);
    neighbours.set(edge.from, [...(neighbours.get(edge.from) ?? []), edge.to]);
    neighbours.set(edge.to, [...(neighbours.get(edge.to) ?? []), edge.from]);
  }
  const reached = new Set([save.position]);
  const queue = [save.position];
  for (let node = queue.shift(); node !== undefined; node = queue.shift()) {
    for (const next of neighbours.get(node) ?? []) {
      if (!reached.has(next) && lockBetween(save, node, next) === null) {
        reached.add(next);
        queue.push(next);
      }
    }
  }
  return new Set([...all].filter((node) => !reached.has(node)));
}

/**
 * Ce qui retient Red au départ de `from` vers `to` : un dresseur encore debout sur l'étape (le second
 * d'une étape ne se contourne pas), sinon un verrou de la trame.
 */
export function departureEvent(save: AdventureSave, from: string, to: string): StoryEvent | null {
  // Une équipe toute K.O. passe : elle doit pouvoir rejoindre un Centre.
  const trainer = pendingTrainers(save, from)[0];
  if (trainer !== undefined && save.team.some((pokemon) => pokemon.currentHp > 0)) {
    return { kind: "trainer", trainer };
  }
  const lock = lockBetween(save, from, to);
  return lock === null ? null : { kind: "lock", text: lock };
}

export type StoryEvent =
  | { kind: "lock"; text: StoryKey }
  | { kind: "parcel" }
  | { kind: "deliver" }
  | { kind: "rival"; trainer: AdventureTrainer; text: StoryKey }
  | { kind: "trainer"; trainer: AdventureTrainer }
  | { kind: "wild"; foes: WildFoe[] };

/**
 * Ce qui arrête Red en arrivant sur `nodeId` (`next` : le nœud suivant de son trajet). L'ordre compte :
 * une étape de la trame passe avant un dresseur, qui passe avant une rencontre sauvage.
 */
export function arrivalEvent(
  save: AdventureSave,
  nodeId: string,
  next: string | null,
  random: () => number = Math.random,
): StoryEvent | null {
  if (nodeId === "route-22-1" && hasFlag(save, Flag.ParcelDelivered)) {
    const rival = rivalAt(save, nodeId);
    if (rival !== null && !defeated(save, rival.id)) {
      return { kind: "rival", trainer: rival, text: "rival.route22" };
    }
  }
  if (nodeId === "cerulean-city") {
    const rival = rivalAt(save, nodeId);
    if (rival !== null && !defeated(save, rival.id)) {
      return { kind: "rival", trainer: rival, text: "rival.cerulean" };
    }
  }
  const trainer = pendingTrainers(save, nodeId)[0];
  if (trainer !== undefined) {
    return { kind: "trainer", trainer };
  }
  if (next !== null) {
    const lock = lockBetween(save, nodeId, next);
    if (lock !== null) {
      return { kind: "lock", text: lock };
    }
    // Rencontre en chemin seulement quand Red passe : à l'arrêt, « Chercher des Pokémon » s'en charge.
    const table = KANTO_ENCOUNTERS[nodeId];
    if (table !== undefined && random() < ENCOUNTER_CHANCE) {
      const highestRoute = Math.max(...table.map((slot) => slot.maxLevel));
      const highestTeam = Math.max(0, ...save.team.map((pokemon) => pokemon.level));
      if (highestTeam <= highestRoute + OVERLEVEL_MARGIN) {
        const foes = rollWildFoes(save, nodeId, random);
        if (foes.length > 0) {
          return { kind: "wild", foes };
        }
      }
    }
  }
  return null;
}

/** Nombre de sauvages selon la taille de l'équipe : 1 ; 1-2 ; 1-3 (relecture du plan 255). */
function wildCount(teamSize: number, random: () => number): number {
  const most = teamSize <= 1 ? 1 : teamSize <= 3 ? 2 : 3;
  return 1 + Math.floor(random() * most);
}

export function hasWildPokemon(nodeId: string): boolean {
  return KANTO_ENCOUNTERS[nodeId] !== undefined;
}

export function rollWildFoes(
  save: AdventureSave,
  nodeId: string,
  random: () => number = Math.random,
): WildFoe[] {
  const table = KANTO_ENCOUNTERS[nodeId];
  if (table === undefined || table.length === 0) {
    return [];
  }
  const total = table.reduce((sum, slot) => sum + slot.weight, 0);
  const standing = save.team.filter((pokemon) => pokemon.currentHp > 0).length;
  const foes: WildFoe[] = [];
  for (let index = wildCount(standing, random); index > 0; index--) {
    const roll = random() * total;
    let threshold = 0;
    const slot =
      table.find((entry) => {
        threshold += entry.weight;
        return roll < threshold;
      }) ?? table[0];
    if (slot === undefined) {
      break;
    }
    const level = slot.minLevel + Math.floor(random() * (slot.maxLevel - slot.minLevel + 1));
    foes.push({ species: slot.species, level });
  }
  return foes;
}
