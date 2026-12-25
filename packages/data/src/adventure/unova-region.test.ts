import { describeRegion } from "../testing/describe-region";
import { UNOVA_REGION } from "./adventure-region";
import { unovaMap } from "./unova-map";

/** Écrite jusqu'au badge Jet (plan 329) : la suite commence au Mont Foré. */
const OPENED = new Set([
  "nuvema-town",
  "accumula-town",
  "striaton-city",
  "dreamyard",
  "wellspring-cave",
  "nacrene-city",
  "pinwheel-forest-east",
  "pinwheel-forest-2",
  "pinwheel-forest-west",
  "castelia-city",
  "liberty-garden",
  "desert-resort",
  "relic-castle",
  "nimbasa-city",
  "lostlorn-forest",
  "driftveil-city",
  "cold-storage",
  "chargestone-cave-south",
  "chargestone-cave-2",
  "chargestone-cave-3",
  "chargestone-cave-north",
  "mistralton-city",
  "celestial-tower",
]);
const isOpened = (id: string): boolean => OPENED.has(id) || /^unova-route-([1-7]|16)-/.test(id);

await describeRegion(UNOVA_REGION, {
  nodes: 106,
  links: 106,
  towns: 14,
  placesCrossed: 4,
  beyondTheSea: "liberty-garden",
  sharedNodes: ["pokemon-league", "victory-road-2", "victory-road-north", "victory-road-south"],
  rivalFights: 13,
  stepsWithoutWilds: [],
  neverOpened: unovaMap.nodes
    .map(({ id }) => id)
    .filter((id) => !isOpened(id))
    .sort(),
  openAtStart: ["nuvema-town"],
});
