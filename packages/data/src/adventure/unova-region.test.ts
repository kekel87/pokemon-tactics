import { describeRegion } from "../testing/describe-region";
import { UNOVA_REGION } from "./adventure-region";
import { unovaMap } from "./unova-map";

/** La première tranche (plan 329) s'arrête à l'entrée de la Forêt d'Empoigne. */
const OPENED = new Set([
  "nuvema-town",
  "accumula-town",
  "striaton-city",
  "dreamyard",
  "wellspring-cave",
  "nacrene-city",
  "pinwheel-forest-east",
]);
const isOpened = (id: string): boolean => OPENED.has(id) || /^unova-route-[123]-/.test(id);

await describeRegion(UNOVA_REGION, {
  nodes: 106,
  links: 106,
  towns: 14,
  placesCrossed: 4,
  beyondTheSea: "liberty-garden",
  sharedNodes: ["pokemon-league", "victory-road-2", "victory-road-north", "victory-road-south"],
  rivalFights: 7,
  stepsWithoutWilds: [],
  neverOpened: unovaMap.nodes
    .map(({ id }) => id)
    .filter((id) => !isOpened(id))
    .sort(),
  openAtStart: ["nuvema-town"],
});
