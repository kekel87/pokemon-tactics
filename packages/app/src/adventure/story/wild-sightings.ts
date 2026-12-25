import { createPrng } from "@pokemon-tactic/core";
import type { AdventureBattleOutcome, WildFoe } from "../campaign/adventure-combat";
import type { AdventureSave } from "../campaign/adventure-save";
import { hasFlag } from "../campaign/adventure-store";
import { foeLevel } from "../campaign/balance";
import { announcedFlag, challengerAt, characterAt, roamingLegend } from "./map-characters";
import { regionOf } from "./regions";
import {
  arrivalEvent,
  legendAt,
  rollWildFoes,
  type StoryEvent,
  sleepingSnorlaxes,
  wildTableAt,
} from "./storyline";

/**
 * Les rencontres sauvages de la carte (plan 310) : celles qu'on voit de loin, et celles qui surprennent
 * Red en chemin. Tout se calcule depuis la sauvegarde : la date de création de la partie avec, pour les
 * visibles, le nombre de victoires, et pour les autres, le nombre d'étapes traversées. Recharger ne
 * change donc aucun tirage.
 */

/** Part des étapes occupées par un sauvage visible. */
const SIGHTING_CHANCE = 0.05;
/** Chance d'être surpris en traversant une étape sans sauvage visible ; à elles deux, une sur dix. */
const AMBUSH_CHANCE = 0.05;
/** Plus de surprise quand l'équipe dépasse de plus de cinq niveaux le maximum de la route. */
const OVERLEVEL_MARGIN = 5;
/** Une étape se renouvelle toutes les cinq victoires, chacune à son tour. */
const WINS_PER_RENEWAL = 5;

/** Les étapes où un sauvage peut se voir de loin : celles qu'on traverse. */
function sightingNodes(save: AdventureSave): string[] {
  const { encounters, story } = regionOf(save);
  return Object.keys(encounters).filter(
    (nodeId) =>
      !story.placesWithoutSighting.includes(nodeId) && wildTableAt(save, nodeId) !== undefined,
  );
}

/** Un sauvage à dessiner sur son étape : l'espèce du premier du groupe. */
export interface WildSighting {
  readonly node: string;
  readonly species: string;
}

/** FNV-1a : une graine de 32 bits par texte. */
export function seedOf(text: string): number {
  let hash = 0x811c9dc5;
  for (const character of text) {
    hash = Math.imul(hash ^ (character.codePointAt(0) ?? 0), 0x01000193);
  }
  return hash;
}

/** Le rang du tirage de cette étape après `wins` victoires ; décalé d'une étape à l'autre. */
function renewalOf(save: AdventureSave, nodeId: string, wins: number): number {
  const shift = createPrng(seedOf(`${save.createdAt}|${nodeId}`))() * WINS_PER_RENEWAL;
  return Math.floor((wins + Math.floor(shift)) / WINS_PER_RENEWAL);
}

/** Un dresseur, un rendez-vous du rival, un légendaire ou un Ronflex tient cette étape. */
export function isHeldByStory(save: AdventureSave, nodeId: string): boolean {
  return (
    arrivalEvent(save, nodeId, null) !== null ||
    legendAt(save, nodeId) !== null ||
    sleepingSnorlaxes(save).some((sleeper) => sleeper.node === nodeId)
  );
}

/** Quelqu'un tient cette étape, de la trame ou en balade : aucun sauvage n'y vient. */
export function isHeld(save: AdventureSave, nodeId: string): boolean {
  return isHeldByStory(save, nodeId) || characterAt(save, nodeId) !== null;
}

/** Les sauvages visibles sur cette étape, ou `null`. */
export function wildSightingAt(save: AdventureSave, nodeId: string): WildFoe[] | null {
  if (!sightingNodes(save).includes(nodeId)) {
    return null;
  }
  const renewal = renewalOf(save, nodeId, save.wilds?.wins ?? 0);
  if (save.wilds?.gone[nodeId] === renewal) {
    return null;
  }
  const random = createPrng(seedOf(`${save.createdAt}|${nodeId}|${renewal}`));
  if (random() >= SIGHTING_CHANCE || isHeld(save, nodeId)) {
    return null;
  }
  return rollWildFoes(save, nodeId, random);
}

/** Red traverse une étape de plus : le prochain tirage en chemin ne sera pas le même. */
export function recordCrossing(save: AdventureSave): void {
  save.wilds = {
    wins: 0,
    gone: {},
    ...save.wilds,
    crossings: (save.wilds?.crossings ?? 0) + 1,
  };
}

/** Les sauvages qui surprennent Red sur l'étape qu'il traverse, ou `null`. */
export function ambushAt(save: AdventureSave, nodeId: string): WildFoe[] | null {
  const table = wildTableAt(save, nodeId);
  const random = createPrng(
    seedOf(`${save.createdAt}|${nodeId}|crossing|${save.wilds?.crossings ?? 0}`),
  );
  if (
    table === undefined ||
    random() >= AMBUSH_CHANCE ||
    save.team.every((pokemon) => pokemon.currentHp <= 0) ||
    wildSightingAt(save, nodeId) !== null ||
    isHeld(save, nodeId)
  ) {
    return null;
  }
  const highestRoute = Math.max(...table.map((slot) => foeLevel(save, slot.maxLevel)));
  const highestTeam = Math.max(0, ...save.team.map((pokemon) => pokemon.level));
  return highestTeam > highestRoute + OVERLEVEL_MARGIN ? null : rollWildFoes(save, nodeId, random);
}

export function wildSightings(save: AdventureSave): WildSighting[] {
  return sightingNodes(save).flatMap((node) => {
    const leader = wildSightingAt(save, node)?.[0];
    return leader === undefined ? [] : [{ node, species: leader.species }];
  });
}

/**
 * Ce qui arrête Red sur `nodeId` : la trame d'abord. En chemin, des sauvages peuvent le surprendre. Un
 * sauvage visible ou quelqu'un en balade ne se propose que si Red s'arrête là (`next` vaut `null`) sans action
 * déjà choisie ; il ne retient jamais un trajet. Un légendaire coincé, lui, l'arrête : Red l'a poursuivi pour cela.
 */
export function travelEvent(
  save: AdventureSave,
  nodeId: string,
  next: string | null,
  actionChosen: boolean,
): StoryEvent | null {
  const event = arrivalEvent(save, nodeId, next);
  if (event !== null) {
    return event;
  }
  const legend = actionChosen ? null : roamingLegend(save);
  if (legend?.node === nodeId) {
    return { kind: "character", character: legend };
  }
  if (legend !== null && !hasFlag(save, announcedFlag(legend.foe.species))) {
    return { kind: "roaming", species: legend.foe.species };
  }
  if (next !== null) {
    const ambush = ambushAt(save, nodeId);
    return ambush === null ? null : { kind: "ambush", foes: ambush };
  }
  if (actionChosen) {
    return null;
  }
  const character = challengerAt(save, nodeId);
  if (character !== null) {
    return { kind: "character", character };
  }
  const foes = wildSightingAt(save, nodeId);
  return foes === null ? null : { kind: "wild", foes };
}

/**
 * Un combat est fini : une victoire fait avancer le renouvellement, et le sauvage visible qu'on vient de
 * battre, de capturer ou de fuir quitte son étape. Après une défaite, il reste.
 */
export function recordWildSighting(
  save: AdventureSave,
  outcome: Pick<AdventureBattleOutcome, "encounter" | "won" | "fled">,
): void {
  const { encounter, won, fled } = outcome;
  const wins = (save.wilds?.wins ?? 0) + (won && !fled ? 1 : 0);
  const gone = { ...save.wilds?.gone };
  if (encounter.kind === "wild" && encounter.sighted === true && (won || fled)) {
    gone[encounter.nodeId] = renewalOf(save, encounter.nodeId, wins);
  }
  save.wilds = { ...save.wilds, wins, gone };
}
