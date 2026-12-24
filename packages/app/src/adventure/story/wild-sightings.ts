import { createPrng } from "@pokemon-tactic/core";
import { KANTO_ENCOUNTERS } from "@pokemon-tactic/data";
import type { AdventureBattleOutcome, WildFoe } from "../campaign/adventure-combat";
import type { AdventureSave } from "../campaign/adventure-save";
import {
  arrivalEvent,
  legendAt,
  rollWildFoes,
  type StoryEvent,
  sleepingSnorlaxes,
} from "./storyline";

/**
 * Les rencontres sauvages visibles sur la carte (plan 310). Rien n'est tiré au moment où Red passe :
 * chaque étape se lit de la date de création de la partie et de son nombre de victoires, donc ni un
 * rechargement ni un aller-retour ne change le tirage.
 */

/** Part des étapes occupées par un sauvage : celle de l'ancien tirage à la traversée. */
const SIGHTING_CHANCE = 0.1;
/** Une étape se renouvelle toutes les cinq victoires, chacune à son tour. */
const WINS_PER_RENEWAL = 5;

/** Les lieux en cul-de-sac : personne ne les traverse, on n'y fait que chercher. */
const PLACES_WITHOUT_SIGHTING: ReadonlySet<string> = new Set([
  "cerulean-cave",
  "power-plant",
  "pokemon-tower",
  "safari-zone",
  "pokemon-mansion",
  "route-25-2",
]);

const SIGHTING_NODES: readonly string[] = Object.keys(KANTO_ENCOUNTERS).filter(
  (nodeId) => !PLACES_WITHOUT_SIGHTING.has(nodeId),
);

/** Un sauvage à dessiner sur son étape : l'espèce du premier du groupe. */
export interface WildSighting {
  readonly node: string;
  readonly species: string;
}

/** FNV-1a : une graine de 32 bits par texte. */
function seedOf(text: string): number {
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

/** Les sauvages visibles sur cette étape, ou `null`. Un dresseur, un légendaire ou un Ronflex garde la place. */
export function wildSightingAt(save: AdventureSave, nodeId: string): WildFoe[] | null {
  if (!SIGHTING_NODES.includes(nodeId)) {
    return null;
  }
  const renewal = renewalOf(save, nodeId, save.wilds?.wins ?? 0);
  if (save.wilds?.gone[nodeId] === renewal) {
    return null;
  }
  const random = createPrng(seedOf(`${save.createdAt}|${nodeId}|${renewal}`));
  if (
    random() >= SIGHTING_CHANCE ||
    arrivalEvent(save, nodeId, null) !== null ||
    legendAt(save, nodeId) !== null ||
    sleepingSnorlaxes(save).some((sleeper) => sleeper.node === nodeId)
  ) {
    return null;
  }
  return rollWildFoes(save, nodeId, random);
}

export function wildSightings(save: AdventureSave): WildSighting[] {
  return SIGHTING_NODES.flatMap((node) => {
    const leader = wildSightingAt(save, node)?.[0];
    return leader === undefined ? [] : [{ node, species: leader.species }];
  });
}

/**
 * Ce qui arrête Red sur `nodeId` : la trame d'abord. Un sauvage visible ne se propose que si Red s'arrête
 * là (`next` vaut `null`) sans action déjà choisie ; il ne retient jamais un trajet.
 */
export function travelEvent(
  save: AdventureSave,
  nodeId: string,
  next: string | null,
  actionChosen: boolean,
): StoryEvent | null {
  const event = arrivalEvent(save, nodeId, next);
  if (event !== null || next !== null || actionChosen) {
    return event;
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
  save.wilds = { wins, gone };
}
