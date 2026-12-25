import {
  type AdventureTrainer,
  type EdgeLock,
  facesStarter,
  type Gift,
  KantoFlag,
  KantoKeyItem,
  type Legend,
  legendFlag,
  openQuestSteps,
  type QuestGoal,
  type QuestStep,
  type StoryChallenge,
  type StoryCondition,
  type StorySite,
  type StoryVisit,
  type VillainCamp,
  type WildEncounterSlot,
} from "@pokemon-tactic/data";
import type { WildFoe } from "../campaign/adventure-combat";
import type { AdventureSave } from "../campaign/adventure-save";
import { hasFlag } from "../campaign/adventure-store";
import { risenFoe } from "../campaign/balance";
import type { MapCharacter } from "./map-characters";
import { badgeOfLeader, findTrainer, REGIONS, regionBadgeCount, regionOf } from "./regions";
import type { StoryKey } from "./story-text";
import { trainerGroups } from "./trainer-groups";

/**
 * Le moteur de la trame (plans 255, 259 et 322), le même pour toutes les régions : verrous, rivaux,
 * Arènes, lieux à étapes et rencontres, lus dans les données de la région en cours (`RegionStory`).
 * Pur : lit la sauvegarde, ne l'écrit jamais.
 */

export const Flag = KantoFlag;
export const KeyItem = KantoKeyItem;

export function hasKeyItem(save: AdventureSave, item: string): boolean {
  return save.keyItems.includes(item);
}

/** Tout ce que demande `condition` est-il rempli ? */
export function meets(save: AdventureSave, condition: StoryCondition | undefined): boolean {
  const {
    badge,
    badgeCount,
    keyItem,
    lacks,
    flag,
    flags = [],
    rivalFought,
    seen,
    caught,
  } = condition ?? {};
  return (
    (badge === undefined || save.badges.includes(badge)) &&
    (badgeCount === undefined || regionBadgeCount(save) >= badgeCount) &&
    (keyItem === undefined || hasKeyItem(save, keyItem)) &&
    (lacks === undefined || !hasKeyItem(save, lacks)) &&
    (flag === undefined || hasFlag(save, flag)) &&
    flags.every((each) => hasFlag(save, each)) &&
    (rivalFought === undefined || hasFoughtRival(save, rivalFought)) &&
    (seen === undefined || seen.some((species) => save.seen.includes(species))) &&
    (caught === undefined || caught.some((species) => save.caught.includes(species)))
  );
}

/** Le combat du rival a-t-il eu lieu ? Le perdre compte aussi. */
function hasFoughtRival(save: AdventureSave, trainerPrefix: string): boolean {
  return save.defeatedTrainers.some((id) => id.startsWith(trainerPrefix));
}

const STARTER_FLAG = "starter:";

export function starterOf(save: AdventureSave): string | null {
  return regionOf(save).story.starters.find((id) => hasFlag(save, starterFlag(id))) ?? null;
}

export function starterFlag(starter: string): string {
  return `${STARTER_FLAG}${starter}`;
}

/** Ce dresseur se bat-il contre ce joueur ? Un rival et certains champions dépendent de son starter. */
export function facesPlayer(save: AdventureSave, trainer: AdventureTrainer): boolean {
  return facesStarter(regionOf(save).story, trainer, starterOf(save));
}

/**
 * Le rival qu'on affronte à ce nœud hors des lieux à étapes, selon le starter du joueur : le premier
 * pas encore battu (la Route 22 en a deux), sinon le dernier.
 */
export function rivalAt(save: AdventureSave, nodeId: string): AdventureTrainer | null {
  const rivals = regionOf(save).trainers.filter(
    (trainer) =>
      trainer.nodeId === nodeId &&
      trainer.site === undefined &&
      (trainer.kind === "rival" || trainer.kind === "champion") &&
      facesPlayer(save, trainer),
  );
  return rivals.find((trainer) => !defeated(save, trainer.id)) ?? rivals.at(-1) ?? null;
}

/** Un résultat de combat vient d'être rendu contre le rival de ce nœud : il laisse repartir Red. */
export function rivalFacedFlag(nodeId: string): string {
  return `rival-faced:${nodeId}`;
}

/** Le rival qui attend Red à ce nœud (`rivalStages`), avec sa réplique ; `null` s'il n'y est pas. */
export function pendingRival(
  save: AdventureSave,
  nodeId: string,
): Extract<StoryEvent, { kind: "rival" }> | null {
  const rival = rivalAt(save, nodeId);
  if (rival === null || defeated(save, rival.id)) {
    return null;
  }
  const stage = regionOf(save).story.rivalStages.find(
    (entry) => entry.nodeId === nodeId && rival.id.startsWith(entry.trainerPrefix),
  );
  return stage !== undefined && meets(save, stage.needs)
    ? { kind: "rival", trainer: rival, text: stage.text }
    : null;
}

function defeated(save: AdventureSave, trainerId: string): boolean {
  return save.defeatedTrainers.includes(trainerId);
}

/** Les élèves de l'Arène de cette ville, puis son champion ; vide sans Arène. */
export function gymLineup(save: AdventureSave, townId: string): AdventureTrainer[] {
  const inTown = Object.values(REGIONS).flatMap(({ trainers }) =>
    trainers.filter((trainer) => trainer.nodeId === townId && trainer.site === undefined),
  );
  const leader = inTown.find(
    (trainer) => trainer.kind === "gym-leader" && facesPlayer(save, trainer),
  );
  return leader === undefined
    ? []
    : [...inTown.filter((trainer) => trainer.kind === "route"), leader];
}

/** Ce qui ferme encore l'Arène de cette ville, ou `null`. */
export function gymLock(save: AdventureSave, townId: string): StoryKey | null {
  const lock = regionOf(save).story.gymLocks[townId];
  return lock === undefined || meets(save, lock.needs) ? null : lock.reason;
}

/** Le prochain combat de l'Arène ; vide si le champion est battu ou s'il n'y a pas d'Arène. */
export function nextGymOpponents(save: AdventureSave, townId: string): AdventureTrainer[] {
  const lineup = gymLineup(save, townId);
  const leader = lineup.at(-1);
  if (leader === undefined || defeated(save, leader.id)) {
    return [];
  }
  return nextFight(save, lineup);
}

/** Le premier combat qui reste dans cette file de dresseurs ; vide s'ils sont tous battus. */
function nextFight(save: AdventureSave, lineup: readonly AdventureTrainer[]): AdventureTrainer[] {
  const standing = lineup.filter((trainer) => !defeated(save, trainer.id));
  return trainerGroups(save, standing)[0] ?? [];
}

/** Revanches (plan 259) : après la Ligue, un dresseur de route battu revient plus fort. */
const REMATCH_LEVEL_GAIN = 25;
const REMATCH_MIN_LEVEL = 40;

export function rematchLevel(level: number): number {
  return Math.max(REMATCH_MIN_LEVEL, level + REMATCH_LEVEL_GAIN);
}

/** Les dresseurs de route déjà battus qui attendent leur revanche ici, une fois la Ligue gagnée. */
export function rematchTrainers(save: AdventureSave, nodeId: string): AdventureTrainer[] {
  if (!hasFlag(save, regionOf(save).story.championFlag)) {
    return [];
  }
  return regionOf(save).trainers.filter(
    (trainer) =>
      trainer.nodeId === nodeId &&
      trainer.site === undefined &&
      trainer.kind === "route" &&
      defeated(save, trainer.id),
  );
}

/** Dresseurs de route ou de la Team Rocket postés sur ce nœud et pas encore battus. */
export function pendingTrainers(save: AdventureSave, nodeId: string): AdventureTrainer[] {
  // Les élèves d'une Arène se défient par l'action « Arène », pas en arrivant en ville.
  if (gymLineup(save, nodeId).length > 0) {
    return [];
  }
  const { trainers, story } = regionOf(save);
  if (!meets(save, story.trainersWaitFor?.[nodeId])) {
    return [];
  }
  return trainers.filter(
    (trainer) =>
      trainer.nodeId === nodeId &&
      trainer.site === undefined &&
      (trainer.kind === "route" || trainer.kind === "rocket") &&
      !defeated(save, trainer.id),
  );
}

/** Le premier combat que ces dresseurs imposent au joueur de passage ; vide là où ils attendent qu'on les défie. */
export function blockingTrainers(save: AdventureSave, nodeId: string): AdventureTrainer[] {
  return regionOf(save).story.trainersOnRequest === true
    ? []
    : nextFight(save, pendingTrainers(save, nodeId));
}

export function siteById(siteId: string): StorySite<StoryKey> | undefined {
  return Object.values(REGIONS)
    .flatMap(({ story }) => story.sites)
    .find((site) => site.id === siteId);
}

/** Les lieux à étapes que ce nœud annonce. */
export function sitesAt(save: AdventureSave, nodeId: string): StorySite<StoryKey>[] {
  return regionOf(save).story.sites.filter(
    (site: StorySite<StoryKey>) => site.nodeId === nodeId && meets(save, site.appears),
  );
}

/** Ce qui ferme encore ce lieu, ou `null`. */
export function siteLock(save: AdventureSave, site: StorySite<StoryKey>): StoryKey | null {
  return site.lock === undefined || meets(save, site.lock.needs) ? null : site.lock.reason;
}

/** La file du lieu, dans l'ordre des données, avec le seul rival du starter du joueur. */
export function siteLineup(save: AdventureSave, siteId: string): AdventureTrainer[] {
  return regionOf(save).trainers.filter(
    (trainer) => trainer.site === siteId && facesPlayer(save, trainer),
  );
}

/** La récompense du lieu est-elle déjà acquise ? Le drapeau d'abord : un objet clé peut être rendu ensuite. */
export function siteCleared(save: AdventureSave, site: StorySite<StoryKey>): boolean {
  const { keyItem, flag } = site.reward;
  return flag === undefined && keyItem !== undefined
    ? hasKeyItem(save, keyItem)
    : hasFlag(save, flag ?? site.id);
}

/** Le prochain combat du lieu ; vide si tous ses dresseurs sont battus. */
export function nextSiteOpponents(save: AdventureSave, siteId: string): AdventureTrainer[] {
  return nextFight(save, siteLineup(save, siteId));
}

/** Le lieu à étapes dont ce dresseur fait partie. */
export function siteOfTrainer(trainerId: string): StorySite<StoryKey> | undefined {
  const site = findTrainer(trainerId)?.site;
  return site === undefined ? undefined : siteById(site);
}

/** Les défis ouverts à ce nœud ; ils le restent une fois gagnés. */
export function challengesAt(save: AdventureSave, nodeId: string): StoryChallenge<StoryKey>[] {
  return (regionOf(save).story.challenges ?? []).filter(
    (challenge) => challenge.nodeId === nodeId && meets(save, challenge.needs),
  );
}

export function challengeById(challengeId: string): StoryChallenge<StoryKey> | undefined {
  return Object.values(REGIONS)
    .flatMap(({ story }) => story.challenges ?? [])
    .find((challenge) => challenge.id === challengeId);
}

/** Les dresseurs du défi, chacun avec ses Pokémon les plus forts, dans l'ordre de son équipe. */
export function challengeTrainers({
  trainerIds,
  strongest,
}: StoryChallenge<StoryKey>): AdventureTrainer[] {
  return trainerIds.flatMap((trainerId) => {
    const trainer = findTrainer(trainerId);
    if (trainer === undefined) {
      return [];
    }
    const chosen = new Set([...trainer.team].sort((a, b) => b.level - a.level).slice(0, strongest));
    return [{ ...trainer, team: trainer.team.filter((member) => chosen.has(member)) }];
  });
}

/** La rencontre légendaire encore possible à ce nœud. */
export function legendAt(save: AdventureSave, nodeId: string): Legend | null {
  return (
    regionOf(save).story.legends.find(
      (legend) =>
        legend.nodeId === nodeId &&
        meets(save, legend.needs) &&
        !hasFlag(save, legendFlag(legend.species)),
    ) ?? null
  );
}

export const giftFlag = (gift: Gift<StoryKey>): string => `gift-${gift.id}`;

/** Les dons encore à prendre à ce nœud. */
export function giftsAt(save: AdventureSave, nodeId: string): Gift<StoryKey>[] {
  return regionOf(save).story.gifts.filter(
    (gift) => gift.nodeId === nodeId && meets(save, gift.needs) && !hasFlag(save, giftFlag(gift)),
  );
}

/** Les passages que ferme un Pokémon encore endormi. */
function sleepers(save: AdventureSave) {
  return regionOf(save).story.edgeLocks.flatMap(({ between, sleeper }) =>
    sleeper === undefined || hasFlag(save, sleeper.flag) ? [] : [{ between, sleeper }],
  );
}

/** Le Ronflex qu'on peut réveiller depuis ce nœud (Pokéflûte en poche) : son drapeau, sinon `null`. */
export function snorlaxAt(save: AdventureSave, nodeId: string): string | null {
  const awake = sleepers(save).find(
    ({ between, sleeper }) => between.includes(nodeId) && hasKeyItem(save, sleeper.wakeItem),
  );
  return awake?.sleeper.flag ?? null;
}

/** Un Ronflex qui dort encore : l'étape où il est couché, et celle qu'il empêche d'atteindre. */
export interface SleepingSnorlax {
  readonly node: string;
  readonly toward: string;
}

/** Les Ronflex qui dorment encore : ils se voient sur la carte. */
export function sleepingSnorlaxes(save: AdventureSave): SleepingSnorlax[] {
  return sleepers(save).map(({ between: [first, second], sleeper: { node } }) => ({
    node,
    toward: first === node ? second : first,
  }));
}

/** Ce que dit ce verrou au joueur, ou `null` s'il est ouvert. */
function lockReason(save: AdventureSave, lock: EdgeLock<StoryKey>): StoryKey | null {
  const { sleeper } = lock;
  if (sleeper === undefined) {
    return meets(save, lock.needs) ? null : lock.reason;
  }
  if (hasFlag(save, sleeper.flag)) {
    return null;
  }
  return hasKeyItem(save, sleeper.wakeItem) ? sleeper.readyReason : sleeper.reason;
}

function lockOn(save: AdventureSave, from: string, to: string): EdgeLock<StoryKey> | undefined {
  return regionOf(save).story.edgeLocks.find(
    ({ between }) => between.includes(from) && between.includes(to),
  );
}

/** Le camp de méchants installé en ce moment, sans ceux déjà battus ; `null` une fois délogé. */
export function villainCamp(save: AdventureSave): VillainCamp | null {
  const { villains } = regionOf(save).story;
  const camp = villains?.camps.filter(({ needs }) => meets(save, needs)).at(-1);
  if (villains === undefined || camp === undefined || meets(save, villains.over)) {
    return null;
  }
  const trainers = camp.trainers.filter(({ id }) => !save.defeatedTrainers.includes(id));
  return trainers.length === 0 ? null : { ...camp, trainers };
}

/** Des méchants barrent-ils le départ de `from` vers `to` ? On revient toujours par où l'on est venu. */
export function villainsHold(save: AdventureSave, from: string, to: string): boolean {
  const camp = villainCamp(save);
  return camp !== null && camp.nodeId === from && camp.holds === to;
}

/** La raison qui empêche d'aller de `from` à `to`, ou `null` si la voie est libre. */
export function lockBetween(save: AdventureSave, from: string, to: string): StoryKey | null {
  const lock = lockOn(save, from, to);
  const reason = lock === undefined ? null : lockReason(save, lock);
  return (
    reason ??
    (villainsHold(save, from, to) ? (regionOf(save).story.villains?.reason ?? null) : null)
  );
}

/** Le rival que Red doit affronter pour passer de `from` à `to` l'attend-il à `from` ? */
export function rivalGuards(save: AdventureSave, from: string, to: string): boolean {
  const lock = lockOn(save, from, to);
  const prefix = lock?.sleeper === undefined ? lock?.needs.rivalFought : undefined;
  return prefix !== undefined && pendingRival(save, from)?.trainer.id.startsWith(prefix) === true;
}

/** Le joueur a-t-il déjà eu ce que donne cette visite ? */
export function visitDone(save: AdventureSave, { gives }: StoryVisit<StoryKey>): boolean {
  return gives.flag === undefined
    ? (gives.keyItems ?? []).every((item) => hasKeyItem(save, item))
    : hasFlag(save, gives.flag);
}

/**
 * Les visites à faire sur ce nœud (retour de recette du 2026-12-08 : le colis se reçoit en ouvrant la
 * Boutique, jamais en arrivant), et celles déjà faites qui ont encore une réplique.
 */
export function visitsAt(save: AdventureSave, nodeId: string): StoryVisit<StoryKey>[] {
  return regionOf(save).story.visits.filter(
    (visit) =>
      visit.nodeId === nodeId &&
      meets(save, visit.needs) &&
      (visit.again !== undefined || !visitDone(save, visit)),
  );
}

function questDone(save: AdventureSave, goal: QuestGoal): boolean {
  switch (goal.kind) {
    case "badge":
      return save.badges.includes(badgeOfLeader(goal.leaderId) ?? goal.leaderId);
    case "key":
      return hasKeyItem(save, goal.item);
    case "flag":
      return hasFlag(save, goal.flag);
    case "rival":
      return hasFoughtRival(save, goal.trainerPrefix);
  }
}

/** Les prochaines étapes de la trame : une seule, ou une par route ouverte. */
export function nextQuestSteps(save: AdventureSave): QuestStep[] {
  return openQuestSteps(regionOf(save).story.questSteps, (goal) => questDone(save, goal));
}

/** Les lieux des prochaines étapes de la trame, marqués d'un « ! » sur la carte ; aucun à la fin. */
export function nextQuestNodes(save: AdventureSave): string[] {
  return [...new Set(nextQuestSteps(save).map(({ nodeId }) => nodeId))];
}

/** Le lieu de la première de ces étapes : celle que la région conseille ; `null` à la fin. */
export function nextQuestNode(save: AdventureSave): string | null {
  return nextQuestNodes(save)[0] ?? null;
}

/** Ce que demandent les prochaines étapes qui se jouent à ce nœud : leur action porte un « ! » au menu. */
export function questGoalsAt(save: AdventureSave, nodeId: string): QuestGoal[] {
  return nextQuestSteps(save)
    .filter((step) => step.nodeId === nodeId)
    .map(({ goal }) => goal);
}

/** Vrai si l'étape demande ce que donne un lieu à étapes (objet clé ou drapeau). */
export function siteMeetsGoal(site: StorySite<StoryKey>, goal: QuestGoal | null): boolean {
  return (
    (goal?.kind === "key" && site.reward.keyItem === goal.item) ||
    (goal?.kind === "flag" && (site.reward.flag ?? site.id) === goal.flag)
  );
}

export function visitMeetsGoal({ gives }: StoryVisit<StoryKey>, goal: QuestGoal | null): boolean {
  return (
    (goal?.kind === "key" && gives.keyItems?.includes(goal.item) === true) ||
    (goal?.kind === "flag" && gives.flag === goal.flag)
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
    const trainers = blockingTrainers(save, from);
    if (trainers.length > 0) {
      return { kind: "trainers", trainers };
    }
  }
  const lock = lockBetween(save, from, to);
  return lock === null ? null : { kind: "lock", text: lock };
}

export type StoryEvent =
  | { kind: "lock"; text: StoryKey }
  | { kind: "snorlax"; flag: string }
  | { kind: "rival"; trainer: AdventureTrainer; text: StoryKey }
  | { kind: "trainers"; trainers: readonly AdventureTrainer[] }
  /** Un sauvage visible, là où Red s'arrête. */
  | { kind: "wild"; foes: WildFoe[] }
  /** Quelqu'un en balade, là où Red s'arrête. */
  | { kind: "character"; character: MapCharacter }
  /** Un légendaire vient d'apparaître quelque part sur la carte (plan 339). */
  | { kind: "roaming"; species: string }
  /** Des sauvages surprennent Red en chemin. */
  | { kind: "ambush"; foes: WildFoe[] };

/**
 * Ce qui arrête Red en arrivant sur `nodeId` (`next` : le nœud suivant de son trajet). L'ordre compte :
 * une étape de la trame passe avant un dresseur. Les sauvages visibles sont dans `wild-sightings.ts`.
 */
export function arrivalEvent(
  save: AdventureSave,
  nodeId: string,
  next: string | null,
): StoryEvent | null {
  const rival = pendingRival(save, nodeId);
  if (rival !== null) {
    return rival;
  }
  const trainers = blockingTrainers(save, nodeId);
  if (trainers.length > 0) {
    return { kind: "trainers", trainers };
  }
  return next === null ? null : departureEvent(save, nodeId, next);
}

/** Nombre de sauvages selon la taille de l'équipe : 1 ; 1-2 ; 1-3 (relecture du plan 255). */
function wildCount(teamSize: number, random: () => number): number {
  const most = teamSize <= 1 ? 1 : teamSize <= 3 ? 2 : 3;
  return 1 + Math.floor(random() * most);
}

/** Les sauvages de cette étape, ou `undefined` quand elle n'en a pas, ou pas encore. */
export function wildTableAt(
  save: AdventureSave,
  nodeId: string,
): readonly WildEncounterSlot[] | undefined {
  const { encounters, story } = regionOf(save);
  return meets(save, story.wildsWaitFor?.[nodeId]) ? encounters[nodeId] : undefined;
}

export function hasWildPokemon(save: AdventureSave, nodeId: string): boolean {
  return wildTableAt(save, nodeId) !== undefined;
}

export function rollWildFoes(
  save: AdventureSave,
  nodeId: string,
  random: () => number = Math.random,
): WildFoe[] {
  const table = wildTableAt(save, nodeId);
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
    foes.push(risenFoe(save, { species: slot.species, level }));
  }
  return foes;
}
