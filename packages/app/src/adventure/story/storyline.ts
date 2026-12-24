import type { AdventureItemId } from "@pokemon-tactic/core";
import { type AdventureTrainer, KANTO_ENCOUNTERS, KANTO_TRAINERS } from "@pokemon-tactic/data";
import type { WildFoe } from "../campaign/adventure-combat";
import type { AdventureSave } from "../campaign/adventure-save";
import { hasFlag } from "../campaign/adventure-store";
import type { StoryKey } from "./story-text";

/**
 * La trame de Kanto (plans 255 et 259), de Bourg Palette à la Ligue puis Mewtwo : drapeaux, objets
 * clés, verrous, rivaux, Arènes, lieux à étapes et rencontres. Pur : lit la sauvegarde, ne l'écrit
 * jamais.
 */

export const STARTERS = ["bulbasaur", "charmander", "squirtle"] as const;
export type Starter = (typeof STARTERS)[number];

export const Flag = {
  IntroDone: "intro-done",
  ParcelReceived: "parcel-received",
  ParcelDelivered: "parcel-delivered",
  SnorlaxRoute12: "snorlax-route-12",
  SnorlaxRoute16: "snorlax-route-16",
  SafariExplored: "safari-explored",
  SilphFreed: "silph-freed",
  HallOfFame: "hall-of-fame",
} as const;

/** Objets clés de la trame (rangés dans `keyItems`) ; les CS ouvrent un verrou, avec leur badge. */
export const KeyItem = {
  SsTicket: "ss-ticket",
  Cut: "hm-cut",
  SilphScope: "silph-scope",
  PokeFlute: "poke-flute",
  Surf: "hm-surf",
  Strength: "hm-strength",
  SecretKey: "secret-key",
  Pokedex: "pokedex",
} as const;

export function hasKeyItem(save: AdventureSave, item: string): boolean {
  return save.keyItems.includes(item);
}

const STARTER_FLAG = "starter:";

/** Le starter qui bat celui du joueur, avec ses évolutions : celui que Blue prend. */
const RIVAL_STARTER: Readonly<Record<Starter, readonly string[]>> = {
  bulbasaur: ["charmander", "charmeleon", "charizard"],
  charmander: ["squirtle", "wartortle", "blastoise"],
  squirtle: ["bulbasaur", "ivysaur", "venusaur"],
};

/** Les champions dans l'ordre du jeu, avec leur badge. */
export const BADGE_OF_LEADER: Readonly<Record<string, string>> = {
  "leader-brock": "boulder-badge",
  "leader-misty": "cascade-badge",
  "leader-lt-surge": "thunder-badge",
  "leader-erika": "rainbow-badge",
  "leader-koga": "soul-badge",
  "leader-sabrina": "marsh-badge",
  "leader-blaine": "volcano-badge",
  "leader-giovanni": "earth-badge",
};

const BADGE_COUNT_FOR_GIOVANNI = 7;
const BADGE_COUNT_FOR_LEAGUE = 8;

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

/** Le rival de ce starter ? Son équipe compte le starter qui bat celui du joueur. */
function isOwnRival(save: AdventureSave, trainer: AdventureTrainer): boolean {
  const starter = starterOf(save);
  if (starter === null || (trainer.kind !== "rival" && trainer.kind !== "champion")) {
    return false;
  }
  const counters = RIVAL_STARTER[starter];
  return trainer.team.some((member) => counters.includes(member.species));
}

/**
 * Le rival qu'on affronte à ce nœud hors des lieux à étapes, selon le starter du joueur : le premier
 * pas encore battu (la Route 22 en a deux), sinon le dernier.
 */
export function rivalAt(save: AdventureSave, nodeId: string): AdventureTrainer | null {
  const rivals = KANTO_TRAINERS.filter(
    (trainer) =>
      trainer.nodeId === nodeId && trainer.site === undefined && isOwnRival(save, trainer),
  );
  return rivals.find((trainer) => !defeated(save, trainer.id)) ?? rivals.at(-1) ?? null;
}

/** Un résultat de combat vient d'être rendu contre le rival de ce nœud : il laisse repartir Red. */
export function rivalFacedFlag(nodeId: string): string {
  return `rival-faced:${nodeId}`;
}

/** Le rival qui attend Red à ce nœud (Azuria, Route 22), avec sa réplique ; `null` s'il n'y est pas. */
export function pendingRival(
  save: AdventureSave,
  nodeId: string,
): Extract<StoryEvent, { kind: "rival" }> | null {
  const rival = rivalAt(save, nodeId);
  if (rival === null || defeated(save, rival.id)) {
    return null;
  }
  if (nodeId === "cerulean-city") {
    return { kind: "rival", trainer: rival, text: "rival.cerulean" };
  }
  if (nodeId !== "route-22-1" || !hasFlag(save, Flag.ParcelDelivered)) {
    return null;
  }
  const late = isLateRouteRival(rival);
  if (late && save.badges.length < BADGE_COUNT_FOR_LEAGUE) {
    return null;
  }
  return { kind: "rival", trainer: rival, text: late ? "rival.route22Late" : "rival.route22" };
}

/** Le second combat de la Route 22, juste avant la Ligue. */
function isLateRouteRival(trainer: AdventureTrainer): boolean {
  return trainer.id.startsWith("rival-route-22-late");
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
    (trainer) =>
      trainer.kind === "route" && trainer.nodeId === townId && trainer.site === undefined,
  );
  return [...pupils, leader];
}

/** Ce qui ferme encore l'Arène de cette ville, ou `null`. */
export function gymLock(save: AdventureSave, townId: string): StoryKey | null {
  switch (townId) {
    case "vermilion-city":
      return hasKeyItem(save, KeyItem.Cut) ? null : "lock.gymTree";
    case "saffron-city":
      return hasFlag(save, Flag.SilphFreed) ? null : "lock.gymRocket";
    case "cinnabar-island":
      return hasKeyItem(save, KeyItem.SecretKey) ? null : "lock.gymKey";
    case "viridian-city":
      return save.badges.length >= BADGE_COUNT_FOR_GIOVANNI ? null : "lock.gymAway";
    default:
      return null;
  }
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
/** Revanches (plan 259) : après la Ligue, un dresseur de route battu revient plus fort. */
const REMATCH_LEVEL_GAIN = 25;
const REMATCH_MIN_LEVEL = 40;

export function rematchLevel(level: number): number {
  return Math.max(REMATCH_MIN_LEVEL, level + REMATCH_LEVEL_GAIN);
}

/** Les dresseurs de route déjà battus qui attendent leur revanche ici, une fois la Ligue gagnée. */
export function rematchTrainers(save: AdventureSave, nodeId: string): AdventureTrainer[] {
  if (!hasFlag(save, Flag.HallOfFame)) {
    return [];
  }
  return KANTO_TRAINERS.filter(
    (trainer) =>
      trainer.nodeId === nodeId &&
      trainer.site === undefined &&
      trainer.kind === "route" &&
      defeated(save, trainer.id),
  );
}

export function pendingTrainers(save: AdventureSave, nodeId: string): AdventureTrainer[] {
  // Les élèves d'une Arène se défient par l'action « Arène », pas en arrivant en ville.
  if (gymLineup(nodeId).length > 0) {
    return [];
  }
  return KANTO_TRAINERS.filter(
    (trainer) =>
      trainer.nodeId === nodeId &&
      trainer.site === undefined &&
      (trainer.kind === "route" || trainer.kind === "rocket") &&
      !defeated(save, trainer.id),
  );
}

/** Les lieux à étapes (plan 259) : une file de dresseurs par une action du lieu, puis une récompense. */
export interface StorySite {
  readonly id: string;
  readonly nodeId: string;
  readonly label: StoryKey;
  /** Ce qui ferme encore le lieu, ou `null`. */
  /** Ce qui ferme le lieu ; sans lui, il est ouvert. */
  readonly lock?: (save: AdventureSave) => StoryKey | null;
  readonly reward: {
    readonly keyItem?: string;
    readonly flag?: string;
    /** Un objet du sac en plus (la Master Ball de Sylphe SARL). */
    readonly item?: AdventureItemId;
    readonly text: StoryKey;
  };
}

export const STORY_SITES: readonly StorySite[] = [
  {
    id: "ss-anne",
    nodeId: "vermilion-city",
    label: "site.ss-anne",
    lock: (save) => (hasKeyItem(save, KeyItem.SsTicket) ? null : "lock.ssTicket"),
    reward: { keyItem: KeyItem.Cut, text: "reward.cut" },
  },
  {
    id: "rocket-hideout",
    nodeId: "celadon-city",
    label: "site.rocket-hideout",
    reward: { keyItem: KeyItem.SilphScope, text: "reward.silphScope" },
  },
  {
    id: "pokemon-tower",
    nodeId: "pokemon-tower",
    label: "site.pokemon-tower",
    reward: { keyItem: KeyItem.PokeFlute, text: "reward.pokeFlute" },
  },
  {
    id: "silph-co",
    nodeId: "saffron-city",
    label: "site.silph-co",
    lock: (save) => (hasKeyItem(save, KeyItem.PokeFlute) ? null : "lock.silph"),
    reward: { flag: Flag.SilphFreed, item: "master-ball", text: "reward.silph" },
  },
  {
    id: "pokemon-mansion",
    nodeId: "pokemon-mansion",
    label: "site.pokemon-mansion",
    reward: { keyItem: KeyItem.SecretKey, text: "reward.secretKey" },
  },
  {
    id: "elite-four",
    nodeId: "indigo-plateau",
    label: "site.elite-four",
    lock: (save) => (save.badges.length >= BADGE_COUNT_FOR_LEAGUE ? null : "lock.badges"),
    reward: { flag: Flag.HallOfFame, text: "reward.hallOfFame" },
  },
];

export function siteById(siteId: string): StorySite | undefined {
  return STORY_SITES.find((site) => site.id === siteId);
}

/** Les lieux à étapes de ce nœud. */
export function sitesAt(nodeId: string): StorySite[] {
  return STORY_SITES.filter((site) => site.nodeId === nodeId);
}

/** La file du lieu, dans l'ordre des données, avec le seul rival du starter du joueur. */
export function siteLineup(save: AdventureSave, siteId: string): AdventureTrainer[] {
  return KANTO_TRAINERS.filter(
    (trainer) =>
      trainer.site === siteId &&
      (trainer.kind !== "rival" && trainer.kind !== "champion" ? true : isOwnRival(save, trainer)),
  );
}

/** La récompense du lieu est-elle déjà acquise ? */
export function siteCleared(save: AdventureSave, site: StorySite): boolean {
  const { keyItem, flag } = site.reward;
  return keyItem === undefined ? hasFlag(save, flag ?? site.id) : hasKeyItem(save, keyItem);
}

/** Le prochain dresseur du lieu ; `null` si tous sont battus. */
export function nextSiteOpponent(save: AdventureSave, siteId: string): AdventureTrainer | null {
  return siteLineup(save, siteId).find((trainer) => !defeated(save, trainer.id)) ?? null;
}

/** Le lieu à étapes dont ce dresseur fait partie. */
export function siteOfTrainer(trainerId: string): StorySite | undefined {
  const site = KANTO_TRAINERS.find((trainer) => trainer.id === trainerId)?.site;
  return site === undefined ? undefined : siteById(site);
}

/** Les Pokémon légendaires (plan 259) : un sauvage seul, une seule chance par lieu. */
export interface Legend {
  readonly species: string;
  readonly level: number;
  readonly nodeId: string;
  /** Ce qui retient encore la rencontre, ou `null`. */
  /** Vrai tant que la rencontre attend ; sans lui, elle est possible. */
  readonly lock?: (save: AdventureSave) => boolean;
}

const LEGENDS: readonly Legend[] = [
  { species: "articuno", level: 50, nodeId: "seafoam-islands-4" },
  { species: "zapdos", level: 50, nodeId: "power-plant" },
  { species: "moltres", level: 50, nodeId: "victory-road-2" },
  {
    species: "mewtwo",
    level: 70,
    nodeId: "cerulean-cave",
    lock: (save) => !hasFlag(save, Flag.HallOfFame),
  },
  {
    species: "mew",
    level: 30,
    nodeId: "pokemon-mansion",
    lock: (save) => !hasFlag(save, Flag.HallOfFame),
  },
];

export function legendFlag(species: string): string {
  return `legend:${species}`;
}

/** La rencontre légendaire encore possible à ce nœud. */
export function legendAt(save: AdventureSave, nodeId: string): Legend | null {
  return (
    LEGENDS.find(
      (legend) =>
        legend.nodeId === nodeId &&
        legend.lock?.(save) !== true &&
        !hasFlag(save, legendFlag(legend.species)),
    ) ?? null
  );
}

/**
 * Un Pokémon donné (plan 259), comme dans Rouge Feu : une seule fois, au choix quand il y en a
 * plusieurs. Les fossiles se raniment à Cramoisi'Île sans passer par l'objet.
 */
export interface Gift {
  readonly id: string;
  readonly nodeId: string;
  readonly label: StoryKey;
  readonly text: StoryKey;
  readonly choices: readonly string[];
  readonly level: number;
  /** Vrai tant que le don attend ; sans lui, il est possible. */
  readonly lock?: (save: AdventureSave) => boolean;
}

export const GIFTS: readonly Gift[] = [
  {
    id: "eevee",
    nodeId: "celadon-city",
    label: "gift.eevee.place",
    text: "gift.eevee.text",
    choices: ["eevee"],
    level: 25,
  },
  {
    id: "fighting-dojo",
    nodeId: "saffron-city",
    label: "gift.dojo.place",
    text: "gift.dojo.text",
    choices: ["hitmonlee", "hitmonchan"],
    level: 25,
    lock: (save) => !hasFlag(save, Flag.SilphFreed),
  },
  {
    id: "lapras",
    nodeId: "saffron-city",
    label: "gift.lapras.place",
    text: "gift.lapras.text",
    choices: ["lapras"],
    level: 25,
    lock: (save) => !hasFlag(save, Flag.SilphFreed),
  },
  {
    id: "fossil",
    nodeId: "cinnabar-island",
    label: "gift.fossil.place",
    text: "gift.fossil.text",
    choices: ["omanyte", "kabuto"],
    level: 5,
  },
  {
    id: "old-amber",
    nodeId: "cinnabar-island",
    label: "gift.amber.place",
    text: "gift.amber.text",
    choices: ["aerodactyl"],
    level: 5,
  },
];

export const giftFlag = (gift: Gift): string => `gift-${gift.id}`;

/** Les dons encore à prendre à ce nœud. */
export function giftsAt(save: AdventureSave, nodeId: string): Gift[] {
  return GIFTS.filter(
    (gift) =>
      gift.nodeId === nodeId && gift.lock?.(save) !== true && !hasFlag(save, giftFlag(gift)),
  );
}

interface EdgeLock {
  readonly between: readonly [string, string];
  readonly reason: (save: AdventureSave) => StoryKey | null;
  /** Le Ronflex qui dort sur ce passage : son drapeau, et l'étape où il est couché (Red peut y aller). */
  readonly snorlax?: { readonly flag: string; readonly node: string };
}

const needsCut = (save: AdventureSave): StoryKey | null =>
  hasKeyItem(save, KeyItem.Cut) && save.badges.includes("cascade-badge") ? null : "lock.cut";
const needsSurf = (save: AdventureSave): StoryKey | null =>
  hasKeyItem(save, KeyItem.Surf) && save.badges.includes("soul-badge") ? null : "lock.surf";

/** Ronflex ferme la route tant qu'il dort ; la Pokéflûte le réveille depuis le menu d'action. */
const snorlaxLock = (save: AdventureSave, flag: string): StoryKey | null => {
  if (hasFlag(save, flag)) {
    return null;
  }
  return hasKeyItem(save, KeyItem.PokeFlute) ? "lock.snorlaxFlute" : "lock.snorlax";
};

/** Les verrous de la carte, dans les deux sens. */
const EDGE_LOCKS: readonly EdgeLock[] = [
  {
    between: ["pewter-city", "route-3-1"],
    reason: (save) => (save.badges.includes("boulder-badge") ? null : "lock.badge"),
  },
  { between: ["cerulean-city", "route-9-1"], reason: needsCut },
  // L'entrée de la Cave Taupiqueur sur la Route 2 est derrière un arbre, comme dans le jeu.
  { between: ["route-2-2", "digletts-cave-route-2"], reason: needsCut },
  // Ces deux arêtes tiennent lieu du souterrain : dans le jeu, Céladopole et Lavanville ne
  // s'atteignent qu'après la Coupe.
  { between: ["saffron-city", "route-7-2"], reason: needsCut },
  { between: ["saffron-city", "route-8-1"], reason: needsCut },
  {
    between: ["lavender-town", "pokemon-tower"],
    reason: (save) => (hasKeyItem(save, KeyItem.SilphScope) ? null : "lock.ghosts"),
  },
  {
    between: ["route-12-1", "route-12-4"],
    reason: (save) => snorlaxLock(save, Flag.SnorlaxRoute12),
    snorlax: { flag: Flag.SnorlaxRoute12, node: "route-12-1" },
  },
  {
    between: ["route-16-1", "route-16-2"],
    reason: (save) => snorlaxLock(save, Flag.SnorlaxRoute16),
    snorlax: { flag: Flag.SnorlaxRoute16, node: "route-16-1" },
  },
  { between: ["fuchsia-city", "route-19-1"], reason: needsSurf },
  { between: ["pallet-town", "route-21-1"], reason: needsSurf },
  { between: ["cinnabar-island", "route-20-6"], reason: needsSurf },
  { between: ["cinnabar-island", "route-21-2"], reason: needsSurf },
  {
    between: ["route-22-2", "route-23-1"],
    reason: (save) => (save.badges.length >= BADGE_COUNT_FOR_LEAGUE ? null : "lock.badges"),
  },
  {
    between: ["route-23-3", "victory-road-south"],
    reason: (save) =>
      hasKeyItem(save, KeyItem.Strength) && save.badges.includes("rainbow-badge")
        ? null
        : "lock.strength",
  },
  {
    between: ["route-4-5", "cerulean-cave"],
    reason: (save) => (hasFlag(save, Flag.HallOfFame) ? null : "lock.cave"),
  },
];

const edgeLockBetween = (from: string, to: string): EdgeLock | undefined =>
  EDGE_LOCKS.find((lock) => lock.between.includes(from) && lock.between.includes(to));

/** Le Ronflex qu'on peut réveiller depuis ce nœud (Pokéflûte en poche) : son drapeau, sinon `null`. */
export function snorlaxAt(save: AdventureSave, nodeId: string): string | null {
  if (!hasKeyItem(save, KeyItem.PokeFlute)) {
    return null;
  }
  const snorlax = EDGE_LOCKS.find(
    (lock) =>
      lock.snorlax !== undefined &&
      lock.between.includes(nodeId) &&
      !hasFlag(save, lock.snorlax.flag),
  )?.snorlax;
  return snorlax?.flag ?? null;
}

/** Un Ronflex qui dort encore : l'étape où il est couché, et celle qu'il empêche d'atteindre. */
export interface SleepingSnorlax {
  readonly node: string;
  readonly toward: string;
}

/** Les Ronflex qui dorment encore : ils se voient sur la carte. */
export function sleepingSnorlaxes(save: AdventureSave): SleepingSnorlax[] {
  const sleeping: SleepingSnorlax[] = [];
  for (const lock of EDGE_LOCKS) {
    if (lock.snorlax !== undefined && !hasFlag(save, lock.snorlax.flag)) {
      const node = lock.snorlax.node;
      sleeping.push({ node, toward: lock.between[0] === node ? lock.between[1] : lock.between[0] });
    }
  }
  return sleeping;
}

/** La raison qui empêche d'aller de `from` à `to`, ou `null` si la voie est libre. */
export function lockBetween(save: AdventureSave, from: string, to: string): StoryKey | null {
  if (!hasFlag(save, Flag.ParcelDelivered)) {
    if (from === "viridian-city" && to === "route-2-1") {
      return "lock.north";
    }
    if (from === "viridian-city" && to === "route-22-1") {
      return "lock.parcel";
    }
  }
  return edgeLockBetween(from, to)?.reason(save) ?? null;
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

/** Ce que demande une étape de la trame : un badge, un objet clé ou un drapeau. */
export type QuestGoal =
  | { readonly kind: "badge"; readonly leaderId: string }
  | { readonly kind: "key"; readonly item: string }
  | { readonly kind: "flag"; readonly flag: string };

interface QuestStep {
  readonly goal: QuestGoal;
  readonly nodeId: string;
}

const badgeStep = (leaderId: string, nodeId: string): QuestStep => ({
  goal: { kind: "badge", leaderId },
  nodeId,
});
const keyStep = (item: string, nodeId: string): QuestStep => ({
  goal: { kind: "key", item },
  nodeId,
});
const flagStep = (flag: string, nodeId: string): QuestStep => ({
  goal: { kind: "flag", flag },
  nodeId,
});

function questDone(save: AdventureSave, goal: QuestGoal): boolean {
  switch (goal.kind) {
    case "badge":
      return save.badges.includes(BADGE_OF_LEADER[goal.leaderId] ?? goal.leaderId);
    case "key":
      return hasKeyItem(save, goal.item);
    case "flag":
      return hasFlag(save, goal.flag);
  }
}

/** Les étapes de la trame dans l'ordre de Rouge Feu ; la première pas faite porte le « ! ». */
const QUEST_STEPS: readonly QuestStep[] = [
  flagStep(Flag.ParcelReceived, "viridian-city"),
  flagStep(Flag.ParcelDelivered, "pallet-town"),
  badgeStep("leader-brock", "pewter-city"),
  badgeStep("leader-misty", "cerulean-city"),
  keyStep(KeyItem.SsTicket, "route-25-2"),
  keyStep(KeyItem.Cut, "vermilion-city"),
  badgeStep("leader-lt-surge", "vermilion-city"),
  badgeStep("leader-erika", "celadon-city"),
  keyStep(KeyItem.SilphScope, "celadon-city"),
  keyStep(KeyItem.PokeFlute, "pokemon-tower"),
  badgeStep("leader-koga", "fuchsia-city"),
  flagStep(Flag.SafariExplored, "safari-zone"),
  flagStep(Flag.SilphFreed, "saffron-city"),
  badgeStep("leader-sabrina", "saffron-city"),
  keyStep(KeyItem.SecretKey, "pokemon-mansion"),
  badgeStep("leader-blaine", "cinnabar-island"),
  badgeStep("leader-giovanni", "viridian-city"),
  flagStep(Flag.HallOfFame, "indigo-plateau"),
  flagStep(legendFlag("mewtwo"), "cerulean-cave"),
];

/** Le lieu de la prochaine étape de la trame, marqué d'un « ! » sur la carte ; `null` à la fin. */
export function nextQuestNode(save: AdventureSave): string | null {
  return nextQuestStep(save)?.nodeId ?? null;
}

function nextQuestStep(save: AdventureSave): QuestStep | undefined {
  return QUEST_STEPS.find((step) => !questDone(save, step.goal));
}

/** Ce que demande la prochaine étape si elle se joue à ce nœud : son action porte un « ! » au menu. */
export function questGoalAt(save: AdventureSave, nodeId: string): QuestGoal | null {
  const step = nextQuestStep(save);
  return step?.nodeId === nodeId ? step.goal : null;
}

/** Vrai si l'étape demande ce que donne un lieu à étapes (objet clé ou drapeau). */
export function siteMeetsGoal(site: StorySite, goal: QuestGoal | null): boolean {
  return (
    (goal?.kind === "key" && site.reward.keyItem === goal.item) ||
    (goal?.kind === "flag" && (site.reward.flag ?? site.id) === goal.flag)
  );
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
  const link = (from: string, to: string): void => {
    const list = neighbours.get(from);
    if (list === undefined) {
      neighbours.set(from, [to]);
    } else {
      list.push(to);
    }
  };
  for (const edge of edges) {
    all.add(edge.from).add(edge.to);
    link(edge.from, edge.to);
    link(edge.to, edge.from);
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
 * Ce qui retient Red au départ de `from` vers `to` : le rival dont il a quitté le combat dès le
 * placement (plan 308), un dresseur encore debout sur l'étape (le second d'une étape ne se contourne
 * pas), sinon un verrou de la trame.
 */
export function departureEvent(save: AdventureSave, from: string, to: string): StoryEvent | null {
  // Une équipe toute K.O. passe : elle doit pouvoir rejoindre un Centre.
  if (save.team.some((pokemon) => pokemon.currentHp > 0)) {
    const rival = hasFlag(save, rivalFacedFlag(from)) ? null : pendingRival(save, from);
    if (rival !== null) {
      return rival;
    }
    const trainer = pendingTrainers(save, from)[0];
    if (trainer !== undefined) {
      return { kind: "trainer", trainer };
    }
  }
  const lock = lockBetween(save, from, to);
  return lock === null ? null : { kind: "lock", text: lock };
}

export type StoryEvent =
  | { kind: "lock"; text: StoryKey }
  | { kind: "snorlax"; flag: string }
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
  const rival = pendingRival(save, nodeId);
  if (rival !== null) {
    return rival;
  }
  const trainer = pendingTrainers(save, nodeId)[0];
  if (trainer !== undefined) {
    return { kind: "trainer", trainer };
  }
  if (next !== null) {
    const blocked = departureEvent(save, nodeId, next);
    if (blocked !== null) {
      return blocked;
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
