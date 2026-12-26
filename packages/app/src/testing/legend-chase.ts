import type { WorldMapGraph } from "@pokemon-tactic/core";
import type { WanderingLegend } from "@pokemon-tactic/data";
import type { AdventureSave } from "../adventure/campaign/adventure-save";
import { lockBetween } from "../adventure/story/storyline";
import { legendStops, moveWanderers } from "../adventure/story/wanderers";

/** Des poursuites du légendaire en balade (plan 339), pour mesurer s'il se laisse coincer. */

/** L'étape suivante de Red, voisine de la sienne. */
export type Pursuer = (red: string, legend: string) => string;

/** Assez de tours pour que l'attente de chaque position ne bouge plus. */
const PLANNING_ROUNDS = 400;
const SETTLED = 0.01;

function neighbours(save: AdventureSave, graph: WorldMapGraph, node: string): string[] {
  return graph
    .neighbours(node)
    .map(({ to }) => to)
    .filter((to) => lockBetween(save, node, to) === null);
}

function distancesTo(save: AdventureSave, graph: WorldMapGraph, target: string) {
  const distances = new Map([[target, 0]]);
  for (const [node, distance] of distances) {
    for (const to of neighbours(save, graph, node)) {
      if (!distances.has(to)) {
        distances.set(to, distance + 1);
      }
    }
  }
  return distances;
}

/** Le voisin de moindre coût ; Red n'est jamais sans voisin. */
function cheapest(nodes: readonly string[], cost: (node: string) => number): string {
  return nodes.reduce((best, node) => (cost(node) < cost(best) ? node : best));
}

/** Le poursuivant naïf : toujours une étape de moins jusqu'à lui. */
export function naivePursuer(save: AdventureSave, graph: WorldMapGraph): Pursuer {
  const maps = new Map(
    graph.map.nodes.map(({ id }) => [id, distancesTo(save, graph, id)] as const),
  );
  return (red, legend) =>
    cheapest(
      neighbours(save, graph, red),
      (node) => maps.get(legend)?.get(node) ?? Number.POSITIVE_INFINITY,
    );
}

/**
 * Le poursuivant malin : il connaît la règle du légendaire et choisit l'étape qui raccourcit le plus la poursuite, en
 * moyenne. Il ignore où sont les sauvages de la partie qu'il joue.
 */
export function cleverPursuer(
  save: AdventureSave,
  graph: WorldMapGraph,
  legend: WanderingLegend,
): Pursuer {
  const ids = graph.map.nodes.map(({ id }) => id);
  const next = new Map(ids.map((id) => [id, neighbours(save, graph, id)] as const));
  const key = (red: string, beast: string): string => `${red}|${beast}`;
  const reactions = new Map<string, readonly string[]>();
  const waits = new Map<string, number>();
  const beasts = new Set<string>([save.wanderers?.places[legend.id]?.node ?? ""]);
  for (const beast of beasts) {
    for (const red of ids) {
      const stops =
        red === beast ? [] : legendStops({ ...save, position: red }, graph, beast, legend);
      reactions.set(key(red, beast), stops);
      waits.set(key(red, beast), 0);
      for (const stop of stops) {
        beasts.add(stop);
      }
    }
  }
  const distances = new Map(ids.map((id) => [id, distancesTo(save, graph, id)] as const));
  const stays = (red: string, beast: string): number =>
    (distances.get(beast)?.get(red) ?? 0) > legend.sight ? 1 - 1 / legend.pace : 0;
  const costOf = (red: string, beast: string): number => {
    const here = waits.get(key(red, beast)) ?? 0;
    const stops = reactions.get(key(red, beast)) ?? [];
    if (stops.length === 0) {
      return here;
    }
    const moved = stops.reduce((sum, stop) => sum + (waits.get(key(red, stop)) ?? 0), 0);
    const still = stays(red, beast);
    return still * here + ((1 - still) * moved) / stops.length;
  };
  for (let round = 0; round < PLANNING_ROUNDS; round++) {
    let change = 0;
    for (const beast of beasts) {
      for (const red of ids) {
        if (red === beast) {
          continue;
        }
        const wait = 1 + Math.min(...(next.get(red) ?? []).map((node) => costOf(node, beast)));
        change = Math.max(change, wait - (waits.get(key(red, beast)) ?? 0));
        waits.set(key(red, beast), wait);
      }
    }
    if (change < SETTLED) {
      break;
    }
  }
  return (red, beast) => cheapest(next.get(red) ?? [], (node) => costOf(node, beast));
}

/** Étapes après lesquelles un poursuivant regarde de nouveau où en est la carte : Blue s'est déplacé. */
const NEW_PLAN_AFTER = 100;

/** Le nombre d'étapes de Red jusqu'à la rencontre, avec les vraies règles de la carte ; `limit` s'il renonce. */
export function chase(
  save: AdventureSave,
  graph: WorldMapGraph,
  { id }: WanderingLegend,
  first: Pursuer,
  planAgain: (save: AdventureSave) => Pursuer,
  limit: number,
): number {
  let pursuer = first;
  for (let steps = 0; steps < limit; steps++) {
    const node = save.wanderers?.places[id]?.node;
    if (node === null || node === undefined) {
      throw new Error("the legend is nowhere");
    }
    if (node === save.position) {
      return steps;
    }
    if (steps > 0 && steps % NEW_PLAN_AFTER === 0) {
      pursuer = planAgain(save);
    }
    save.position = pursuer(save.position, node);
    moveWanderers(save, graph, { destination: null });
  }
  return limit;
}
