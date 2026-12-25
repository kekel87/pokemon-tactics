import { describeRegion } from "../testing/describe-region";
import { KALOS_REGION } from "./adventure-region";

await describeRegion(KALOS_REGION, {
  nodes: 129,
  links: 131,
  towns: 17,
  placesCrossed: 4,
  beyondTheSea: "azure-bay",
  sharedNodes: ["pokemon-league", "victory-road-2", "victory-road-north", "victory-road-south"],
  rivalFights: 20,
  stepsWithoutWilds: ["kalos-route-1-1"],
  neverOpened: [],
  openAtStart: ["vaniville-town"],
});
