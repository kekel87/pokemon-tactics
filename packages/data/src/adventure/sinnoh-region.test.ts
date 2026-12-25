import { describeRegion } from "../testing/describe-region";
import { SINNOH_REGION } from "./adventure-region";

await describeRegion(SINNOH_REGION, {
  nodes: 139,
  links: 142,
  towns: 18,
  placesCrossed: 7,
  beyondTheSea: "iron-island",
  sharedNodes: ["pokemon-league", "victory-road-2", "victory-road-north", "victory-road-south"],
  rivalFights: 8,
  stepsWithoutWilds: [],
  neverOpened: [],
  openAtStart: ["lake-verity", "route-201-1", "route-201-2", "twinleaf-town"],
});
