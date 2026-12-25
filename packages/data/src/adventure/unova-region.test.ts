import { describeRegion } from "../testing/describe-region";
import { UNOVA_REGION } from "./adventure-region";
import { unovaMap } from "./unova-map";

/** Écrite jusqu'au badge Mythe (plan 329) : restent la Ligue, et l'est qu'elle ouvre. */
const CLOSED = new Set([
  "pokemon-league",
  "lacunosa-town",
  "undella-town",
  "undella-bay",
  "black-city",
  "giant-chasm",
  "abundant-shrine",
]);
const isOpened = (id: string): boolean =>
  !CLOSED.has(id) && !/^(unova-route-1[0-5]|victory-road)-/.test(id);

await describeRegion(UNOVA_REGION, {
  nodes: 106,
  links: 106,
  towns: 14,
  placesCrossed: 4,
  beyondTheSea: "liberty-garden",
  sharedNodes: ["pokemon-league", "victory-road-2", "victory-road-north", "victory-road-south"],
  rivalFights: 15,
  stepsWithoutWilds: [],
  neverOpened: unovaMap.nodes
    .map(({ id }) => id)
    .filter((id) => !isOpened(id))
    .sort(),
  openAtStart: ["nuvema-town"],
});
