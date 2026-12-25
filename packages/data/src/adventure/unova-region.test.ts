import { describeRegion } from "../testing/describe-region";
import { UNOVA_REGION } from "./adventure-region";

await describeRegion(UNOVA_REGION, {
  nodes: 106,
  links: 106,
  towns: 14,
  placesCrossed: 4,
  beyondTheSea: "liberty-garden",
  sharedNodes: ["pokemon-league", "victory-road-2", "victory-road-north", "victory-road-south"],
  rivalFights: 17,
  stepsWithoutWilds: [],
  neverOpened: [],
  openAtStart: ["nuvema-town"],
});
