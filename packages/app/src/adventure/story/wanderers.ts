import {
  createPrng,
  isSiteStep,
  WorldMapEdgeKind,
  type WorldMapGraph,
  WorldMapNodeKind,
} from "@pokemon-tactic/core";
import type { WanderingLegend, WanderingRival } from "@pokemon-tactic/data";
import type { AdventureSave, WandererPlace } from "../campaign/adventure-save";
import { updateAdventure } from "../campaign/adventure-store";
import { lastRivalBattle, rivalMeetings, roamingFoe, topLevel } from "./map-characters";
import { regionOf } from "./regions";
import type { StoryKey } from "./story-text";
import { lockBetween, nextQuestNodes } from "./storyline";
import { isHeld, isHeldByStory, seedOf, wildSightingAt } from "./wild-sightings";

/**
 * Ceux qui se baladent sur la carte (plan 337) : un nœud courant chacun, et de quoi choisir le suivant. Ils ne
 * bougent que quand Red atteint une étape, et tout tirage vient de la date de création de la partie et du nombre
 * d'étapes : recharger ne déplace personne.
 */

/** Étapes qu'il franchit au plus d'un coup, pour passer une ville, une grotte ou des dresseurs. */
const LONGEST_HOP = 6;
/** Où il reparaît, en étapes de Red : jamais plus près, plus loin seulement faute de place. Semé, il y revient. */
const RETURN_DISTANCE = { min: 4, max: 10 } as const;
/** Il se met au niveau des dresseurs postés à ce nombre d'étapes ou moins. */
const NEIGHBOURHOOD = 3;

interface Reach {
  /** Ceux par lesquels on peut continuer ; sans elle, tous. */
  readonly through?: (node: string) => boolean;
  /** Sans passer par l'eau. */
  readonly dry?: boolean;
}

/** Le nombre d'étapes jusqu'à chaque nœud qu'on atteint sans passer un verrou de la trame. */
function distancesFrom(
  save: AdventureSave,
  graph: WorldMapGraph,
  start: string,
  { through = () => true, dry = false }: Reach = {},
): Map<string, number> {
  const distances = new Map([[start, 0]]);
  // L'itérateur d'une Map voit les entrées ajoutées en cours de route : un parcours en largeur.
  for (const [node, distance] of distances) {
    if (node !== start && !through(node)) {
      continue;
    }
    for (const { to, edge } of graph.neighbours(node)) {
      const dryShod = !dry || edge.kind !== WorldMapEdgeKind.Surf;
      if (!distances.has(to) && dryShod && lockBetween(save, node, to) === null) {
        distances.set(to, distance + 1);
      }
    }
  }
  return distances;
}

/** Cette étape sert-elle à la trame, ou à un camp de méchants, installé ou à venir ? */
function isWanted(save: AdventureSave, id: string): boolean {
  const { camps = [] } = regionOf(save).story.villains ?? {};
  return (
    isHeldByStory(save, id) ||
    nextQuestNodes(save).includes(id) ||
    camps.some(({ nodeId }) => nodeId === id)
  );
}

/** Peut-on s'y tenir ? Une étape de route au sec, sans personne, ni sauvage visible, ni rien de la trame. */
function hasRoom(save: AdventureSave, graph: WorldMapGraph, id: string): boolean {
  const node = graph.node(id);
  return (
    node.kind === WorldMapNodeKind.Step &&
    !isSiteStep(node) &&
    node.water !== true &&
    id !== save.position &&
    !isWanted(save, id) &&
    !isHeld(save, id) &&
    wildSightingAt(save, id) === null
  );
}

/** Peut-on s'y arrêter ? Il y a de la place, et aucun sauvage visible à côté. */
function isFree(save: AdventureSave, graph: WorldMapGraph, id: string): boolean {
  return (
    hasRoom(save, graph, id) &&
    graph.neighbours(id).every(({ to }) => wildSightingAt(save, to) === null)
  );
}

interface Choice {
  readonly node: string;
  readonly weight: number;
}

function draw(choices: readonly Choice[], random: () => number): string | undefined {
  let roll = random() * choices.reduce((sum, { weight }) => sum + weight, 0);
  return choices.find(({ weight }) => {
    roll -= weight;
    return roll < 0;
  })?.node;
}

/** Là où il reparaît ; `undefined` si rien n'est libre assez loin de Red. */
function entrance(save: AdventureSave, graph: WorldMapGraph, random: () => number) {
  const free = [...distancesFrom(save, graph, save.position)].filter(
    ([node, distance]) => distance >= RETURN_DISTANCE.min && isFree(save, graph, node),
  );
  const near = free.filter(([, distance]) => distance <= RETURN_DISTANCE.max);
  return draw(
    (near.length > 0 ? near : free).map(([node]) => ({ node, weight: 1 })),
    random,
  );
}

/** Les étapes libres qu'il atteint d'un coup, au sec et sans passer Red. */
function hopsFrom(save: AdventureSave, graph: WorldMapGraph, from: string): string[] {
  const hops = distancesFrom(save, graph, from, {
    through: (node) => node !== save.position && !hasRoom(save, graph, node),
    dry: true,
  });
  return [...hops]
    .filter(([node, distance]) => distance <= LONGEST_HOP && hasRoom(save, graph, node))
    .map(([node]) => node);
}

/** Sa prochaine étape, deux fois plus souvent du côté de Red ; `undefined` s'il ne peut que rester. */
function nextStop(
  save: AdventureSave,
  graph: WorldMapGraph,
  from: string,
  toRed: ReadonlyMap<string, number>,
  random: () => number,
) {
  const farthest = Number.POSITIVE_INFINITY;
  const hops = distancesFrom(save, graph, from, {
    through: (node) => !isFree(save, graph, node),
    dry: true,
  });
  return draw(
    [...hops]
      .filter(([node, distance]) => distance <= LONGEST_HOP && isFree(save, graph, node))
      .map(([node]) => ({
        node,
        weight: (toRed.get(node) ?? farthest) < (toRed.get(from) ?? farthest) ? 2 : 1,
      })),
    random,
  );
}

/** Le meilleur niveau des dresseurs postés autour de ce nœud, battus ou non ; 0 sans personne. */
function levelAround(save: AdventureSave, graph: WorldMapGraph, node: string): number {
  const distances = distancesFrom(save, graph, node);
  const posted = regionOf(save).trainers.filter(
    (trainer) =>
      (trainer.kind === "route" || trainer.kind === "rocket") &&
      trainer.site === undefined &&
      graph.node(trainer.nodeId).kind === WorldMapNodeKind.Step &&
      (distances.get(trainer.nodeId) ?? Number.POSITIVE_INFINITY) <= NEIGHBOURHOOD,
  );
  return Math.max(0, ...posted.map(topLevel));
}

/** Red atteint une étape, en route vers `destination`. */
interface Arrival {
  readonly destination: string | null;
}

/** Où est le rival une fois Red arrivé là : à son rendez-vous de la trame, en balade, ou nulle part ; `null` : personne ne bouge. */
function rivalPlace(
  save: AdventureSave,
  graph: WorldMapGraph,
  { id, pace, sight, rest }: WanderingRival<StoryKey>,
  arrival: Arrival | null,
): WandererPlace {
  const { steps = 0, places = {} } = save.wanderers ?? {};
  const place = places[id];
  const toRed = distancesFrom(save, graph, save.position);
  const meeting = rivalMeetings(save).find((node) => toRed.has(node));
  if (meeting !== undefined) {
    return place?.node === meeting ? place : { node: meeting, since: steps };
  }
  if (place !== undefined && arrival === null) {
    return place;
  }
  const battle = lastRivalBattle(save);
  if (battle === null) {
    return { node: null, since: steps };
  }
  const random = createPrng(seedOf(`${save.createdAt}|${id}|${steps}`));
  const goTo = (node: string | undefined): WandererPlace | undefined =>
    node === undefined
      ? undefined
      : { node, since: steps, level: Math.max(topLevel(battle), levelAround(save, graph, node)) };
  if (place === undefined || place.node === null) {
    const rested = place === undefined || steps - place.since >= rest;
    return (
      (rested ? goTo(entrance(save, graph, random)) : undefined) ??
      place ?? { node: null, since: steps }
    );
  }
  const distance = toRed.get(place.node) ?? Number.POSITIVE_INFINITY;
  if (distance > RETURN_DISTANCE.max) {
    return goTo(entrance(save, graph, random)) ?? place;
  }
  const seen = distance <= sight;
  const waits = !isWanted(save, place.node) && (seen || arrival?.destination === place.node);
  return waits || steps - place.since < pace
    ? place
    : (goTo(nextStop(save, graph, place.node, toRed, random)) ?? place);
}

/** Les étapes où le légendaire serait avant Red, s'ils partaient ensemble. */
function headStart(
  save: AdventureSave,
  graph: WorldMapGraph,
  from: string,
  toRed: ReadonlyMap<string, number>,
): number {
  const own = distancesFrom(save, graph, from, {
    through: (node) => node !== save.position,
    dry: true,
  });
  return [...own].filter(
    ([node, distance]) =>
      graph.node(node).kind === WorldMapNodeKind.Step &&
      distance < (toRed.get(node) ?? Number.POSITIVE_INFINITY),
  ).length;
}

/**
 * Là où le légendaire peut aller, chaque étape aussi probable que les autres ; vide, il reste. S'il voit Red, toujours
 * plus loin de lui, du côté qui laisse le plus de route : sans issue, il est coincé. Sinon au hasard, sans venir à portée
 * de vue.
 */
export function legendStops(
  save: AdventureSave,
  graph: WorldMapGraph,
  from: string,
  { sight }: Pick<WanderingLegend, "sight">,
): readonly string[] {
  const toRed = distancesFrom(save, graph, save.position);
  const away = (node: string): number => toRed.get(node) ?? Number.POSITIVE_INFINITY;
  const hops = hopsFrom(save, graph, from);
  if (away(from) > sight) {
    return hops.filter((node) => away(node) >= sight);
  }
  const farther = hops
    .filter((node) => away(node) > away(from))
    .map((node) => ({ node, room: headStart(save, graph, node, toRed) }));
  const best = Math.max(...farther.map(({ room }) => room));
  return farther.filter(({ room }) => room === best).map(({ node }) => node);
}

/** Où est le légendaire une fois Red arrivé là, ou à l'ouverture de la carte ; `null` : il n'y en a pas, ou plus. */
function legendPlace(
  save: AdventureSave,
  graph: WorldMapGraph,
  wanderer: WanderingLegend,
  arrival: Arrival | null,
): WandererPlace | null {
  if (roamingFoe(save, wanderer) === null) {
    return null;
  }
  const { id, pace, sight, rest } = wanderer;
  const { steps = 0, places = {} } = save.wanderers ?? {};
  const place = places[id];
  const random = createPrng(seedOf(`${save.createdAt}|${id}|${steps}`));
  if (place === undefined || place.node === null) {
    const rested = place === undefined || steps - place.since >= rest;
    const node = rested ? entrance(save, graph, random) : undefined;
    return node === undefined ? (place ?? { node: null, since: steps }) : { node, since: steps };
  }
  if (arrival === null || place.node === save.position) {
    return place;
  }
  const seesRed =
    (distancesFrom(save, graph, save.position).get(place.node) ?? Number.POSITIVE_INFINITY) <=
    sight;
  if (!seesRed && steps - place.since < pace) {
    return place;
  }
  const stops = legendStops(save, graph, place.node, wanderer);
  const node = draw(
    stops.map((stop) => ({ node: stop, weight: 1 })),
    random,
  );
  return node === undefined ? place : { node, since: steps };
}

function settle(save: AdventureSave, graph: WorldMapGraph, arrival: Arrival | null): void {
  for (const wanderer of regionOf(save).story.wanderers ?? []) {
    const place =
      wanderer.kind === "rival"
        ? rivalPlace(save, graph, wanderer, arrival)
        : legendPlace(save, graph, wanderer, arrival);
    if (place !== null) {
      save.wanderers ??= { steps: 0, places: {} };
      save.wanderers.places[wanderer.id] = place;
    }
  }
}

/** Red vient d'atteindre une étape : chacun bouge s'il en a envie. */
export function moveWanderers(save: AdventureSave, graph: WorldMapGraph, arrival: Arrival): void {
  if (save.wanderers !== undefined) {
    save.wanderers.steps++;
  }
  settle(save, graph, arrival);
}

/** La carte s'ouvre : ceux qui n'y sont pas encore prennent leur place, les autres gardent la leur. */
export function settleWanderers(graph: WorldMapGraph): void {
  updateAdventure((draft) => settle(draft, graph, null));
}
